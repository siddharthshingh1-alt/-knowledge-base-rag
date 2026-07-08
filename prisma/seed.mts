import { config } from "dotenv";
config({ path: ".env.local" });

// Dynamic imports so nothing that reads process.env.DATABASE_URL at module
// load time (src/lib/prisma.ts) executes before dotenv has populated it -
// static imports are hoisted above the config() call above, which would
// otherwise leave the Prisma adapter with an empty connection string.
const { put } = await import("@vercel/blob");
const { prisma } = await import("../src/lib/prisma");
const { chunkText } = await import("../src/lib/chunk");
const { embedText } = await import("../src/lib/gemini");
const { toVectorLiteral } = await import("../src/lib/vector");

const SEED_USER_EMAIL = "seed-system@knowledge-base.local";

const SAMPLE_DOCS: { filename: string; content: string }[] = [
  {
    filename: "Remote Work Policy.txt",
    content: `Remote Work Policy

Effective date: January 1, 2026

Eligibility
All full-time employees who have completed their 90-day probationary period are eligible to work remotely, subject to manager approval. Contractors and interns are not eligible unless explicitly stated in their contract.

Work Hours and Availability
Remote employees must be available during the company's core hours, 10am to 3pm in their local timezone, and are expected to respond to messages within 2 hours during that window. Outside of core hours, employees may set their own schedule as long as they complete 40 hours per week.

Equipment
The company provides a laptop and a one-time $500 stipend for home office equipment (desk, chair, monitor). Employees are responsible for maintaining a reliable internet connection of at least 25 Mbps. IT support is available remotely via the #it-help Slack channel with a 4-hour response SLA.

Expense Reimbursement
Internet and phone stipends of $50/month are reimbursed automatically through payroll. Co-working space memberships up to $200/month can be expensed with manager pre-approval.

Security Requirements
All remote work must be done on company-issued or company-approved devices with full-disk encryption and the company VPN client installed. Public Wi-Fi may only be used with the VPN active. Employees must lock their screens when stepping away and must not work from locations where confidential information could be visible to others.

In-Office Requirements
Remote employees are required to attend in-person all-hands meetings quarterly, and travel expenses for these will be covered by the company. Managers may also require monthly in-person team days depending on team needs; this is at the discretion of each department head.

Performance Expectations
Remote work arrangements are reviewed every 6 months as part of the standard performance review cycle. Consistent unavailability during core hours or missed deadlines may result in the remote work privilege being revoked.`,
  },
  {
    filename: "Expense Reimbursement Guide.txt",
    content: `Expense Reimbursement Guide

Submitting an Expense
All expenses must be submitted through the Expensify portal within 30 days of the purchase date. Expenses submitted after 30 days require VP-level approval and may be denied. Each submission needs an itemized receipt - credit card statements alone are not sufficient documentation.

Approval Limits
Expenses under $100 are auto-approved if submitted with a receipt and a valid expense category. Expenses between $100 and $1,000 require direct manager approval. Expenses over $1,000 require both manager and department head approval, and must include a brief business justification.

Travel Expenses
Flights should be booked at least 14 days in advance through the corporate travel portal when possible; economy class is standard for flights under 6 hours, and premium economy is allowed for longer international flights. Hotel expenses are capped at $250/night in major metro areas ($180/night elsewhere) unless attending a conference where the conference hotel exceeds this rate. Rideshare and taxi expenses are reimbursable for business travel; commuting to a regular office is not reimbursable.

Meals
Meals while traveling are reimbursed up to $75/day, itemized, alcohol excluded except for client entertainment (capped separately at $100 per client dinner, pre-approved). Meals for in-office team events are covered directly by the company card and do not need individual reimbursement.

Non-Reimbursable Expenses
The following are never reimbursable: personal entertainment, traffic or parking fines, airline lounge memberships, first-class upgrades, and any expense lacking an itemized receipt regardless of amount.

Corporate Card
Employees who travel more than once per quarter are eligible for a corporate card. Corporate card statements must be reconciled in Expensify within 15 days of the statement closing date, or the card may be suspended pending manager review.

Questions
Route reimbursement questions to finance@company via the #finance-help Slack channel; typical response time is 1 business day.`,
  },
];

async function main() {
  console.log("Seeding demo documents…");

  const seedUser = await prisma.user.upsert({
    where: { email: SEED_USER_EMAIL },
    update: {},
    create: { email: SEED_USER_EMAIL, name: "Seed System", role: "ADMIN", password: null },
  });

  for (const doc of SAMPLE_DOCS) {
    const existing = await prisma.document.findFirst({ where: { filename: doc.filename } });
    if (existing) {
      console.log(`Skipping "${doc.filename}" - already seeded.`);
      continue;
    }

    const blob = await put(`documents/seed-${Date.now()}-${doc.filename}`, doc.content, {
      access: "private",
      contentType: "text/plain",
    });

    const document = await prisma.document.create({
      data: {
        filename: doc.filename,
        mimeType: "text/plain",
        blobUrl: blob.url,
        uploadedBy: seedUser.id,
      },
    });

    const chunks = chunkText(doc.content);
    for (let i = 0; i < chunks.length; i++) {
      const embedding = await embedText(chunks[i]);
      await prisma.$executeRaw`
        INSERT INTO "Chunk" (id, "documentId", "chunkIndex", content, embedding, "createdAt")
        VALUES (${crypto.randomUUID()}, ${document.id}, ${i}, ${chunks[i]}, ${toVectorLiteral(embedding)}::vector, now())
      `;
    }

    console.log(`Seeded "${doc.filename}" with ${chunks.length} chunks.`);
  }

  console.log("Done.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authz";
import { extractPdfText } from "@/lib/pdf";
import { chunkText } from "@/lib/chunk";
import { embedText } from "@/lib/gemini";
import { toVectorLiteral } from "@/lib/vector";

export async function GET() {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const documents = await prisma.document.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { chunks: true } } },
  });

  return NextResponse.json({
    documents: documents.map((d) => ({
      id: d.id,
      filename: d.filename,
      mimeType: d.mimeType,
      createdAt: d.createdAt,
      chunkCount: d._count.chunks,
    })),
  });
}

export async function POST(request: Request) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
  }

  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  const buffer = Buffer.from(await file.arrayBuffer());

  let text: string;
  try {
    text = isPdf ? await extractPdfText(buffer) : buffer.toString("utf-8");
  } catch (err) {
    return NextResponse.json(
      { error: `Failed to read document: ${(err as Error).message}` },
      { status: 422 }
    );
  }

  const chunks = chunkText(text);
  if (chunks.length === 0) {
    return NextResponse.json({ error: "No extractable text found in that document." }, { status: 422 });
  }

  const blob = await put(`documents/${Date.now()}-${file.name}`, buffer, {
    access: "private",
    contentType: file.type || "application/octet-stream",
  });

  const document = await prisma.document.create({
    data: {
      filename: file.name,
      mimeType: file.type || "text/plain",
      blobUrl: blob.url,
      uploadedBy: session.user.id,
    },
  });

  // Embed and insert each chunk. Embedding is a raw SQL insert since
  // Prisma's client can't write to an Unsupported("vector(768)") column.
  for (let i = 0; i < chunks.length; i++) {
    const embedding = await embedText(chunks[i]);
    await prisma.$executeRaw`
      INSERT INTO "Chunk" (id, "documentId", "chunkIndex", content, embedding, "createdAt")
      VALUES (${crypto.randomUUID()}, ${document.id}, ${i}, ${chunks[i]}, ${toVectorLiteral(embedding)}::vector, now())
    `;
  }

  return NextResponse.json({
    document: { id: document.id, filename: document.filename, chunkCount: chunks.length },
  });
}

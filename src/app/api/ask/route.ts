import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/authz";
import { embedText, generateGroundedAnswer } from "@/lib/gemini";
import { toVectorLiteral } from "@/lib/vector";

const TOP_K = 5;
// Cosine similarity (1 - cosine distance) below this is treated as "nothing relevant found".
const SIMILARITY_THRESHOLD = 0.5;

type MatchRow = {
  content: string;
  documentId: string;
  filename: string;
  similarity: number;
};

export async function POST(request: Request) {
  const session = await requireSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!question) return NextResponse.json({ error: "Question is required." }, { status: 400 });

  let questionEmbedding: number[];
  try {
    questionEmbedding = await embedText(question);
  } catch (err) {
    console.warn("[ask] embedding failed:", err);
    return NextResponse.json({
      answer:
        "The AI backend is unavailable right now (embedding request failed), so I can't search the knowledge base. Please try again shortly.",
      sources: [],
      demo: true,
    });
  }

  const vectorLiteral = toVectorLiteral(questionEmbedding);
  const matches = await prisma.$queryRaw<MatchRow[]>`
    SELECT c.content as content, d.id as "documentId", d.filename as filename,
           1 - (c.embedding <=> ${vectorLiteral}::vector) as similarity
    FROM "Chunk" c
    JOIN "Document" d ON d.id = c."documentId"
    ORDER BY c.embedding <=> ${vectorLiteral}::vector
    LIMIT ${TOP_K}
  `;

  const best = matches[0]?.similarity ?? 0;
  if (matches.length === 0 || best < SIMILARITY_THRESHOLD) {
    return NextResponse.json({
      answer:
        "I couldn't find anything relevant to that question in the uploaded documents. Try rephrasing, or ask an admin to upload a document that covers this.",
      sources: [],
      demo: false,
    });
  }

  const sources = [...new Map(matches.map((m) => [m.documentId, m.filename])).entries()].map(
    ([documentId, filename]) => ({ documentId, filename })
  );

  try {
    const answer = await generateGroundedAnswer(
      question,
      matches.map((m) => ({ content: m.content, documentName: m.filename }))
    );
    return NextResponse.json({ answer, sources, demo: false });
  } catch (err) {
    console.warn("[ask] generation failed:", err);
    return NextResponse.json({
      answer:
        "The AI backend is unavailable right now (answer generation failed), even though relevant documents were found. Please try again shortly.",
      sources,
      demo: true,
    });
  }
}

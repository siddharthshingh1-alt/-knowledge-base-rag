import { NextResponse } from "next/server";
import { del, get } from "@vercel/blob";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authz";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const document = await prisma.document.findUnique({ where: { id } });
  if (!document) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const blob = await get(document.blobUrl, { access: "private" });
  if (!blob?.stream) return NextResponse.json({ error: "File not found in storage" }, { status: 404 });

  return new Response(blob.stream, {
    headers: {
      "Content-Type": document.mimeType,
      "Content-Disposition": `attachment; filename="${document.filename}"`,
    },
  });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const document = await prisma.document.findUnique({ where: { id } });
  if (!document) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await del(document.blobUrl).catch(() => {
    // Blob may already be gone; proceed to remove the DB record regardless.
  });
  await prisma.document.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}

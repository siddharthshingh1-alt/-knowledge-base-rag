import "./pdf-polyfills";
import fs from "node:fs";
import path from "node:path";
import { PDFParse } from "pdf-parse";

// pdf.js needs an explicit worker source in a serverless/bundled Node
// environment - it can't resolve pdf.worker.mjs's default relative path
// through Next.js's bundling. Read the file ourselves and hand pdf.js a
// self-contained data: URL rather than a path (also avoids pdf-parse's
// "/worker" submodule, which pulls in native canvas bindings we don't need
// for text extraction).
let workerConfigured = false;
function ensureWorker() {
  if (workerConfigured) return;
  const workerPath = path.join(
    process.cwd(),
    "node_modules/pdf-parse/dist/worker/pdf.worker.mjs"
  );
  const src = fs.readFileSync(workerPath, "utf-8");
  const dataUrl = `data:text/javascript;base64,${Buffer.from(src).toString("base64")}`;
  PDFParse.setWorker(dataUrl);
  workerConfigured = true;
}

export async function extractPdfText(data: Buffer): Promise<string> {
  ensureWorker();
  const parser = new PDFParse({ data });
  try {
    const result = await parser.getText();
    return result.text;
  } finally {
    await parser.destroy();
  }
}

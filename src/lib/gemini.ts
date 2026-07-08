const EMBEDDING_MODEL = "gemini-embedding-001";
const GENERATION_MODEL = "gemini-2.5-flash";
const EMBEDDING_DIM = 768;

function apiKey(): string {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not configured.");
  return key;
}

/** Embeds a single piece of text into a 768-dim vector via Gemini. */
export async function embedText(text: string): Promise<number[]> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${EMBEDDING_MODEL}:embedContent?key=${apiKey()}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: `models/${EMBEDDING_MODEL}`,
        content: { parts: [{ text }] },
        outputDimensionality: EMBEDDING_DIM,
      }),
    }
  );

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Gemini embeddings error (${response.status}): ${errBody}`);
  }

  const data = await response.json();
  const values = data?.embedding?.values;
  if (!Array.isArray(values)) {
    throw new Error("Gemini embeddings response had no values.");
  }
  return values;
}

/**
 * Generates a grounded answer from Gemini, given only the retrieved chunk
 * text as context. Instructed to refuse rather than guess if the context
 * doesn't actually answer the question.
 */
export async function generateGroundedAnswer(
  question: string,
  contextChunks: { content: string; documentName: string }[]
): Promise<string> {
  const context = contextChunks
    .map((c, i) => `[Source ${i + 1}: ${c.documentName}]\n${c.content}`)
    .join("\n\n");

  const systemPrompt = [
    "You are a knowledge base assistant. Answer the user's question using ONLY the context excerpts below.",
    "Do not use outside knowledge. If the context doesn't contain enough information to answer, say so honestly instead of guessing.",
    "Cite which source(s) you used by their bracketed number, e.g. [Source 1].",
    "",
    "CONTEXT:",
    context,
  ].join("\n");

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GENERATION_MODEL}:generateContent?key=${apiKey()}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: question }] }],
        systemInstruction: { parts: [{ text: systemPrompt }] },
      }),
    }
  );

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Gemini generation error (${response.status}): ${errBody}`);
  }

  const data = await response.json();
  const text = (data?.candidates?.[0]?.content?.parts || [])
    .map((p: { text?: string }) => p.text || "")
    .join("");

  if (!text) throw new Error("Gemini generation returned an empty response.");
  return text;
}

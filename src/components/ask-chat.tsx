"use client";

import { useState } from "react";

type Source = { documentId: string; filename: string };
type Turn = {
  question: string;
  answer?: string;
  sources?: Source[];
  loading?: boolean;
  error?: string;
};

export function AskChat() {
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = question.trim();
    if (!q) return;

    setQuestion("");
    setTurns((prev) => [...prev, { question: q, loading: true }]);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();

      setTurns((prev) =>
        prev.map((t, i) =>
          i === prev.length - 1
            ? { ...t, loading: false, answer: data.answer, sources: data.sources ?? [] }
            : t
        )
      );
    } catch {
      setTurns((prev) =>
        prev.map((t, i) => (i === prev.length - 1 ? { ...t, loading: false, error: "Request failed." } : t))
      );
    }
  }

  return (
    <div className="flex-1 flex flex-col max-w-3xl w-full mx-auto px-6 py-8 gap-6">
      {turns.length === 0 && (
        <p className="text-neutral-500 text-sm">
          Ask anything about the documents in your knowledge base.
        </p>
      )}

      <div className="flex-1 flex flex-col gap-6">
        {turns.map((t, i) => (
          <div key={i} className="space-y-2">
            <div className="font-medium">{t.question}</div>
            {t.loading && <div className="text-neutral-500 text-sm">Thinking…</div>}
            {t.error && <div className="text-red-600 text-sm">{t.error}</div>}
            {t.answer && (
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 px-4 py-3 whitespace-pre-wrap text-sm">
                {t.answer}
                {t.sources && t.sources.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500">
                    Sources: {t.sources.map((s) => s.filename).join(", ")}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2 sticky bottom-6">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask a question…"
          className="flex-1 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-4 py-2.5"
        />
        <button
          type="submit"
          className="rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-5 py-2.5 font-medium hover:opacity-90 transition"
        >
          Ask
        </button>
      </form>
    </div>
  );
}

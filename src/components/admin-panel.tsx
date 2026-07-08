"use client";

import { useEffect, useState } from "react";

type Doc = {
  id: string;
  filename: string;
  mimeType: string;
  createdAt: string;
  chunkCount: number;
};

export function AdminPanel() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingList, setLoadingList] = useState(true);

  async function loadDocs() {
    setLoadingList(true);
    const res = await fetch("/api/documents");
    const data = await res.json().catch(() => ({ documents: [] }));
    setDocs(data.documents ?? []);
    setLoadingList(false);
  }

  useEffect(() => {
    loadDocs();
  }, []);

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = e.currentTarget;
    const fileInput = form.elements.namedItem("file") as HTMLInputElement;
    const file = fileInput.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/documents", { method: "POST", body: formData });
    const data = await res.json().catch(() => ({}));
    setUploading(false);

    if (!res.ok) {
      setError(data.error ?? "Upload failed.");
      return;
    }
    form.reset();
    loadDocs();
  }

  async function handleDelete(id: string) {
    await fetch(`/api/documents/${id}`, { method: "DELETE" });
    loadDocs();
  }

  return (
    <div className="max-w-3xl w-full mx-auto px-6 py-8 space-y-8">
      <div>
        <h1 className="text-xl font-semibold">Manage documents</h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Upload PDF or plain text files. Each is split into chunks and embedded for search.
        </p>
      </div>

      <form onSubmit={handleUpload} className="flex items-center gap-3">
        <input
          type="file"
          name="file"
          accept=".pdf,.txt,.md,text/plain,application/pdf"
          required
          className="text-sm"
        />
        <button
          type="submit"
          disabled={uploading}
          className="rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-4 py-2 text-sm font-medium hover:opacity-90 transition disabled:opacity-50"
        >
          {uploading ? "Uploading…" : "Upload"}
        </button>
      </form>
      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="space-y-2">
        {loadingList && <p className="text-sm text-neutral-500">Loading…</p>}
        {!loadingList && docs.length === 0 && (
          <p className="text-sm text-neutral-500">No documents uploaded yet.</p>
        )}
        {docs.map((d) => (
          <div
            key={d.id}
            className="flex items-center justify-between rounded-lg border border-neutral-200 dark:border-neutral-800 px-4 py-3"
          >
            <div>
              <div className="font-medium text-sm">{d.filename}</div>
              <div className="text-xs text-neutral-500">
                {d.chunkCount} chunks · {new Date(d.createdAt).toLocaleString()}
              </div>
            </div>
            <div className="flex gap-3 text-sm">
              <a href={`/api/documents/${d.id}`} className="underline">
                Download
              </a>
              <button onClick={() => handleDelete(d.id)} className="text-red-600 underline">
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

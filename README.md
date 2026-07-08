# Knowledge Base — AI Search (RAG)

An internal knowledge base tool: admins upload documents, anyone signed in can ask questions in
plain English and get answers grounded in the actual uploaded content, with sources cited — and an
honest "I don't know" when nothing relevant was uploaded.

## Stack

- **Next.js (App Router)** — pages, API routes, and auth in one deployable unit on Vercel.
- **Auth.js v5** — Google OAuth + email/password (`Credentials`), JWT sessions, `Prisma` adapter.
  Roles (`ADMIN` / `MEMBER`) live on the `User` row; anyone signing in with an email in
  `ADMIN_EMAILS` is promoted to Admin automatically.
- **Postgres (Neon, via Vercel) + pgvector** — one database for users, documents, chunks, *and*
  embeddings. No separate vector DB service needed at this scale (brute-force cosine similarity
  is plenty fast for a few hundred chunks).
- **Gemini** — `gemini-embedding-001` for embeddings (truncated to 768 dims), `gemini-2.5-flash`
  for grounded answer generation. Same API key/provider for both, no extra service.
- **Vercel Blob** — stores the original uploaded file (PDF/text) for admin re-download.

## How it works

**Upload (Admin only):** extract text (PDF via `pdf-parse`, plain text read directly) → split into
~800-char overlapping chunks → embed each chunk → store chunk text + embedding + source filename in
Postgres; original file kept in Blob storage.

**Ask (any signed-in user):** embed the question → pgvector similarity search for the top few
chunks → if nothing clears a similarity threshold, say so honestly instead of guessing → otherwise
send the question + only those chunks to Gemini with a "ground your answer in this context only"
system prompt, and return the source document names alongside the answer (not left to the model to
mention correctly).

Ships with two seeded sample documents (`prisma/seed.mts`) so search works immediately without
uploading anything first.

## Local setup

1. Copy `.env.local.example` to `.env.local` (or see the env var list below) and fill in real values.
2. Install dependencies (also generates the Prisma client via `postinstall`):
   ```bash
   npm install
   ```
3. Apply migrations and seed demo data:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```
4. Run the dev server:
   ```bash
   npm run dev
   ```

Without `GEMINI_API_KEY` set (or if a Gemini call fails), `/api/ask` degrades gracefully with a
clear "AI backend unavailable" message instead of crashing or guessing.

## Environment variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Pooled Postgres connection string (Neon) |
| `DATABASE_URL_UNPOOLED` | Direct connection, used only by `prisma.config.ts` for migrations |
| `AUTH_SECRET` | Auth.js session encryption secret |
| `AUTH_TRUST_HOST` | `true` — required behind Vercel's proxy |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Google OAuth client, from [Google Cloud Console](https://console.cloud.google.com/apis/credentials) |
| `ADMIN_EMAILS` | Comma-separated emails auto-promoted to Admin on sign-in |
| `GEMINI_API_KEY` | Gemini API key (embeddings + generation) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob store token |

## Project structure

```
prisma/
  schema.prisma      # User/Account/Session (Auth.js) + Document + Chunk (pgvector)
  seed.mts           # demo documents with real computed embeddings
src/
  auth.ts            # Auth.js config: providers, JWT/session callbacks, admin promotion
  proxy.ts           # optimistic route-protection redirects (Next 16's renamed middleware)
  lib/
    prisma.ts        # Prisma Client via the pg driver adapter
    gemini.ts        # embeddings + grounded generation calls
    chunk.ts, pdf.ts, vector.ts, authz.ts
  app/
    page.tsx         # public landing page
    login/, signup/  # auth pages
    ask/             # Q&A UI (any signed-in user)
    admin/           # upload/manage documents (Admin only)
    api/             # signup, documents (upload/list/delete), ask
```

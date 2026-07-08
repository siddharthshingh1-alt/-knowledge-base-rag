import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";

export default async function LandingPage() {
  const session = await auth();
  if (session?.user) redirect("/ask");

  return (
    <main className="flex-1 flex flex-col items-center justify-center px-6 py-24 text-center gap-8 max-w-3xl mx-auto">
      <div className="space-y-4">
        <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight">
          Stop searching. Start asking.
        </h1>
        <p className="text-lg text-neutral-600 dark:text-neutral-400">
          Upload your team&apos;s documents, then ask questions in plain English. Every answer is
          grounded in your actual content — with the source documents cited — and it says so
          honestly when it can&apos;t find an answer, instead of guessing.
        </p>
      </div>

      <div className="flex gap-4">
        <Link
          href="/signup"
          className="rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-6 py-3 font-medium hover:opacity-90 transition"
        >
          Get started
        </Link>
        <Link
          href="/login"
          className="rounded-full border border-neutral-300 dark:border-neutral-700 px-6 py-3 font-medium hover:bg-neutral-100 dark:hover:bg-neutral-900 transition"
        >
          Sign in
        </Link>
      </div>

      <dl className="grid sm:grid-cols-3 gap-6 mt-8 text-left">
        <div>
          <dt className="font-medium">Grounded answers</dt>
          <dd className="text-sm text-neutral-600 dark:text-neutral-400">
            Every response is built only from your uploaded documents, not generic AI knowledge.
          </dd>
        </div>
        <div>
          <dt className="font-medium">Cited sources</dt>
          <dd className="text-sm text-neutral-600 dark:text-neutral-400">
            See exactly which document backs each answer, so you can verify it yourself.
          </dd>
        </div>
        <div>
          <dt className="font-medium">Honest when unsure</dt>
          <dd className="text-sm text-neutral-600 dark:text-neutral-400">
            If nothing relevant was uploaded, it tells you — it doesn&apos;t make something up.
          </dd>
        </div>
      </dl>
    </main>
  );
}

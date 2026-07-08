import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";

export function NavBar({ role, email }: { role: "ADMIN" | "MEMBER"; email: string }) {
  return (
    <header className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-800">
      <div className="flex items-center gap-6">
        <span className="font-semibold">Knowledge Base</span>
        <nav className="flex gap-4 text-sm">
          <Link href="/ask" className="hover:underline">
            Ask
          </Link>
          {role === "ADMIN" && (
            <Link href="/admin" className="hover:underline">
              Admin
            </Link>
          )}
        </nav>
      </div>
      <div className="flex items-center gap-4 text-sm text-neutral-600 dark:text-neutral-400">
        <span>{email}</span>
        <SignOutButton />
      </div>
    </header>
  );
}

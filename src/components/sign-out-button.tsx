"use client";

import { signOut } from "next-auth/react";

export function SignOutButton() {
  return (
    <button
      onClick={() => signOut({ callbackUrl: "/" })}
      className="text-sm text-neutral-600 dark:text-neutral-400 hover:underline"
    >
      Sign out
    </button>
  );
}

import { auth } from "@/auth";

export async function requireSession() {
  const session = await auth();
  if (!session?.user) return null;
  return session;
}

export async function requireAdmin() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") return null;
  return session;
}

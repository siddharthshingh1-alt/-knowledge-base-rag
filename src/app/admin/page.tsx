import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { NavBar } from "@/components/nav-bar";
import { AdminPanel } from "@/components/admin-panel";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMIN") redirect("/ask");

  return (
    <div className="flex flex-col flex-1">
      <NavBar role={session.user.role} email={session.user.email ?? ""} />
      <AdminPanel />
    </div>
  );
}

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { NavBar } from "@/components/nav-bar";
import { AskChat } from "@/components/ask-chat";

export default async function AskPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="flex flex-col flex-1">
      <NavBar role={session.user.role} email={session.user.email ?? ""} />
      <AskChat />
    </div>
  );
}

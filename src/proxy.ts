import { NextResponse } from "next/server";
import { auth } from "@/auth";

// Optimistic checks only (JWT decode, no DB hit) - real enforcement happens
// in each Server Component / Route Handler via requireSession/requireAdmin.
export default auth((req) => {
  const { pathname } = req.nextUrl;
  const user = req.auth?.user;

  if (pathname.startsWith("/ask") && !user) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }

  if (pathname.startsWith("/admin")) {
    if (!user) return NextResponse.redirect(new URL("/login", req.nextUrl));
    if (user.role !== "ADMIN") return NextResponse.redirect(new URL("/ask", req.nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/ask/:path*", "/admin/:path*"],
};

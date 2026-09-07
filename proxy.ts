import { NextRequest, NextResponse } from "next/server";

import { decrypt } from "@/lib/jwt";

const protectedRoutes = [
  "/dashboard",
  "/transactions",
  "/categories",
  "/wallets",
  "/budgets",
  "/templates",
];
const publicRoutes = ["/login", "/register", "/"];

export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const isProtectedRoute = protectedRoutes.some(
    (route) => path === route || path.startsWith(route + "/")
  );
  const isPublicRoute = publicRoutes.includes(path);

  const session = await decrypt(req.cookies.get("session")?.value);

  if (isProtectedRoute && !session?.userId) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }

  if (isPublicRoute && session?.userId) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
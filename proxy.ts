import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

/**
 * Edge gate for private areas (defence in depth – every admin page and
 * server action also calls requireAdmin()).
 */
const secret = () => {
  const s = process.env.AUTH_SECRET;
  if (!s && process.env.NODE_ENV === "production") return null; // never accept sessions signed with the dev fallback
  return new TextEncoder().encode(s || "dev-only-insecure-secret-change-me-aparna-collections");
};

const PUBLIC_ADMIN = ["/admin/login", "/admin/forgot-password", "/admin/reset-password"];

export async function proxy(req: NextRequest) {
  const token = req.cookies.get("ac_session")?.value;
  let role: string | null = null;
  const key = secret();
  if (token && key) {
    try {
      role = String((await jwtVerify(token, key)).payload.role);
    } catch {}
  }
  const { pathname } = req.nextUrl;
  const url = req.nextUrl.clone();
  // Admin portal: its own sign-in pages are public, everything else needs an admin session.
  if (pathname.startsWith("/admin")) {
    const publicPage = PUBLIC_ADMIN.some((p) => pathname === p);
    if (publicPage) return NextResponse.next(); // the login page itself sends signed-in admins on (it can check the full session)
    if (role !== "admin") {
      url.pathname = "/admin/login";
      url.search = pathname === "/admin" ? "" : `?next=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }
  if (pathname.startsWith("/account") && !role) {
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/account/:path*"] };

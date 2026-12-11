import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { db } from "./db";
import type { User } from "./types";

export const SESSION_COOKIE = "ac_session";
const MAX_AGE = 60 * 60 * 24 * 14; // 14 days
/** Admin sign-ins end when the browser closes, or after 8 hours: the ID and password are asked again. */
const ADMIN_MAX_AGE = 60 * 60 * 8;

export function authSecret() {
  const s = process.env.AUTH_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET must be set in production");
  return new TextEncoder().encode(s || "dev-only-insecure-secret-change-me-aparna-collections");
}

export type SessionPayload = { uid: string; role: "customer" | "admin"; sv: number };

export async function createSession(user: Pick<User, "id" | "role" | "sessionVersion">) {
  const admin = user.role === "admin";
  const token = await new SignJWT({ uid: user.id, role: user.role, sv: user.sessionVersion ?? 0 })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${admin ? ADMIN_MAX_AGE : MAX_AGE}s`)
    .sign(authSecret());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // admins get a browser-session cookie (no maxAge): closing the browser signs them out
    ...(admin ? {} : { maxAge: MAX_AGE }),
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function readSession(): Promise<SessionPayload | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, authSecret());
    return { uid: String(payload.uid), role: payload.role === "admin" ? "admin" : "customer", sv: Number(payload.sv ?? 0) };
  } catch {
    return null;
  }
}

export type SafeUser = Omit<User, "passwordHash">;
export const toSafe = ({ passwordHash: _ph, ...u }: User): SafeUser => u;

export async function currentUser(): Promise<SafeUser | null> {
  const s = await readSession();
  if (!s) return null;
  const u = await db.get("users", s.uid);
  // a password change/reset signs out older sessions
  return u && (u.sessionVersion ?? 0) === s.sv ? toSafe(u) : null;
}

export async function requireUser(next = "/account"): Promise<SafeUser> {
  const u = await currentUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  return u;
}

/** Use at the top of every admin page and admin server action. */
export async function requireAdmin(): Promise<SafeUser> {
  const u = await currentUser();
  if (!u || u.role !== "admin") redirect("/admin/login");
  return u;
}

export const hashPassword = (p: string) => bcrypt.hash(p, 10);
export const checkPassword = (p: string, h: string) => bcrypt.compare(p, h);

/* Simple in-memory rate limiter (per server instance). */
const buckets = new Map<string, { n: number; reset: number }>();
export function rateLimit(key: string, limit: number, windowMs: number) {
  const nowMs = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < nowMs) {
    buckets.set(key, { n: 1, reset: nowMs + windowMs });
    return true;
  }
  b.n++;
  return b.n <= limit;
}

/** For admin API routes: the signed-in admin, or null (respond 401) – never redirects. */
export async function adminOrNull(): Promise<SafeUser | null> {
  const u = await currentUser();
  return u?.role === "admin" ? u : null;
}

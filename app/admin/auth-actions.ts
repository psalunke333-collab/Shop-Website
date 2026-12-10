"use server";

import crypto from "crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db, newId } from "@/lib/db";
import { checkPassword, createSession, destroySession, hashPassword, rateLimit, requireAdmin } from "@/lib/auth";
import { sendEmail } from "@/lib/notify";
import { SITE_URL } from "@/lib/site";

/**
 * Admin portal sign-in, sign-out and password reset. These run before the admin is
 * signed in, so unlike app/admin/actions.ts they do not call requireAdmin() up front.
 */

type Result = { ok?: string; error?: string } | null;

const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);
const RESET_MINUTES = 30;
const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const Email = z.string().trim().toLowerCase().email();

async function ip() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

const safeNext = (n: string) => (n.startsWith("/admin") && !n.startsWith("/admin/login") && !n.includes("//") ? n : "/admin");

export async function adminLogin(_: Result, fd: FormData): Promise<Result> {
  const email = Email.safeParse(str(fd, "email"));
  const password = String(fd.get("password") ?? "");
  if (!email.success || !password) return { error: "Enter your email and password." };
  const who = await ip();
  if (!rateLimit(`admin-login:${who}`, 10, 900_000) || !rateLimit(`admin-login:${email.data}`, 6, 900_000)) {
    return { error: "Too many attempts. Please wait 15 minutes and try again." };
  }
  const u = await db.findOne("users", (x) => x.email === email.data);
  const ok = await checkPassword(password.slice(0, 200), u?.passwordHash ?? DUMMY_HASH); // always compare: same timing either way
  // Same message for a wrong password and a non-admin account, so the page doesn't reveal which emails are admins.
  if (!u || !ok || u.role !== "admin") return { error: "Incorrect email or password." };
  await createSession(u);
  redirect(safeNext(str(fd, "next")));
}

export async function adminLogout() {
  await destroySession();
  redirect("/admin/login?signedOut=1");
}

const GENERIC_SENT = `If that email belongs to the admin account, a reset link is on its way. It works for ${RESET_MINUTES} minutes. Check your spam folder too.`;

export async function requestPasswordReset(_: Result, fd: FormData): Promise<Result> {
  const email = Email.safeParse(str(fd, "email"));
  if (!email.success) return { error: "Enter the email address you use to log in." };
  const who = await ip();
  if (!rateLimit(`reset:${who}`, 5, 3600_000) || !rateLimit(`reset:${email.data}`, 3, 3600_000)) {
    return { error: "Too many reset requests. Please try again in an hour." };
  }
  const u = await db.findOne("users", (x) => x.email === email.data && x.role === "admin");
  if (!u) return { ok: GENERIC_SENT }; // don't reveal whether the account exists

  // one live link at a time
  for (const r of await db.find("passwordResets", (r) => r.userId === u.id && !r.usedAt)) await db.update("passwordResets", r.id, { usedAt: new Date().toISOString() });
  const token = crypto.randomBytes(32).toString("base64url");
  await db.put("passwordResets", {
    id: newId("pr"),
    userId: u.id,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + RESET_MINUTES * 60_000).toISOString(),
    usedAt: null,
    createdAt: new Date().toISOString(),
  });
  const link = `${SITE_URL}/admin/reset-password?token=${token}`;
  await sendEmail(
    u.email,
    "Reset your APARNA COLLECTIONS admin password",
    `Hello ${u.name},\n\nSomeone (hopefully you) asked to reset the password for the APARNA COLLECTIONS admin portal.\n\nChoose a new password here (the link works for ${RESET_MINUTES} minutes, once):\n${link}\n\nIf you didn't ask for this, ignore this email – your password stays the same.`,
    { logBody: "[Password reset link – hidden for security]" },
  );
  if (process.env.NODE_ENV !== "production" && !(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)) {
    // Local development without an email provider: show the link in the server terminal.
    console.info(`\n[dev] Admin password reset link for ${u.email}:\n${link}\n`);
  }
  return { ok: GENERIC_SENT };
}

async function liveReset(token: string) {
  if (!token || token.length > 100) return null;
  const hash = sha256(token);
  const r = await db.findOne("passwordResets", (x) => x.tokenHash === hash);
  if (!r || r.usedAt || new Date(r.expiresAt).getTime() < Date.now()) return null;
  return r;
}

export async function resetLinkIsValid(token: string) {
  return !!(await liveReset(token));
}

export async function resetPassword(_: Result, fd: FormData): Promise<Result> {
  const who = await ip();
  if (!rateLimit(`reset-use:${who}`, 10, 900_000)) return { error: "Too many attempts. Please wait 15 minutes." };
  const r = await liveReset(str(fd, "token"));
  if (!r) return { error: "This reset link has expired or was already used. Please request a new one." };
  const pw = String(fd.get("password") ?? "");
  if (pw.length < 10 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return { error: "Use at least 10 characters with letters and numbers." };
  if (pw !== String(fd.get("confirm") ?? "")) return { error: "The two passwords don't match." };
  const u = await db.get("users", r.userId);
  if (!u || u.role !== "admin") return { error: "This reset link is no longer valid." };
  await db.update("users", u.id, { passwordHash: await hashPassword(pw), sessionVersion: (u.sessionVersion ?? 0) + 1 });
  await db.update("passwordResets", r.id, { usedAt: new Date().toISOString() });
  redirect("/admin/login?reset=1");
}

/** Changes the email used to sign in (and to receive reset links). Needs the current password. */
export async function changeAdminEmail(_: Result, fd: FormData): Promise<Result> {
  const admin = await requireAdmin();
  const email = Email.safeParse(str(fd, "email"));
  if (!email.success) return { error: "Enter a valid email address." };
  const u = await db.get("users", admin.id);
  if (!u || !(await checkPassword(String(fd.get("password") ?? ""), u.passwordHash))) return { error: "Your current password is incorrect." };
  if (await db.findOne("users", (x) => x.email === email.data && x.id !== u.id)) return { error: "That email is already used by another account." };
  await db.update("users", u.id, { email: email.data });
  return { ok: `Login email changed to ${email.data}` };
}

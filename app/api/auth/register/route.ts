import { NextResponse } from "next/server";
import { z } from "zod";
import { db, newId } from "@/lib/db";
import { createSession, hashPassword, rateLimit } from "@/lib/auth";
import { clientIp, parseJson } from "@/lib/http";
import type { User } from "@/lib/types";

const REFERRAL_POINTS = 100;

const Body = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(120),
  phone: z.string().trim().regex(/^(\+91)?[6-9]\d{9}$/, "Enter a valid 10-digit mobile number").optional().or(z.literal("")),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100)
    .regex(/[A-Za-z]/, "Password needs a letter")
    .regex(/\d/, "Password needs a number"),
  referralCode: z.string().trim().toUpperCase().max(20).optional().or(z.literal("")),
  birthday: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  consentEmail: z.boolean().default(false),
  consentWhatsapp: z.boolean().default(false),
});

export async function POST(req: Request) {
  if (!rateLimit(`register:${clientIp(req)}`, 5, 3600_000)) return NextResponse.json({ error: "Too many sign-ups from this network. Please try later." }, { status: 429 });
  const p = await parseJson(req, Body);
  if ("error" in p) return p.error;
  const b = p.data;
  if (await db.findOne("users", (u) => u.email === b.email)) return NextResponse.json({ error: "An account with this email already exists. Please log in." }, { status: 409 });

  let referrer: User | null = null;
  if (b.referralCode) {
    referrer = await db.findOne("users", (u) => u.referralCode === b.referralCode && u.role === "customer");
    if (!referrer) return NextResponse.json({ error: "That referral code isn't valid." }, { status: 400 });
  }
  const code = (b.name.replace(/[^A-Za-z]/g, "").slice(0, 5).toUpperCase() || "APARNA") + Math.floor(100 + Math.random() * 900);
  const user: User = {
    id: newId("u"),
    email: b.email,
    name: b.name,
    phone: b.phone || undefined,
    passwordHash: await hashPassword(b.password),
    role: "customer",
    addresses: [],
    wishlist: [],
    loyaltyPoints: referrer ? REFERRAL_POINTS : 0,
    referralCode: code,
    referredBy: referrer?.id ?? null,
    birthday: b.birthday || null,
    anniversary: null,
    consent: { email: b.consentEmail, whatsapp: b.consentWhatsapp },
    createdAt: new Date().toISOString(),
  };
  await db.put("users", user);
  if (referrer) await db.update("users", referrer.id, { loyaltyPoints: referrer.loyaltyPoints + REFERRAL_POINTS });
  if (b.consentEmail && !(await db.findOne("subscribers", (s) => s.email === b.email))) {
    await db.put("subscribers", { id: newId("s"), email: b.email, source: "register", createdAt: user.createdAt });
  }
  await createSession(user);
  return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role, loyaltyPoints: user.loyaltyPoints } });
}

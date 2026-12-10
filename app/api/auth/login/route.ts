import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { checkPassword, createSession, rateLimit } from "@/lib/auth";
import { clientIp, parseJson } from "@/lib/http";
import bcrypt from "bcryptjs";

const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);

const Body = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email"), password: z.string().min(1, "Enter your password").max(200) });

export async function POST(req: Request) {
  const p = await parseJson(req, Body);
  if ("error" in p) return p.error;
  if (!rateLimit(`login:${clientIp(req)}`, 10, 900_000) || !rateLimit(`login:${p.data.email}`, 8, 900_000)) {
    return NextResponse.json({ error: "Too many login attempts. Please wait 15 minutes." }, { status: 429 });
  }
  const u = await db.findOne("users", (x) => x.email === p.data.email);
  // constant-ish time: always run a bcrypt compare
  const ok = await checkPassword(p.data.password, u?.passwordHash ?? DUMMY_HASH);
  if (!u || !ok) return NextResponse.json({ error: "Incorrect email or password." }, { status: 401 });
  await createSession(u);
  return NextResponse.json({ user: { id: u.id, name: u.name, email: u.email, role: u.role, loyaltyPoints: u.loyaltyPoints } });
}

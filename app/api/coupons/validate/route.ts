import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimit, readSession } from "@/lib/auth";
import { clientIp, parseJson } from "@/lib/http";
import { couponProblem } from "@/lib/pricing";
import { isBirthdayMonth } from "@/lib/orders";

const Body = z.object({ code: z.string().trim().toUpperCase().min(2).max(30), subtotal: z.number().min(0), email: z.string().optional(), phone: z.string().optional() });

export async function POST(req: Request) {
  if (!rateLimit(`coupon:${clientIp(req)}`, 30, 600_000)) return NextResponse.json({ error: "Too many attempts" }, { status: 429 });
  const p = await parseJson(req, Body);
  if ("error" in p) return p.error;
  const s = await readSession();
  const user = s ? await db.get("users", s.uid) : null;
  const c = await db.findOne("coupons", (x) => x.code === p.data.code);
  const email = (user?.email ?? p.data.email ?? "").toLowerCase();
  const phone10 = (p.data.phone ?? "").replace(/\D/g, "").slice(-10);
  const prev = await db.find("orders", (o) => o.status !== "cancelled" && o.status !== "pending_payment" && ((!!user && o.userId === user.id) || (!!email && o.email === email) || (phone10.length === 10 && o.phone.replace(/\D/g, "").slice(-10) === phone10)));
  const problem = couponProblem(c, p.data.subtotal, { isFirstOrder: prev.length === 0, isBirthdayMonth: isBirthdayMonth(user), isLoggedIn: !!user });
  if (problem || !c) return NextResponse.json({ error: problem ?? "Invalid coupon" }, { status: 400 });
  return NextResponse.json({ coupon: c });
}

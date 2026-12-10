import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/auth";
import { clientIp } from "@/lib/http";

/** Guest order lookup: order number + the phone number used at checkout. */
export async function GET(req: Request) {
  if (!rateLimit(`track:${clientIp(req)}`, 20, 600_000)) return NextResponse.json({ error: "Too many attempts" }, { status: 429 });
  const u = new URL(req.url).searchParams;
  const number = (u.get("number") ?? "").trim().toUpperCase();
  const phone = (u.get("phone") ?? "").replace(/\D/g, "").slice(-10);
  if (!number || phone.length !== 10) return NextResponse.json({ error: "Enter your order number and 10-digit phone number" }, { status: 400 });
  const o = await db.findOne("orders", (x) => x.number === number && x.phone.replace(/\D/g, "").slice(-10) === phone);
  if (!o) return NextResponse.json({ error: "We couldn't find an order with those details." }, { status: 404 });
  return NextResponse.json({ href: `/order/${o.id}?k=${o.accessKey ?? ""}` });
}

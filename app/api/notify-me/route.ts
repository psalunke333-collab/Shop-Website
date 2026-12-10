import { NextResponse } from "next/server";
import { z } from "zod";
import { db, newId } from "@/lib/db";
import { rateLimit } from "@/lib/auth";
import { clientIp, parseJson } from "@/lib/http";

const Body = z
  .object({
    productId: z.string().max(40),
    size: z.string().max(20).optional(),
    email: z.string().trim().email("Please enter a valid email").max(120).optional(),
    phone: z.string().trim().regex(/^\+?[0-9 ]{10,15}$/, "Please enter a valid mobile number").optional(),
  })
  .refine((d) => d.email || d.phone, { message: "Enter your email or WhatsApp number" });

export async function POST(req: Request) {
  if (!rateLimit(`notify:${clientIp(req)}`, 20, 3600_000)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const p = await parseJson(req, Body);
  if ("error" in p) return p.error;
  if (!(await db.get("products", p.data.productId))) return NextResponse.json({ error: "Product not found" }, { status: 404 });
  await db.put("notifyRequests", { id: newId("n"), ...p.data, notified: false, createdAt: new Date().toISOString() });
  return NextResponse.json({ ok: true });
}

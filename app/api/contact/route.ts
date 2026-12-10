import { NextResponse } from "next/server";
import { z } from "zod";
import { db, newId } from "@/lib/db";
import { rateLimit } from "@/lib/auth";
import { clientIp, parseJson } from "@/lib/http";

const Body = z
  .object({
    name: z.string().trim().min(2, "Please enter your name").max(80),
    email: z.string().trim().email("Invalid email").max(120).optional().or(z.literal("")),
    phone: z.string().trim().regex(/^\+?[0-9 ]{10,15}$/, "Invalid phone number").optional().or(z.literal("")),
    message: z.string().trim().min(5, "Please write a message").max(2000),
  })
  .refine((d) => d.email || d.phone, { message: "Please share your email or phone so we can reply" });

export async function POST(req: Request) {
  if (!rateLimit(`contact:${clientIp(req)}`, 5, 3600_000)) return NextResponse.json({ error: "Too many messages – please try later or WhatsApp us." }, { status: 429 });
  const p = await parseJson(req, Body);
  if ("error" in p) return p.error;
  await db.put("messages", { id: newId("msg"), ...p.data, createdAt: new Date().toISOString(), handled: false });
  return NextResponse.json({ ok: true });
}

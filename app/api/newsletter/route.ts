import { NextResponse } from "next/server";
import { z } from "zod";
import { db, newId } from "@/lib/db";
import { rateLimit } from "@/lib/auth";
import { clientIp, parseJson } from "@/lib/http";

const Body = z.object({ email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(120), source: z.string().max(40).default("newsletter") });

export async function POST(req: Request) {
  if (!rateLimit(`nl:${clientIp(req)}`, 10, 3600_000)) return NextResponse.json({ error: "Too many attempts" }, { status: 429 });
  const p = await parseJson(req, Body);
  if ("error" in p) return p.error;
  const exists = await db.findOne("subscribers", (s) => s.email === p.data.email);
  if (!exists) await db.put("subscribers", { id: newId("s"), email: p.data.email, source: p.data.source, createdAt: new Date().toISOString() });
  return NextResponse.json({ ok: true });
}

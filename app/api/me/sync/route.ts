import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { readSession } from "@/lib/auth";
import { parseJson } from "@/lib/http";

export async function GET() {
  const s = await readSession();
  if (!s) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const u = await db.get("users", s.uid);
  return NextResponse.json({ wishlist: u?.wishlist ?? [] });
}

const Body = z.object({
  wishlist: z.array(z.string().max(40)).max(200),
  cart: z.array(z.object({ productId: z.string().max(40), size: z.string().max(20), color: z.string().max(40), qty: z.number().int().min(1).max(10) })).max(50),
});

/** Saves wishlist & cart to the account – powers cross-device wishlist and abandoned-cart reminders. */
export async function POST(req: Request) {
  const s = await readSession();
  if (!s) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const p = await parseJson(req, Body);
  if ("error" in p) return p.error;
  await db.update("users", s.uid, { wishlist: p.data.wishlist });
  const existing = await db.get("carts", s.uid);
  const changed = JSON.stringify(existing?.lines ?? []) !== JSON.stringify(p.data.cart);
  if (changed) {
    if (p.data.cart.length) await db.put("carts", { id: s.uid, userId: s.uid, lines: p.data.cart, updatedAt: new Date().toISOString(), remindedAt: null });
    else if (existing) await db.remove("carts", s.uid);
  }
  return NextResponse.json({ ok: true });
}

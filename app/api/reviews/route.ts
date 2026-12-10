import { NextResponse } from "next/server";
import { z } from "zod";
import { db, newId } from "@/lib/db";
import { rateLimit, readSession } from "@/lib/auth";
import { clientIp } from "@/lib/http";
import { uploadImage } from "@/lib/upload";

const Body = z.object({
  productId: z.string().max(40),
  rating: z.coerce.number().int().min(1).max(5),
  name: z.string().trim().min(2).max(60),
  title: z.string().trim().min(2).max(80),
  body: z.string().trim().min(10, "Please write at least 10 characters").max(1500),
});

/** Reviews are stored unapproved; the owner approves them in Admin → Reviews. */
export async function POST(req: Request) {
  if (!rateLimit(`review:${clientIp(req)}`, 5, 3600_000)) return NextResponse.json({ error: "Too many reviews – please try later." }, { status: 429 });
  const fd = await req.formData();
  const parsed = Body.safeParse(Object.fromEntries(["productId", "rating", "name", "title", "body"].map((k) => [k, fd.get(k)])));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid review" }, { status: 400 });
  if (!(await db.get("products", parsed.data.productId))) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  let photo: string | null = null;
  const f = fd.get("photo");
  if (f instanceof File && f.size > 0) {
    try {
      photo = await uploadImage(f, "reviews");
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message : "Photo upload failed" }, { status: 400 });
    }
  }
  const s = await readSession();
  let verified = false;
  if (s) {
    const orders = await db.find("orders", (o) => o.userId === s.uid && o.status === "delivered");
    verified = orders.some((o) => o.lines.some((l) => l.productId === parsed.data.productId));
  }
  await db.put("reviews", { id: newId("r"), ...parsed.data, userId: s?.uid ?? null, photo, approved: false, verified, createdAt: new Date().toISOString() });
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { TRYON_ENABLED } from "@/lib/features";
import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/auth";
import { getTryOnStatus, signJob, startTryOn, tryOnConfigured, TryOnError, verifyJob } from "@/lib/tryon";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 8 * 1024 * 1024;

const Body = z.object({
  productId: z.string().min(1).max(40),
  image: z.string().regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, "Please upload a JPG, PNG or WEBP photo."),
  consent: z.literal(true, { message: "Please accept the privacy notice to continue." }),
});

function ip(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}

/** Start a try-on. The photo is forwarded to the AI provider and never stored. */
export async function POST(req: Request) {
  if (!TRYON_ENABLED) return NextResponse.json({ error: "Virtual try-on is not available." }, { status: 404 });
  if (!rateLimit(`tryon:${ip(req)}`, 15, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "You've reached the try-on limit for now. Please try again in an hour." }, { status: 429 });
  }
  const raw = await req.text();
  if (raw.length > MAX_BYTES * 1.4) return NextResponse.json({ error: "Photo is too large (max 8 MB)." }, { status: 413 });
  const parsed = Body.safeParse(JSON.parse(raw || "{}"));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });

  const product = await db.get("products", parsed.data.productId);
  if (!product || !product.tryOnEnabled || !product.images.length) {
    return NextResponse.json({ error: "Virtual try-on isn't available for this product." }, { status: 400 });
  }

  if (!tryOnConfigured()) {
    // Clearly-labelled demo mode – no AI, nothing generated or stored.
    return NextResponse.json({ mode: "demo" });
  }

  try {
    const garment = product.images[product.tryOnImageIndex] ?? product.images[0];
    const { id } = await startTryOn({ personImage: parsed.data.image, garmentImage: garment, category: product.tryOnCategory, productCategory: product.categorySlug });
    return NextResponse.json({ mode: "ai", token: await signJob(id) });
  } catch (e) {
    const status = e instanceof TryOnError ? e.status : 500;
    console.error("[tryon] start failed:", e instanceof Error ? e.message : "unknown"); // never log image data
    return NextResponse.json({ error: e instanceof TryOnError ? e.message : "The try-on couldn't be started. Please try again." }, { status: status >= 400 && status < 600 ? status : 500 });
  }
}

/** Poll status with the signed job token. */
export async function GET(req: Request) {
  if (!TRYON_ENABLED) return NextResponse.json({ error: "Virtual try-on is not available." }, { status: 404 });
  const token = new URL(req.url).searchParams.get("token");
  if (!token) return NextResponse.json({ error: "Missing token" }, { status: 400 });
  let id: string;
  try {
    id = await verifyJob(token);
  } catch {
    return NextResponse.json({ error: "This try-on session has expired. Please start again." }, { status: 401 });
  }
  if (!rateLimit(`tryon-poll:${ip(req)}`, 120, 60 * 1000)) return NextResponse.json({ status: "processing" });
  const s = await getTryOnStatus(id);
  return NextResponse.json(s, { headers: { "Cache-Control": "no-store" } });
}

import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { SignJWT, jwtVerify } from "jose";
import { authSecret } from "./auth";
import { SITE_URL } from "./site";
import type { TryOnCategory } from "./types";

/**
 * AI Virtual Try-On integration point.
 *
 * Provider: FASHN (https://docs.fashn.ai) – POST /v1/run, poll GET /v1/status/{id}.
 * Set FASHN_API_KEY to enable. FASHN_MODEL = "tryon-max" (default, best quality)
 * or "tryon-v1.6" (category-aware, faster).
 *
 * Privacy: the customer photo arrives as a data URI, is forwarded once over HTTPS
 * to the provider and is NEVER written to disk or the database here. Results are
 * requested as base64 (return_base64) so no public CDN link is created; the
 * provider keeps base64 results available for 60 minutes only.
 *
 * To plug in a different provider (Replicate IDM-VTON, Kling, an in-house model…)
 * implement startTryOn/getTryOnStatus with the same return shapes.
 */

const API = "https://api.fashn.ai/v1";

export const tryOnConfigured = () => !!process.env.FASHN_API_KEY;
const model = () => (process.env.FASHN_MODEL === "tryon-v1.6" ? "tryon-v1.6" : "tryon-max");

function headers() {
  return { Authorization: `Bearer ${process.env.FASHN_API_KEY}`, "Content-Type": "application/json" };
}

/** Garment image must be reachable by the provider: local uploads are inlined as data URIs. */
export async function garmentInput(src: string): Promise<string> {
  if (/^https?:\/\//.test(src)) return src;
  if (src.startsWith("/")) {
    const isLocalSite = /localhost|127\.0\.0\.1/.test(SITE_URL);
    if (!isLocalSite) return SITE_URL + src;
    const file = path.join(process.cwd(), "public", path.normalize(src).replace(/^([/\\])+/, ""));
    if (!file.startsWith(path.join(process.cwd(), "public"))) throw new Error("Invalid garment path");
    const buf = await fs.readFile(file);
    const ext = path.extname(file).slice(1).toLowerCase();
    const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
    return `data:${mime};base64,${buf.toString("base64")}`;
  }
  throw new Error("Unsupported garment image");
}

const GARMENT_PROMPT: Partial<Record<string, string>> = {
  sarees: "drape the saree traditionally with pleats and pallu over the left shoulder",
  "kurta-sets": "wear as a complete kurta set",
  gowns: "full-length gown",
};

export async function startTryOn(opts: { personImage: string; garmentImage: string; category: TryOnCategory; productCategory: string }) {
  const garment = await garmentInput(opts.garmentImage);
  const m = model();
  const inputs =
    m === "tryon-max"
      ? {
          model_image: opts.personImage,
          product_image: garment,
          prompt: GARMENT_PROMPT[opts.productCategory] ?? "",
          generation_mode: "balanced",
          resolution: "1k",
          output_format: "jpeg",
          return_base64: true,
        }
      : {
          model_image: opts.personImage,
          garment_image: garment,
          category: opts.category,
          garment_photo_type: "auto",
          mode: "balanced",
          moderation_level: "permissive",
          output_format: "jpeg",
          return_base64: true,
        };

  const r = await fetch(`${API}/run`, { method: "POST", headers: headers(), body: JSON.stringify({ model_name: m, inputs }) });
  const d = (await r.json().catch(() => ({}))) as { id?: string; error?: unknown; message?: string };
  if (!r.ok || !d.id) {
    const reason = typeof d.error === "string" ? d.error : "ProviderError";
    throw new TryOnError(friendly(reason, d.message), r.status);
  }
  return { id: d.id };
}

export async function getTryOnStatus(id: string): Promise<{ status: "processing" | "completed" | "failed"; image?: string; error?: string }> {
  const r = await fetch(`${API}/status/${encodeURIComponent(id)}`, { headers: headers(), cache: "no-store" });
  const d = (await r.json().catch(() => ({}))) as { status?: string; output?: string[]; error?: { name?: string; message?: string } | string | null };
  if (!r.ok) return { status: "failed", error: "Could not reach the try-on service. Please try again." };
  if (d.status === "completed" && d.output?.[0]) return { status: "completed", image: d.output[0] };
  if (d.status === "failed") {
    const e = typeof d.error === "object" && d.error ? d.error : { name: String(d.error ?? "") };
    return { status: "failed", error: friendly(e.name ?? "", e.message) };
  }
  return { status: "processing" };
}

export class TryOnError extends Error {
  constructor(msg: string, public status = 500) {
    super(msg);
  }
}

function friendly(name: string, message?: string) {
  switch (name) {
    case "PoseError":
      return "We couldn't detect a full body pose. Please upload a clear, front-facing, full-length photo.";
    case "ImageLoadError":
    case "InputValidationError":
      return "This photo couldn't be processed. Please try a JPG/PNG with you clearly visible.";
    case "ContentModerationError":
      return "This photo can't be used for try-on. Please upload a different photo.";
    case "OutOfCredits":
    case "RateLimitExceeded":
    case "ConcurrencyLimitExceeded":
      return "Our try-on studio is busy right now. Please try again in a few minutes.";
    case "UnauthorizedAccess":
      return "Try-on service is not configured correctly (API key). Please contact the store.";
    default:
      return message && message.length < 160 ? message : "The try-on couldn't be completed. Please try again.";
  }
}

/* Job tokens: the provider job id is never exposed raw; status polling needs this signed token. */
export async function signJob(id: string) {
  return new SignJWT({ job: id }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("30m").sign(authSecret());
}
export async function verifyJob(token: string) {
  const { payload } = await jwtVerify(token, authSecret());
  return String(payload.job);
}

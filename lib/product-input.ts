import "server-only";
import { ASK_LINE } from "@/lib/product-input-shared";
import { db, newId } from "./db";
import { sendEmail, sendWhatsApp } from "./notify";
import { SITE_URL } from "./site";
import { normaliseStock, priceProblem, resolvePrices } from "./variants";
import type { Category, Product, ProductColor, TryOnCategory } from "./types";

/**
 * Validates and builds a product from admin input. Shared by the "Add / Edit Product" form
 * and the Excel/CSV bulk importer, so both follow exactly the same rules.
 */
export type ProductInput = {
  name: string;
  sku: string;
  audience: string;
  categorySlug: string;
  description: string;
  details: string[];
  price: number;
  sellingPrice: number | null;
  discountPrice: number | null;
  /** "Ask for the price": no price yet, customers ask on WhatsApp and can't order online. */
  priceOnRequest?: boolean;
  sizes: string[];
  colors: ProductColor[];
  variantStock: Record<string, number>;
  images: string[];
  status: string;
  tryOnImageIndex?: number;
  tryOnEnabled?: boolean;
  tryOnCategory?: string;
  isNew?: boolean;
  isTrending?: boolean;
  isBestSeller?: boolean;
  tags?: string[];
  frequentlyBoughtWith?: string[];
  slug?: string;
};

export const MAX_IMAGES = 12;
export const SKU_RE = /^[A-Z0-9][A-Z0-9_-]{1,39}$/;
const HEX_RE = /^#[0-9a-f]{3,8}$/i;
const GRADIENT_RE = /^linear-gradient\([0-9a-z#,.%\s-]+\)$/i;
const LOCAL_IMG_RE = /^\/uploads\/[a-z0-9-]+\/[\w.-]+\.(jpg|jpeg|png|webp)$/i;

export const slugify = (s: string) => s.toLowerCase().replace(/['’]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const normaliseSku = (s: string) => s.trim().toUpperCase().replace(/\s+/g, "-");

/** Photo hosts the site can display (keep in sync with images.remotePatterns in next.config.ts). */
export const IMAGE_HOSTS = ["res.cloudinary.com", "images.unsplash.com", ".supabase.co"];

export function isAllowedImage(url: string) {
  if (LOCAL_IMG_RE.test(url)) return true;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && !u.username && !u.password && !u.port && IMAGE_HOSTS.some((h) => (h.startsWith(".") ? u.hostname.endsWith(h) : u.hostname === h));
  } catch {
    return false;
  }
}

type Ctx = { all: Product[]; categories: Category[] };

export function validateProductInput(input: ProductInput, existing: Product | null, ctx: Ctx, opts: { requirePhotos?: boolean } = {}): string | null {
  const name = input.name.trim();
  if (name.length < 3) return "Enter the product name (at least 3 letters).";
  if (name.length > 120) return "Product name is too long (max 120 characters).";
  const sku = normaliseSku(input.sku);
  if (!sku) return "Enter a product code (SKU).";
  if (!SKU_RE.test(sku)) return "Product code can only use letters, numbers, - and _ (2–40 characters), e.g. AC-KUR-001.";
  if (ctx.all.some((p) => p.id !== existing?.id && p.sku.toUpperCase() === sku)) return `Product code ${sku} is already used by another product.`;
  if (input.audience !== "ladies" && input.audience !== "kids") return "Choose the category: Ladies Wear or Kids Wear.";
  if (!ctx.categories.some((c) => c.audience === input.audience && c.slug === input.categorySlug)) return "Choose a subcategory (e.g. Kurtis, Sarees).";
  if (input.description.trim().length < 10) return "Add a short description (at least 10 characters).";
  if (input.description.length > 3000) return "Description is too long (max 3000 characters).";
  const pe = input.priceOnRequest ? null : priceProblem(input.price, input.sellingPrice, input.discountPrice);
  if (pe) return pe;
  if (!input.priceOnRequest && input.price > 1_000_000) return "Please check the price – it looks too high.";
  if (!input.sizes.length) return "Select at least one size.";
  if (input.sizes.length > 30 || input.sizes.some((s) => !s.trim() || s.length > 20 || s.includes("|"))) return "Please check the sizes.";
  if (new Set(input.sizes.map((s) => s.toLowerCase())).size !== input.sizes.length) return "A size is listed twice.";
  if (!input.colors.length) return "Select at least one colour.";
  if (input.colors.length > 30) return "Too many colours (max 30).";
  for (const c of input.colors) {
    if (!c.name?.trim() || c.name.length > 30 || c.name.includes("|")) return "Please check the colour names.";
    if (!HEX_RE.test(c.hex) && !GRADIENT_RE.test(c.hex)) return `Colour "${c.name}" has an invalid swatch.`;
  }
  if (new Set(input.colors.map((c) => c.name.toLowerCase())).size !== input.colors.length) return "A colour is listed twice.";
  for (const v of Object.values(input.variantStock)) if (!Number.isFinite(v) || v < 0 || v > 100000) return "Stock must be a number of pieces (0 or more).";
  if (input.images.length > MAX_IMAGES) return `Up to ${MAX_IMAGES} photos per product.`;
  if (input.images.some((u) => typeof u !== "string" || !isAllowedImage(u))) return "One of the photos couldn't be used. Please upload it again.";
  if (opts.requirePhotos && !input.images.length) return "Add at least one product photo.";
  if (input.status !== "active" && input.status !== "inactive") return "Choose Active or Inactive.";
  return null;
}

/** Builds the stored product (call validateProductInput first). */
export function buildProduct(input: ProductInput, existing: Product | null, all: Product[]): Product {
  const now = new Date().toISOString();
  const name = input.name.trim();
  let slug = slugify(input.slug?.trim() || existing?.slug || name) || "product";
  if (all.some((p) => p.slug === slug && p.id !== existing?.id)) {
    const base = slug;
    let n = 2;
    while (all.some((p) => p.slug === `${base}-${n}` && p.id !== existing?.id)) n++;
    slug = `${base}-${n}`;
  }
  const colors = input.colors.map((c) => ({ name: c.name.trim(), hex: c.hex }));
  const sizes = input.sizes.map((s) => s.trim());
  const { variantStock, stock } = normaliseStock(sizes, colors, input.variantStock);
  const ask = !!input.priceOnRequest;
  const prices = ask ? { price: 0, sellingPrice: 0, discountPrice: null, salePrice: null } : resolvePrices(input.price, input.sellingPrice, input.discountPrice);
  const images = input.images;
  const tryOnIdx = Math.min(Math.max(0, Math.floor(input.tryOnImageIndex ?? existing?.tryOnImageIndex ?? 0)), Math.max(0, images.length - 1));
  // "auto" on a new product → pick from the subcategory (sarees/gowns = full outfit, kurtis/tops = top …)
  const chosen = ["tops", "bottoms", "one-pieces"].includes(input.tryOnCategory ?? "") ? input.tryOnCategory : input.tryOnCategory === "auto" && existing ? "auto" : null;
  const tryCat = (chosen ?? (existing && !input.tryOnCategory ? existing.tryOnCategory : defaultTryOn(input.categorySlug))) as TryOnCategory;
  return {
    id: existing?.id ?? newId("p"),
    slug,
    sku: normaliseSku(input.sku),
    status: input.status as Product["status"],
    name,
    audience: input.audience as Product["audience"],
    categorySlug: input.categorySlug,
    description: input.description.trim(),
    // the old "please ask us on WhatsApp" note is not kept: the product page shows its own ask-for-price box
    details: input.details.map((d) => d.trim()).filter((d) => d && !ASK_LINE.test(d)).slice(0, 20),
    ...prices,
    priceOnRequest: ask,
    images,
    tryOnImageIndex: tryOnIdx,
    tryOnCategory: tryCat,
    tryOnEnabled: (input.tryOnEnabled ?? existing?.tryOnEnabled ?? true) && images.length > 0,
    sizes,
    colors,
    variantStock,
    stock,
    tags: input.tags ?? existing?.tags ?? [],
    isNew: input.isNew ?? existing?.isNew ?? true,
    isTrending: input.isTrending ?? existing?.isTrending ?? false,
    isBestSeller: input.isBestSeller ?? existing?.isBestSeller ?? false,
    popularity: existing?.popularity ?? 50,
    rating: existing?.rating ?? 0,
    reviewCount: existing?.reviewCount ?? 0,
    frequentlyBoughtWith: (input.frequentlyBoughtWith ?? existing?.frequentlyBoughtWith ?? []).filter((x) => x !== existing?.id && all.some((p) => p.id === x)),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

function defaultTryOn(categorySlug: string): TryOnCategory {
  if (/saree|gown|dress|dungaree|ethnic/.test(categorySlug)) return "one-pieces";
  if (/palazzo|bottom|skirt|pant/.test(categorySlug)) return "bottoms";
  if (/kurti|top|shirt|tee/.test(categorySlug)) return "tops";
  return "auto";
}

/** Emails / WhatsApps customers who asked to be told when a size came back in stock. */
export async function sendBackInStockAlerts(before: Product | null, after: Product) {
  if (!before || after.status !== "active") return;
  const restocked = (size?: string) => (size ? (before.stock[size] ?? 0) <= 0 && (after.stock[size] ?? 0) > 0 : Object.values(before.stock).every((n) => n <= 0) && Object.values(after.stock).some((n) => n > 0));
  const reqs = await db.find("notifyRequests", (r) => r.productId === after.id && !r.notified && restocked(r.size));
  for (const r of reqs) {
    const msg = `Good news from APARNA COLLECTIONS! "${after.name}"${r.size ? ` in size ${r.size}` : ""} is back in stock: ${SITE_URL}/product/${after.slug}`;
    if (r.email) await sendEmail(r.email, `${after.name} is back in stock`, msg);
    if (r.phone) await sendWhatsApp(r.phone, msg);
    await db.update("notifyRequests", r.id, { notified: true });
  }
}

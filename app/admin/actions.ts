"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, newId } from "@/lib/db";
import { createSession, hashPassword, requireAdmin } from "@/lib/auth";
import { uploadImage } from "@/lib/upload";
import { buildProduct, sendBackInStockAlerts, validateProductInput, type ProductInput } from "@/lib/product-input";
import { ensureVariantStock, normaliseStock, priceProblem, resolvePrices, vkey } from "@/lib/variants";
import { setOrderStatus } from "@/lib/orders";
import { sendEmail, sendWhatsApp } from "@/lib/notify";
import { SITE_URL } from "@/lib/site";
import { GA_ID_RE } from "@/components/layout/GoogleAnalytics";
import type { Banner, Coupon, OrderStatus, ProductColor, StoreSettings } from "@/lib/types";

type Result = { ok?: string; error?: string } | null;

import { slugify } from "@/lib/product-input";
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const num = (fd: FormData, k: string) => {
  const v = str(fd, k);
  return v === "" ? null : Number(v);
};

async function uploadsFrom(fd: FormData, key: string, folder: string) {
  const urls: string[] = [];
  for (const f of fd.getAll(key)) if (f instanceof File && f.size > 0) urls.push(await uploadImage(f, folder));
  return urls;
}

function revalidateStore() {
  revalidatePath("/", "layout");
}

/* ───────────── Products ───────────── */

const json = <T,>(fd: FormData, k: string, fallback: T): T => {
  try {
    const v = JSON.parse(str(fd, k) || "null");
    return v ?? fallback;
  } catch {
    return fallback;
  }
};

/** "Add New Product" / "Edit Product" form → database → live on the website. */
export async function saveProduct(_: Result, fd: FormData): Promise<Result> {
  await requireAdmin();
  const id = str(fd, "id");
  const [existing, all, categories] = await Promise.all([id ? db.get("products", id) : null, db.all("products"), db.all("categories")]);
  if (id && !existing) return { error: "This product no longer exists – it may have been deleted." };

  const sizes = json<unknown[]>(fd, "sizes", []).map(String);
  const colors = json<ProductColor[]>(fd, "colors", []).filter((c) => c && typeof c.name === "string" && typeof c.hex === "string");
  const rawStock = json<Record<string, unknown>>(fd, "variantStock", {});
  const variantStock: Record<string, number> = {};
  for (const [k, v] of Object.entries(rawStock)) variantStock[k] = Math.floor(Number(v));
  const input: ProductInput = {
    name: str(fd, "name"),
    sku: str(fd, "sku"),
    audience: str(fd, "audience"),
    categorySlug: str(fd, "categorySlug"),
    description: str(fd, "description"),
    details: str(fd, "details").split("\n"),
    price: num(fd, "price") ?? 0,
    sellingPrice: num(fd, "sellingPrice"),
    discountPrice: num(fd, "discountPrice"),
    priceOnRequest: fd.get("priceOnRequest") === "on",
    sizes,
    colors,
    variantStock,
    images: json<unknown[]>(fd, "images", []).map(String),
    status: str(fd, "status") || "active",
    tryOnImageIndex: Number(str(fd, "tryOnImageIndex")) || 0,
    tryOnEnabled: fd.get("tryOnEnabled") === "on",
    tryOnCategory: str(fd, "tryOnCategory") || "auto",
    isNew: fd.get("isNew") === "on",
    isTrending: fd.get("isTrending") === "on",
    isBestSeller: fd.get("isBestSeller") === "on",
    tags: fd.getAll("tags").map(String),
    frequentlyBoughtWith: fd.getAll("fbt").map(String),
    slug: str(fd, "slug"),
  };
  const problem = validateProductInput(input, existing, { all, categories }, { requirePhotos: true });
  if (problem) return { error: problem };
  const product = buildProduct(input, existing, all);
  await db.put("products", product);
  await sendBackInStockAlerts(existing, product);
  revalidateStore();
  redirect(`/admin/products?saved=${product.id}${existing ? "" : "&new=1"}`);
}

export async function deleteProduct(id: string) {
  await requireAdmin();
  await db.remove("products", id);
  revalidateStore();
}

/** Show / hide a product on the website without opening the form. */
export async function setProductStatus(id: string, status: "active" | "inactive") {
  await requireAdmin();
  if (status !== "active" && status !== "inactive") return;
  await db.update("products", id, { status, updatedAt: new Date().toISOString() });
  revalidateStore();
}

/** Inventory page: set the pieces for one colour + size. */
export async function quickStock(id: string, color: string, size: string, qty: number) {
  await requireAdmin();
  const p = await db.get("products", id);
  if (!p || !Number.isFinite(qty) || !p.sizes.includes(size)) return;
  const before = structuredClone(p);
  ensureVariantStock(p);
  const c = p.colors.length ? color : "";
  if (p.colors.length && !p.colors.some((x) => x.name === c)) return;
  p.variantStock![vkey(c, size)] = Math.max(0, Math.min(100000, Math.floor(qty)));
  Object.assign(p, normaliseStock(p.sizes, p.colors, p.variantStock!));
  p.updatedAt = new Date().toISOString();
  await db.put("products", p);
  await sendBackInStockAlerts(before, p);
  revalidateStore();
}

/** Inventory page: change prices without opening the form. */
export async function quickPrice(id: string, price: number, sellingPrice: number | null, discountPrice: number | null) {
  await requireAdmin();
  const problem = priceProblem(price, sellingPrice, discountPrice);
  if (problem) return { error: problem };
  await db.update("products", id, { ...resolvePrices(price, sellingPrice, discountPrice), priceOnRequest: false, updatedAt: new Date().toISOString() });
  revalidateStore();
  return { ok: "Saved" };
}

/* ───────────── Categories ───────────── */

export async function saveCategory(_: Result, fd: FormData): Promise<Result> {
  await requireAdmin();
  const name = str(fd, "name");
  const audience = str(fd, "audience");
  if (name.length < 2 || !["ladies", "kids"].includes(audience)) return { error: "Enter a name and choose Ladies or Kids." };
  const id = str(fd, "id");
  const existing = id ? await db.get("categories", id) : null;
  const slug = existing?.slug ?? slugify(name);
  const dup = await db.findOne("categories", (c) => c.slug === slug && c.audience === audience && c.id !== id);
  if (dup) return { error: "A category with this name already exists." };
  let image = existing?.image;
  try {
    const up = await uploadsFrom(fd, "image", "categories");
    if (up[0]) image = up[0];
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Upload failed" };
  }
  const all = await db.all("categories");
  await db.put("categories", { id: existing?.id ?? newId("c"), slug, name, audience: audience as "ladies" | "kids", image, sort: Number(str(fd, "sort")) || existing?.sort || all.length });
  revalidateStore();
  return { ok: "Category saved" };
}

/** "+ New subcategory" inside the product form: adds it and hands it back so the form can select it. */
export async function quickAddCategory(name: string, audience: string): Promise<{ error?: string; category?: { id: string; slug: string; name: string; audience: "ladies" | "kids" } }> {
  await requireAdmin();
  const clean = String(name ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
  if (clean.length < 2) return { error: "Enter the subcategory name (at least 2 letters)." };
  if (audience !== "ladies" && audience !== "kids") return { error: "Choose Ladies Wear or Kids Wear first." };
  const slug = slugify(clean);
  if (!slug) return { error: "Please use letters or numbers in the name." };
  const all = await db.all("categories");
  const same = all.find((c) => c.audience === audience && (c.slug === slug || c.name.toLowerCase() === clean.toLowerCase()));
  if (same) return { category: { id: same.id, slug: same.slug, name: same.name, audience: same.audience } };
  const category = { id: newId("c"), slug, name: clean, audience: audience as "ladies" | "kids", sort: Math.max(0, ...all.filter((c) => c.audience === audience).map((c) => c.sort || 0)) + 1 };
  await db.put("categories", category);
  revalidateStore();
  return { category };
}

export async function deleteCategory(id: string) {
  await requireAdmin();
  const c = await db.get("categories", id);
  if (!c) return { error: "Not found" };
  const used = await db.find("products", (p) => p.categorySlug === c.slug && p.audience === c.audience);
  if (used.length) return { error: `Move or delete the ${used.length} product(s) in this category first.` };
  await db.remove("categories", id);
  revalidateStore();
  return { ok: "Deleted" };
}

/* ───────────── Orders ───────────── */

export async function updateOrder(_: Result, fd: FormData): Promise<Result> {
  await requireAdmin();
  const id = str(fd, "id");
  const status = str(fd, "status") as OrderStatus;
  const valid: OrderStatus[] = ["placed", "confirmed", "packed", "shipped", "out_for_delivery", "delivered", "cancelled"];
  if (!valid.includes(status)) return { error: "Invalid status" };
  const tracking = str(fd, "trackingUrl");
  if (tracking && !/^https?:\/\//.test(tracking)) return { error: "Tracking link must start with http(s)://" };
  const o = await setOrderStatus(id, status, str(fd, "note") || undefined, tracking || undefined);
  if (!o) return { error: "Order not found" };
  const pay = str(fd, "paymentStatus");
  if (["pending", "paid", "failed", "refunded"].includes(pay) && pay !== o.paymentStatus) await db.update("orders", id, { paymentStatus: pay as "paid" });
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id}`);
  return { ok: "Order updated – customer notified" };
}

/* ───────────── Banners ───────────── */

export async function saveBanner(_: Result, fd: FormData): Promise<Result> {
  await requireAdmin();
  const id = str(fd, "id");
  const existing = id ? await db.get("banners", id) : null;
  let image = existing?.image ?? str(fd, "imageUrl");
  try {
    const up = await uploadsFrom(fd, "image", "banners");
    if (up[0]) image = up[0];
    else if (str(fd, "imageUrl")) image = str(fd, "imageUrl");
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Upload failed" };
  }
  if (!image) return { error: "Upload a banner image (or paste an image URL)." };
  const title = str(fd, "title");
  if (!title) return { error: "Add a title" };
  const href = str(fd, "ctaHref") || "/";
  if (!href.startsWith("/") && !/^https:\/\//.test(href)) return { error: "Link must be a site path like /offers or an https:// URL" };
  const endsAt = str(fd, "endsAt");
  const b: Banner = {
    id: existing?.id ?? newId("b"),
    title,
    subtitle: str(fd, "subtitle"),
    image,
    ctaLabel: str(fd, "ctaLabel") || "Shop now",
    ctaHref: href,
    placement: (["hero", "seasonal", "offer"].includes(str(fd, "placement")) ? str(fd, "placement") : "hero") as Banner["placement"],
    endsAt: endsAt ? new Date(`${endsAt}:00+05:30`).toISOString() : null, // admin enters IST
    badge: str(fd, "badge") || null,
    active: fd.get("active") === "on",
    sort: Number(str(fd, "sort")) || 0,
  };
  await db.put("banners", b);
  revalidateStore();
  return { ok: "Banner saved" };
}

export async function deleteBanner(id: string) {
  await requireAdmin();
  await db.remove("banners", id);
  revalidateStore();
}

/* ───────────── Coupons ───────────── */

export async function saveCoupon(_: Result, fd: FormData): Promise<Result> {
  await requireAdmin();
  const id = str(fd, "id");
  const code = str(fd, "code").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length < 3) return { error: "Coupon code must be at least 3 letters/numbers." };
  const dup = await db.findOne("coupons", (c) => c.code === code && c.id !== id);
  if (dup) return { error: "That code already exists." };
  const type = str(fd, "type") as Coupon["type"];
  if (!["percent", "flat", "freeship"].includes(type)) return { error: "Choose a discount type" };
  const value = Number(str(fd, "value") || 0);
  if (type === "percent" && (value <= 0 || value > 90)) return { error: "Percentage must be between 1 and 90" };
  if (type === "flat" && value <= 0) return { error: "Enter the discount amount" };
  const existing = id ? await db.get("coupons", id) : null;
  const exp = str(fd, "expiresAt");
  await db.put("coupons", {
    id: existing?.id ?? newId("cp"),
    code,
    description: str(fd, "description") || (type === "percent" ? `${value}% off` : type === "flat" ? `₹${value} off` : "Free shipping"),
    type,
    value,
    minOrder: Number(str(fd, "minOrder") || 0),
    maxDiscount: num(fd, "maxDiscount"),
    firstOrderOnly: fd.get("firstOrderOnly") === "on",
    usageLimit: num(fd, "usageLimit"),
    usedCount: existing?.usedCount ?? 0,
    expiresAt: exp ? new Date(`${exp}T23:59:59+05:30`).toISOString() : null,
    active: fd.get("active") === "on",
  });
  revalidatePath("/admin/coupons");
  revalidatePath("/offers");
  return { ok: "Coupon saved" };
}

export async function deleteCoupon(id: string) {
  await requireAdmin();
  await db.remove("coupons", id);
  revalidatePath("/admin/coupons");
}

/* ───────────── Reviews ───────────── */

async function recomputeRating(productId: string) {
  const rs = await db.find("reviews", (r) => r.productId === productId && r.approved);
  const avg = rs.length ? Math.round((rs.reduce((a, r) => a + r.rating, 0) / rs.length) * 10) / 10 : 0;
  await db.update("products", productId, { rating: avg, reviewCount: rs.length });
}

export async function moderateReview(id: string, approve: boolean) {
  await requireAdmin();
  const r = await db.update("reviews", id, { approved: approve });
  if (r) await recomputeRating(r.productId);
  revalidatePath("/admin/reviews");
  revalidateStore();
}

export async function deleteReview(id: string) {
  await requireAdmin();
  const r = await db.get("reviews", id);
  await db.remove("reviews", id);
  if (r) await recomputeRating(r.productId);
  revalidatePath("/admin/reviews");
  revalidateStore();
}

/* ───────────── Customers ───────────── */

export async function adjustPoints(userId: string, delta: number) {
  await requireAdmin();
  const u = await db.get("users", userId);
  if (!u || !Number.isFinite(delta)) return;
  await db.update("users", userId, { loyaltyPoints: Math.max(0, u.loyaltyPoints + Math.round(delta)) });
  revalidatePath("/admin/customers");
}

export async function markMessageHandled(id: string) {
  await requireAdmin();
  await db.update("messages", id, { handled: true });
  revalidatePath("/admin/customers");
}

/* ───────────── Marketing ───────────── */

export async function sendCartReminder(userId: string) {
  await requireAdmin();
  const [u, cart] = await Promise.all([db.get("users", userId), db.get("carts", userId)]);
  if (!u || !cart) return { error: "Cart not found" };
  const msg = `Hi ${u.name.split(" ")[0]}, you left some beautiful styles in your bag at APARNA COLLECTIONS 💜 Complete your order here: ${SITE_URL}/cart`;
  if (u.consent.email) await sendEmail(u.email, "You left something in your bag", msg);
  if (u.consent.whatsapp && u.phone) await sendWhatsApp(u.phone, msg);
  if (!u.consent.email && !(u.consent.whatsapp && u.phone)) return { error: "Customer hasn't opted in to reminders – use the manual WhatsApp link instead." };
  await db.update("carts", userId, { remindedAt: new Date().toISOString() });
  revalidatePath("/admin/marketing");
  return { ok: "Reminder sent" };
}

export async function broadcast(_: Result, fd: FormData): Promise<Result> {
  await requireAdmin();
  const subject = str(fd, "subject");
  const body = str(fd, "body");
  if (subject.length < 3 || body.length < 10) return { error: "Add a subject and a message." };
  const subs = await db.all("subscribers");
  const users = await db.find("users", (u) => u.consent.email);
  const emails = Array.from(new Set([...subs.map((s) => s.email), ...users.map((u) => u.email)]));
  for (const e of emails) await sendEmail(e, subject, `${body}\n\nShop now: ${SITE_URL}\n\nYou're receiving this because you subscribed at APARNA COLLECTIONS.`);
  let wa = 0;
  if (fd.get("whatsapp") === "on") {
    const opted = await db.find("users", (u) => u.consent.whatsapp && !!u.phone);
    for (const u of opted) await sendWhatsApp(u.phone!, `${subject}\n${body}\n${SITE_URL}`);
    wa = opted.length;
  }
  revalidatePath("/admin/marketing");
  return { ok: `Queued for ${emails.length} email subscriber(s)${wa ? ` and ${wa} WhatsApp contact(s)` : ""}. See the message log below.` };
}

/* ───────────── Settings ───────────── */

export async function saveSettings(_: Result, fd: FormData): Promise<Result> {
  await requireAdmin();
  const cur = (await db.get("settings", "store"))!;
  const whatsapp = str(fd, "whatsapp").replace(/\D/g, "");
  if (whatsapp && (whatsapp.length < 10 || whatsapp.length > 15)) return { error: "WhatsApp number should include the country code, e.g. 919876543210" };
  const email = str(fd, "email");
  if (email && !z.string().email().safeParse(email).success) return { error: "Invalid email" };
  for (const k of ["instagram", "facebook"]) {
    const v = str(fd, k);
    if (v && !/^https:\/\//.test(v)) return { error: `${k} link must start with https://` };
  }
  const gaId = str(fd, "googleAnalyticsId").toUpperCase();
  if (gaId && !GA_ID_RE.test(gaId)) return { error: "Google Analytics ID should look like G-AB12CD34EF (from Admin → Data streams in Google Analytics)." };
  // accept the bare code or the whole <meta name="google-site-verification" content="…"> tag
  const gsvRaw = str(fd, "googleSiteVerification");
  const gsv = gsvRaw.match(/content=["']([^"']+)["']/)?.[1] ?? gsvRaw;
  if (gsv && !/^[A-Za-z0-9_-]{10,100}$/.test(gsv)) return { error: "Paste the Search Console code (or the whole meta tag) from Search Console → HTML tag." };
  const days = fd.getAll("hoursDay").map(String);
  const times = fd.getAll("hoursTime").map(String);
  let gallery = cur.instagramGallery;
  try {
    const up = await uploadsFrom(fd, "gallery", "instagram");
    const keep = fd.getAll("keepGallery").map(String);
    gallery = [...cur.instagramGallery.filter((g) => keep.includes(g)), ...up];
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Upload failed" };
  }
  const next: StoreSettings = {
    ...cur,
    storeName: str(fd, "storeName") || cur.storeName,
    tagline: str(fd, "tagline"),
    address: str(fd, "address") || cur.address,
    phone: str(fd, "phone"),
    whatsapp,
    email,
    instagram: str(fd, "instagram") || cur.instagram,
    facebook: str(fd, "facebook"),
    hours: days.map((d, i) => ({ day: d.trim(), time: (times[i] ?? "").trim() })).filter((h) => h.day),
    freeShippingThreshold: Math.max(0, Number(str(fd, "freeShippingThreshold")) || 0),
    shippingFee: Math.max(0, Number(str(fd, "shippingFee")) || 0),
    announcement: str(fd, "announcement"),
    instagramGallery: gallery,
    googleAnalyticsId: gaId,
    googleSiteVerification: gsv,
  };
  await db.put("settings", next);
  revalidateStore();
  return { ok: "Settings saved" };
}

export async function changePassword(_: Result, fd: FormData): Promise<Result> {
  const admin = await requireAdmin();
  const pw = str(fd, "password");
  if (pw.length < 10 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return { error: "Use at least 10 characters with letters and numbers." };
  if (pw !== str(fd, "confirm")) return { error: "Passwords don't match." };
  const cur = await db.get("users", admin.id);
  const next = await db.update("users", admin.id, { passwordHash: await hashPassword(pw), sessionVersion: (cur?.sessionVersion ?? 0) + 1 });
  if (next) await createSession(next); // keep this device signed in; other devices are signed out
  return { ok: "Password updated – other devices have been signed out" };
}

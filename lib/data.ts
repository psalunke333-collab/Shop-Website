import "server-only";
import { db } from "./db";
import type { Audience, Banner, Category, Product, Review, StoreSettings } from "./types";
import { totalStock } from "./format";
import { onRequest } from "./variants";
import { isActive } from "./variants";

export async function getSettings(): Promise<StoreSettings> {
  return (await db.get("settings", "store"))!;
}

export async function getCategories(audience?: Audience): Promise<Category[]> {
  const all = await db.all("categories");
  return all.filter((c) => !audience || c.audience === audience).sort((a, b) => a.sort - b.sort);
}

/** Categories that have at least one product on sale – used for the shop menu, category buttons and homepage. Empty categories stay in Admin and appear here once they get a product. */
export async function getShopCategories(audience?: Audience): Promise<Category[]> {
  const [cats, products] = await Promise.all([getCategories(audience), getProducts()]);
  const used = new Set(products.map((p) => p.audience + "/" + p.categorySlug));
  return cats.filter((c) => used.has(c.audience + "/" + c.slug));
}

export async function getBanners(placement: Banner["placement"]) {
  const all = await db.all("banners");
  return all.filter((b) => b.active && b.placement === placement).sort((a, b) => a.sort - b.sort);
}

/** Products customers can see: everything marked Active in the admin portal. */
export async function getProducts() {
  return (await db.all("products")).filter(isActive);
}

/** Inactive products are only returned when an admin is previewing them. */
export async function getProductBySlug(slug: string, opts: { includeInactive?: boolean } = {}) {
  return db.findOne("products", (p) => p.slug === slug && (opts.includeInactive || isActive(p)));
}

export async function getProductsByIds(ids: string[]) {
  const all = await getProducts();
  return ids.map((id) => all.find((p) => p.id === id)).filter(Boolean) as Product[];
}

export async function getApprovedReviews(productId: string): Promise<Review[]> {
  const r = await db.find("reviews", (x) => x.productId === productId && x.approved);
  return r.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export type Filters = {
  audience?: Audience;
  category?: string[];
  tag?: string;
  q?: string;
  min?: number;
  max?: number;
  size?: string[];
  color?: string[];
  inStock?: boolean;
  onSale?: boolean;
  isNew?: boolean;
  sort?: "popular" | "new" | "price-asc" | "price-desc" | "rating" | "discount";
};

export const effectivePrice = (p: Product) => p.salePrice ?? p.price;

export function matchesQuery(p: Product, q: string) {
  const hay = `${p.name} ${p.sku} ${p.categorySlug.replace(/-/g, " ")} ${p.tags.join(" ")} ${p.colors.map((c) => c.name).join(" ")} ${p.audience}`.toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w) || hay.includes(w.replace(/s$/, "")));
}

export function applyFilters(products: Product[], f: Filters) {
  let r = products.filter((p) => {
    if (f.audience && p.audience !== f.audience) return false;
    if (f.category?.length && !f.category.includes(p.categorySlug)) return false;
    if (f.tag && !p.tags.includes(f.tag)) return false;
    if (f.q && !matchesQuery(p, f.q)) return false;
    const price = effectivePrice(p);
    if ((f.min != null || f.max != null) && onRequest(p)) return false; // no price to compare yet
    if (f.min != null && price < f.min) return false;
    if (f.max != null && price > f.max) return false;
    if (f.size?.length && !f.size.some((s) => (onRequest(p) ? p.sizes.includes(s) : (p.stock[s] ?? 0) > 0))) return false;
    if (f.color?.length && !p.colors.some((c) => f.color!.includes(c.name))) return false;
    if (f.inStock && !onRequest(p) && totalStock(p.stock) <= 0) return false;
    if (f.onSale && !(p.salePrice && p.salePrice < p.price)) return false;
    if (f.isNew && !p.isNew) return false;
    return true;
  });
  const s = f.sort ?? "popular";
  r = [...r].sort((a, b) => {
    switch (s) {
      case "new": return b.createdAt.localeCompare(a.createdAt);
      case "price-asc": return effectivePrice(a) - effectivePrice(b);
      case "price-desc": return effectivePrice(b) - effectivePrice(a);
      case "rating": return b.rating - a.rating;
      case "discount": return (b.price - effectivePrice(b)) / b.price - (a.price - effectivePrice(a)) / a.price;
      default: return b.popularity - a.popularity;
    }
  });
  return r;
}

export function parseFilters(sp: Record<string, string | string[] | undefined>): Filters {
  const list = (k: string) => {
    const v = sp[k];
    if (!v) return undefined;
    return (Array.isArray(v) ? v : v.split(",")).filter(Boolean);
  };
  const num = (k: string) => {
    const v = sp[k];
    const n = Number(Array.isArray(v) ? v[0] : v);
    return v != null && v !== "" && Number.isFinite(n) ? n : undefined;
  };
  const one = (k: string) => (Array.isArray(sp[k]) ? (sp[k] as string[])[0] : (sp[k] as string | undefined));
  return {
    category: list("category"),
    size: list("size"),
    color: list("color"),
    min: num("min"),
    max: num("max"),
    inStock: one("stock") === "1",
    onSale: one("sale") === "1",
    q: one("q"),
    sort: one("sort") as Filters["sort"],
  };
}

/** Simple content-based recommendations: same category / audience / shared tags. */
export function similarProducts(all: Product[], p: Product, n = 8) {
  return all
    .filter((x) => x.id !== p.id && x.audience === p.audience)
    .map((x) => ({
      x,
      score:
        (x.categorySlug === p.categorySlug ? 5 : 0) +
        x.tags.filter((t) => p.tags.includes(t)).length * 2 +
        x.colors.filter((c) => p.colors.some((pc) => pc.name === c.name)).length +
        x.popularity / 100,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map((s) => s.x);
}

/** Festival-aware suggestions based on the current month (Indian festive calendar). */
export function currentFestiveTag(date = new Date()): { tag: string; label: string } {
  const m = date.getMonth(); // 0 = Jan
  if (m === 8 || (m === 9 && date.getDate() < 15)) return { tag: "navratri", label: "Navratri" };
  if (m === 9 || m === 10) return { tag: "diwali", label: "Diwali" };
  if (m === 11 || m === 0 || m === 1) return { tag: "wedding", label: "Wedding Season" };
  if (m >= 2 && m <= 4) return { tag: "summer", label: "Summer" };
  return { tag: "monsoon", label: "Monsoon" };
}

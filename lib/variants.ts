/**
 * Size × colour stock and pricing helpers, shared by the storefront, the admin portal,
 * the order API and the bulk importer. Safe to import from client components.
 *
 * Stock lives in `product.variantStock`, keyed by `${colour}|${size}`.
 * `product.stock` (per size) is always derived from it, for filters and summaries.
 */
import type { Product, ProductColor } from "./types";

export const vkey = (color: string, size: string) => `${color}|${size}`;

type StockShape = Pick<Product, "sizes" | "colors" | "stock"> & { variantStock?: Record<string, number> };

/** Pieces available for one colour + size. Products with no colours use colour "". */
export function variantQty(p: StockShape, color: string, size: string): number {
  if (p.variantStock) {
    const c = p.colors.length ? color : "";
    return Math.max(0, p.variantStock[vkey(c, size)] ?? 0);
  }
  return Math.max(0, p.stock[size] ?? 0); // legacy record (before variant stock)
}

/** Pieces of a size across all colours. */
export function sizeQty(p: StockShape, size: string) {
  return Math.max(0, p.stock[size] ?? 0);
}

/** Pieces of a colour across all sizes. */
export function colorQty(p: StockShape, color: string) {
  return p.sizes.reduce((s, size) => s + variantQty(p, color, size), 0);
}

/** Keeps only the selected colours/sizes and recomputes the per-size totals. */
export function normaliseStock(sizes: string[], colors: ProductColor[], variantStock: Record<string, number>) {
  const names = colors.length ? colors.map((c) => c.name) : [""];
  const vs: Record<string, number> = {};
  const stock: Record<string, number> = {};
  for (const size of sizes) {
    stock[size] = 0;
    for (const c of names) {
      const n = Math.max(0, Math.floor(Number(variantStock[vkey(c, size)]) || 0));
      vs[vkey(c, size)] = n;
      stock[size] += n;
    }
  }
  return { variantStock: vs, stock };
}

/** Changes one variant's stock in place (used for orders, cancellations and quick edits). */
export function adjustVariant(p: Product, color: string, size: string, delta: number) {
  ensureVariantStock(p);
  const c = p.colors.length ? color : "";
  const k = vkey(c, size);
  p.variantStock![k] = Math.max(0, (p.variantStock![k] ?? 0) + delta);
  const n = normaliseStock(p.sizes, p.colors, p.variantStock!);
  p.variantStock = n.variantStock;
  p.stock = n.stock;
}

/** Upgrades an old product record (stock per size only) by sharing each size's stock across its colours. */
export function ensureVariantStock(p: Product) {
  if (p.variantStock) return;
  const names = p.colors.length ? p.colors.map((c) => c.name) : [""];
  const vs: Record<string, number> = {};
  for (const size of p.sizes) {
    const total = Math.max(0, p.stock[size] ?? 0);
    const each = Math.floor(total / names.length);
    names.forEach((c, i) => (vs[vkey(c, size)] = each + (i === 0 ? total - each * names.length : 0)));
  }
  const n = normaliseStock(p.sizes, p.colors, vs);
  p.variantStock = n.variantStock;
  p.stock = n.stock;
}

/**
 * Original price (MRP), selling price and an optional discount price.
 * Customers pay the discount price when set, otherwise the selling price.
 * Returns the price shown struck-through (MRP) and what the customer pays.
 */
export function resolvePrices(originalPrice: number, sellingPrice: number | null | undefined, discountPrice: number | null | undefined) {
  const selling = sellingPrice && sellingPrice > 0 ? sellingPrice : originalPrice;
  const pays = discountPrice && discountPrice > 0 ? discountPrice : selling;
  return { price: originalPrice, sellingPrice: selling, discountPrice: discountPrice && discountPrice > 0 ? discountPrice : null, salePrice: pays < originalPrice ? pays : null };
}

export function priceProblem(originalPrice: number, sellingPrice: number | null | undefined, discountPrice: number | null | undefined): string | null {
  if (!(originalPrice > 0)) return "Enter the original price (MRP).";
  if (sellingPrice != null && !(sellingPrice > 0)) return "Selling price must be more than ₹0.";
  if (sellingPrice != null && sellingPrice > originalPrice) return "Selling price can't be more than the original price (MRP).";
  const selling = sellingPrice ?? originalPrice;
  if (discountPrice != null && !(discountPrice > 0)) return "Discount price must be more than ₹0.";
  if (discountPrice != null && discountPrice >= selling) return "Discount price must be lower than the selling price.";
  return null;
}

export const isActive = (p: Pick<Product, "status">) => p.status !== "inactive";

/** "Price on request" products: no public price or stock yet – customers ask on WhatsApp. */
export const onRequest = (p: { priceOnRequest?: boolean; price: number }) => !!p.priceOnRequest || !(p.price > 0);

/** A product counts as "low stock" when it has this many pieces or fewer in total (but not zero). */
export const LOW_STOCK_LIMIT = 5;

export function stockLevel(p: Pick<Product, "stock"> & { priceOnRequest?: boolean }): "out" | "low" | "ok" {
  if (p.priceOnRequest) return "ok"; // stock not tracked yet – not counted as out of stock
  const n = Object.values(p.stock).reduce((a, b) => a + Math.max(0, b), 0);
  return n <= 0 ? "out" : n <= LOW_STOCK_LIMIT ? "low" : "ok";
}

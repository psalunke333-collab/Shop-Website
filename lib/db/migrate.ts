import type { Product, ProductColor, StoreSettings } from "@/lib/types";
import { ensureVariantStock, resolvePrices } from "@/lib/variants";
import type { Backend } from "./index";

/** Plain colour names offered in the admin portal (in addition to the shade names already in use). */
export const BASIC_COLORS: ProductColor[] = [
  { name: "Pink", hex: "#E75480" }, { name: "Black", hex: "#1C1C1C" }, { name: "Blue", hex: "#1F5FBF" },
  { name: "Red", hex: "#D0202E" }, { name: "Green", hex: "#23934B" }, { name: "Yellow", hex: "#F2C230" },
  { name: "Orange", hex: "#F07F1E" }, { name: "Purple", hex: "#6B2FA0" }, { name: "White", hex: "#FFFFFF" },
  { name: "Maroon", hex: "#6D1A36" }, { name: "Brown", hex: "#7B4A2A" }, { name: "Grey", hex: "#9A9A9A" },
  { name: "Gold", hex: "#C9A227" }, { name: "Silver", hex: "#BFC3C7" }, { name: "Multicolour", hex: "linear-gradient(135deg,#E0A526,#B3122E,#1E8C5A,#5B2A86)" },
];

/** Baby sizes in months, for Kids → Newborn. */
export const NEWBORN_SIZES = ["0-3M", "3-6M", "6-12M", "12-18M"];

type Legacy = Omit<Product, "sku" | "status" | "sellingPrice"> & Partial<Pick<Product, "sku" | "status" | "sellingPrice">>;

/** Fills in the fields added with the admin portal (SKU, status, prices, size × colour stock). */
export function upgradeProduct(raw: Legacy): Product {
  const p = raw as Product;
  if (!p.sku) p.sku = `AC-${p.id.toUpperCase()}`;
  if (p.status !== "inactive") p.status = "active";
  if (p.sellingPrice == null) {
    // before: price = MRP, salePrice = what the customer pays
    Object.assign(p, resolvePrices(p.price, p.salePrice ?? p.price, null));
  }
  ensureVariantStock(p);
  return p;
}

const needsUpgrade = (p: Partial<Product>) => !p.sku || !p.status || p.sellingPrice == null || !p.variantStock;

export async function migrate(backend: Backend) {
  for (const p of await backend.all("products")) {
    if (needsUpgrade(p)) await backend.put("products", upgradeProduct(p));
  }
  const s = (await backend.get("settings", "store")) as StoreSettings | null;
  if (s) {
    const have = new Set(s.colorOptions.map((c) => c.name.toLowerCase()));
    const add = BASIC_COLORS.filter((c) => !have.has(c.name.toLowerCase()));
    const sizesMissing = ["Free Size", ...NEWBORN_SIZES].filter((x) => !s.sizeOptions.includes(x));
    if (add.length || sizesMissing.length) await backend.put("settings", { ...s, colorOptions: [...add, ...s.colorOptions], sizeOptions: [...s.sizeOptions, ...sizesMissing] });
  }
}

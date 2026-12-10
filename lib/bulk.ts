import "server-only";
import * as XLSX from "xlsx";
import { db } from "./db";
import { BASIC_COLORS } from "./db/migrate";
import { buildProduct, isAllowedImage, MAX_IMAGES, normaliseSku, validateProductInput, type ProductInput } from "./product-input";
import { vkey } from "./variants";
import type { Category, Product, ProductColor, StoreSettings } from "./types";

/**
 * Excel / CSV bulk product upload.
 * One row per colour + size. Rows with the same Product Code belong to one product;
 * product details (name, category, prices…) only need to be filled on its first row.
 */

export const COLUMNS = [
  { key: "sku", header: "Product Code", required: true, help: "Unique code for the product, e.g. AC-KUR-001. Repeat it on every row of the same product. Photos are matched by this code." },
  { key: "name", header: "Product Name", required: true, help: "e.g. Cotton Printed Kurti" },
  { key: "category", header: "Category", required: true, help: "Ladies Wear or Kids Wear" },
  { key: "subcategory", header: "Subcategory", required: true, help: "e.g. Kurtis, Sarees, Short Tops, Co-ord Sets, Gowns (see the Lists sheet)" },
  { key: "description", header: "Description", required: false, help: "Optional. A few lines about fabric, fit and occasion." },
  { key: "mrp", header: "Original Price", required: true, help: "MRP in rupees, numbers only, e.g. 1999" },
  { key: "selling", header: "Selling Price", required: true, help: "Normal price in rupees (same as or lower than Original Price)" },
  { key: "discount", header: "Discount Price", required: false, help: "Optional offer price, lower than the Selling Price" },
  { key: "color", header: "Color", required: true, help: "e.g. Pink, Black, Blue (one colour per row)" },
  { key: "size", header: "Size", required: true, help: "e.g. S, M, L, XL, XXL, Free Size (one size per row)" },
  { key: "stock", header: "Stock", required: true, help: "Pieces available in this colour and size, e.g. 5" },
  { key: "status", header: "Status", required: false, help: "Active (show on website) or Inactive (hide). Empty = Active." },
  { key: "fabric", header: "Fabric & Care", required: false, help: "Optional. Separate points with ; e.g. Cotton; Hand wash" },
  { key: "images", header: "Image Links", required: false, help: "Optional. Photo links from your photo storage (Supabase or Cloudinary) separated by spaces. Easier: upload photos named by Product Code instead." },
] as const;

type ColKey = (typeof COLUMNS)[number]["key"];
type Row = { row: number } & Partial<Record<ColKey, string>>;

const ALIASES: Record<string, ColKey> = {
  sku: "sku", productcode: "sku", code: "sku", productcodesku: "sku", itemcode: "sku",
  name: "name", productname: "name", title: "name",
  category: "category", audience: "category", for: "category",
  subcategory: "subcategory", subcat: "subcategory", type: "subcategory",
  description: "description", details: "description",
  originalprice: "mrp", mrp: "mrp", originalpricemrp: "mrp", price: "mrp",
  sellingprice: "selling", saleprice: "selling",
  discountprice: "discount", offerprice: "discount", discount: "discount",
  color: "color", colour: "color",
  size: "size",
  stock: "stock", qty: "stock", quantity: "stock", stockquantity: "stock", pieces: "stock",
  status: "status", active: "status",
  fabriccare: "fabric", fabricandcare: "fabric", fabric: "fabric", care: "fabric",
  imagelinks: "images", images: "images", imageurls: "images", photos: "images", imagelink: "images",
};
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 5000;

/** Reads the first sheet (or the one named "Products") of an .xlsx / .xls / .csv file. */
export function readRows(buf: Buffer): { rows: Row[]; error?: string } {
  let wb: XLSX.WorkBook;
  try {
    wb = XLSX.read(buf, { type: "buffer", cellFormula: false, cellHTML: false, cellText: true, dense: true });
  } catch {
    return { rows: [], error: "This file couldn't be read. Please upload the Excel template (.xlsx) or a .csv file." };
  }
  const name = wb.SheetNames.find((n) => norm(n) === "products") ?? wb.SheetNames[0];
  const sheet = name ? wb.Sheets[name] : undefined;
  if (!sheet) return { rows: [], error: "The file has no sheets." };
  const grid = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false, defval: "", blankrows: false });
  // header = first row that mentions a product code / name column
  const hIdx = grid.findIndex((r) => r.some((c) => ["productcode", "sku", "productname"].includes(norm(String(c)))));
  if (hIdx < 0) return { rows: [], error: 'Couldn\'t find the header row. The first row should have the column names, e.g. "Product Code", "Product Name"… – download the template to see.' };
  const map = grid[hIdx].map((c) => ALIASES[norm(String(c))] ?? null);
  for (const col of COLUMNS.filter((c) => c.required)) {
    if (!map.includes(col.key)) return { rows: [], error: `The column "${col.header}" is missing. Please use the template.` };
  }
  const rows: Row[] = [];
  for (let i = hIdx + 1; i < grid.length; i++) {
    const r: Row = { row: i + 1 };
    let any = false;
    grid[i].forEach((cell, j) => {
      const k = map[j];
      const v = String(cell ?? "").trim();
      if (k && v) {
        r[k] = v.slice(0, 3000);
        any = true;
      }
    });
    if (any) rows.push(r);
    if (rows.length > MAX_ROWS) return { rows: [], error: `Too many rows – up to ${MAX_ROWS} per file. Please split the file.` };
  }
  if (!rows.length) return { rows: [], error: "The file has no product rows under the header." };
  return { rows };
}

const money = (s?: string) => {
  if (!s) return null;
  const n = Number(s.replace(/[₹,\s]|rs\.?|inr/gi, ""));
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
};

function audienceOf(s?: string): "ladies" | "kids" | null {
  const v = norm(s ?? "");
  if (["ladieswear", "ladies", "lady", "women", "womens", "womenswear", "woman"].includes(v)) return "ladies";
  if (["kidswear", "kids", "kid", "children", "childrenswear", "child"].includes(v)) return "kids";
  return null;
}

function findCategory(cats: Category[], audience: "ladies" | "kids", s: string) {
  const want = norm(s).replace(/s$/, "");
  return cats.find((c) => c.audience === audience && (norm(c.name).replace(/s$/, "") === want || norm(c.slug).replace(/s$/, "") === want));
}

function sizeOf(s: string) {
  const t = s.trim();
  if (/^free\s*-?\s*size$|^free$|^fs$/i.test(t)) return "Free Size";
  if (/^(x{0,3}s|m|x{0,3}l|\d?xl)$/i.test(t)) return t.toUpperCase();
  return t;
}

function colorOf(name: string, options: ProductColor[]): { color: ProductColor; guessed: boolean } {
  const n = name.trim().replace(/\s+/g, " ");
  const exact = options.find((c) => c.name.toLowerCase() === n.toLowerCase());
  if (exact) return { color: exact, guessed: false };
  // "Rani Pink" → use the Pink swatch, keep the customer-facing name
  const basic = BASIC_COLORS.find((b) => new RegExp(`\\b${b.name}\\b`, "i").test(n));
  return { color: { name: n.slice(0, 30), hex: basic?.hex ?? "#BDBDBD" }, guessed: !basic };
}

function statusOf(s?: string): "active" | "inactive" | null {
  const v = norm(s ?? "");
  if (!v || ["active", "yes", "show", "live", "publish", "published", "y", "1", "true"].includes(v)) return "active";
  if (["inactive", "no", "hide", "hidden", "draft", "n", "0", "false"].includes(v)) return "inactive";
  return null;
}

export type BulkIssue = { row: number; sku?: string; message: string };
export type BulkProduct = {
  sku: string;
  name: string;
  category: string;
  rows: number[];
  variants: number;
  totalStock: number;
  price: number | null;
  status: "active" | "inactive";
  action: "create" | "update";
  imageLinks: number;
  errors: string[];
  input?: ProductInput;
  existingId?: string;
};
export type BulkReport = { products: BulkProduct[]; issues: BulkIssue[]; warnings: BulkIssue[]; rowCount: number };

/** Checks every row and groups them into products. Nothing is saved. */
export async function analyse(rows: Row[]): Promise<BulkReport> {
  const [all, cats, settings] = await Promise.all([db.all("products"), db.all("categories"), db.get("settings", "store") as Promise<StoreSettings>]);
  const issues: BulkIssue[] = [];
  const warnings: BulkIssue[] = [];
  const groups = new Map<string, Row[]>();
  for (const r of rows) {
    const sku = normaliseSku(r.sku ?? "");
    if (!sku) {
      issues.push({ row: r.row, message: "Product Code is empty." });
      continue;
    }
    if (!groups.has(sku)) groups.set(sku, []);
    groups.get(sku)!.push(r);
  }

  const products: BulkProduct[] = [];
  const nameOf = (a: "ladies" | "kids") => (a === "kids" ? "Kids Wear" : "Ladies Wear");
  for (const [sku, rs] of groups) {
    const errs: string[] = [];
    const err = (row: number, message: string) => {
      errs.push(`Row ${row}: ${message}`);
      issues.push({ row, sku, message });
    };
    // product-level fields: first non-empty value; a different value later is an error
    const pick = (k: ColKey) => {
      let val: string | undefined;
      let at = 0;
      for (const r of rs) {
        const v = r[k];
        if (!v) continue;
        if (val === undefined) {
          val = v;
          at = r.row;
        } else if (norm(v) !== norm(val)) err(r.row, `${COLUMNS.find((c) => c.key === k)!.header} "${v}" is different from row ${at} ("${val}") for the same Product Code.`);
      }
      return val;
    };
    const existing = all.find((p) => p.sku.toUpperCase() === sku) ?? null;
    const name = pick("name") ?? existing?.name ?? "";
    const catText = pick("category");
    const audience = audienceOf(catText) ?? (catText ? null : existing?.audience ?? null);
    if (!name) err(rs[0].row, "Product Name is empty.");
    if (!audience) err(rs[0].row, catText ? `Category "${catText}" should be Ladies Wear or Kids Wear.` : "Category is empty (Ladies Wear or Kids Wear).");
    const subText = pick("subcategory");
    let categorySlug = existing && !subText ? existing.categorySlug : "";
    let catName = existing ? cats.find((c) => c.slug === existing.categorySlug)?.name ?? "" : "";
    if (subText && audience) {
      const c = findCategory(cats, audience, subText);
      if (c) {
        categorySlug = c.slug;
        catName = c.name;
      } else err(rs[0].row, `Subcategory "${subText}" doesn't exist in ${nameOf(audience)}. Use one of: ${cats.filter((x) => x.audience === audience).map((x) => x.name).join(", ")}.`);
    } else if (!subText && !existing) err(rs[0].row, "Subcategory is empty (e.g. Kurtis, Sarees).");

    const mrp = money(pick("mrp")) ?? existing?.price ?? null;
    const selling = money(pick("selling")) ?? existing?.sellingPrice ?? mrp;
    const discountRaw = pick("discount");
    const discount = discountRaw !== undefined ? money(discountRaw) : existing?.discountPrice ?? null;
    if (mrp == null) err(rs[0].row, "Original Price is empty.");
    else if (Number.isNaN(mrp)) err(rs[0].row, "Original Price must be a number, e.g. 1999.");
    if (selling != null && Number.isNaN(selling)) err(rs[0].row, "Selling Price must be a number, e.g. 1499.");
    if (discount != null && Number.isNaN(discount)) err(rs[0].row, "Discount Price must be a number, e.g. 1299.");

    const statusText = pick("status");
    const status = statusOf(statusText) ?? "active";
    if (statusText && !statusOf(statusText)) err(rs[0].row, `Status "${statusText}" should be Active or Inactive.`);

    // variants
    const sizes: string[] = [];
    const colors: ProductColor[] = [];
    const variantStock: Record<string, number> = {};
    const seen = new Map<string, number>();
    for (const r of rs) {
      if (!r.color) { err(r.row, "Color is empty."); continue; }
      if (!r.size) { err(r.row, "Size is empty."); continue; }
      const size = sizeOf(r.size).slice(0, 20).replace(/\|/g, "/");
      const { color, guessed } = colorOf(r.color.replace(/\|/g, "/"), [...(existing?.colors ?? []), ...settings.colorOptions]);
      const qty = r.stock === undefined || r.stock === "" ? 0 : Number(r.stock.replace(/,/g, ""));
      if (!Number.isInteger(qty) || qty < 0) { err(r.row, `Stock "${r.stock}" must be a whole number of pieces (0 or more).`); continue; }
      const key = vkey(color.name, size);
      if (seen.has(key)) { err(r.row, `${color.name} / ${size} is listed twice (also row ${seen.get(key)}).`); continue; }
      seen.set(key, r.row);
      if (!sizes.includes(size)) sizes.push(size);
      if (!colors.some((c) => c.name === color.name)) {
        colors.push(color);
        if (guessed) warnings.push({ row: r.row, sku, message: `Colour "${color.name}" isn't in your colour list, so it shows a grey swatch. You can change the shade later in Edit Product.` });
      }
      variantStock[key] = qty;
    }

    const links = (pick("images") ?? "").split(/[\s,]+/).filter(Boolean);
    const badLink = links.find((u) => !isAllowedImage(u));
    if (badLink) err(rs[0].row, `Image link "${badLink.slice(0, 60)}" can't be used – use a link from your photo storage (Supabase or Cloudinary), or upload the photo named by its Product Code instead.`);
    if (links.length > MAX_IMAGES) err(rs[0].row, `Up to ${MAX_IMAGES} image links per product.`);

    const fabric = pick("fabric");
    const description = pick("description") ?? existing?.description ?? (name && catName ? `${name} – ${catName} from APARNA COLLECTIONS.` : "");
    let input: ProductInput | undefined;
    if (!errs.length && audience && mrp != null) {
      input = {
        name,
        sku,
        audience,
        categorySlug,
        description,
        details: fabric ? fabric.split(/[;\n]/) : existing?.details ?? [],
        price: mrp,
        sellingPrice: selling ?? mrp,
        discountPrice: discount ?? null,
        sizes,
        colors,
        variantStock,
        images: links.length ? links : existing?.images ?? [],
        status,
      };
      const problem = validateProductInput(input, existing, { all, categories: cats });
      if (problem) {
        err(rs[0].row, problem);
        input = undefined;
      }
    }
    if (!links.length && !existing?.images.length) warnings.push({ row: rs[0].row, sku, message: "No photos yet – add photos named by this Product Code, or add them later in Edit Product." });

    products.push({
      sku,
      name: name || "(no name)",
      category: audience ? `${nameOf(audience)}${catName ? ` › ${catName}` : ""}` : "?",
      rows: rs.map((r) => r.row),
      variants: seen.size,
      totalStock: Object.values(variantStock).reduce((a, b) => a + b, 0),
      price: mrp == null || Number.isNaN(mrp) ? null : discount && !Number.isNaN(discount) ? discount : selling && !Number.isNaN(selling) ? selling : mrp,
      status,
      action: existing ? "update" : "create",
      imageLinks: links.length,
      errors: errs,
      input,
      existingId: existing?.id,
    });
  }
  return { products, issues: issues.sort((a, b) => a.row - b.row), warnings, rowCount: rows.length };
}

/** Saves every product that passed the checks. Photos uploaded with the file replace the product's photos. */
export async function importValid(report: BulkReport, photos: Record<string, string[]>) {
  const created: { id: string; sku: string; name: string; slug: string }[] = [];
  const updated: { id: string; sku: string; name: string; slug: string }[] = [];
  let all: Product[] = await db.all("products");
  for (const bp of report.products) {
    if (!bp.input) continue;
    const pics = (photos[bp.sku] ?? []).filter(isAllowedImage).slice(0, MAX_IMAGES);
    const input = { ...bp.input, images: pics.length ? pics : bp.input.images };
    const existing = bp.existingId ? all.find((p) => p.id === bp.existingId) ?? null : null;
    const product = buildProduct(input, existing, all);
    await db.put("products", product);
    all = [...all.filter((p) => p.id !== product.id), product];
    (existing ? updated : created).push({ id: product.id, sku: product.sku, name: product.name, slug: product.slug });
  }
  return { created, updated, skipped: report.products.filter((p) => !p.input).length };
}

/** The Excel template: Products sheet (with sample rows), Instructions and Lists. */
export async function templateWorkbook(): Promise<Buffer> {
  const [cats, settings] = await Promise.all([db.all("categories"), db.get("settings", "store") as Promise<StoreSettings>]);
  const header = COLUMNS.map((c) => c.header);
  const sample = [
    ["AC-KUR-101", "Cotton Printed Kurti", "Ladies Wear", "Kurtis", "Breathable cotton kurti with an all-over print. Straight fit, calf length.", 1299, 999, 899, "Pink", "S", 5, "Active", "Fabric: Cotton; Hand wash cold", ""],
    ["AC-KUR-101", "", "", "", "", "", "", "", "Pink", "M", 8, "", "", ""],
    ["AC-KUR-101", "", "", "", "", "", "", "", "Pink", "L", 4, "", "", ""],
    ["AC-KUR-101", "", "", "", "", "", "", "", "Blue", "M", 6, "", "", ""],
    ["AC-KUR-101", "", "", "", "", "", "", "", "Blue", "L", 3, "", "", ""],
    ["AC-SAR-101", "Soft Silk Saree with Zari Border", "Ladies Wear", "Sarees", "Lightweight soft silk saree with a woven zari border and an unstitched blouse piece.", 3499, 2999, "", "Red", "Free Size", 4, "Active", "Fabric: Soft silk; Dry clean only", ""],
    ["AC-SAR-101", "", "", "", "", "", "", "", "Green", "Free Size", 2, "", "", ""],
  ];
  const ws = XLSX.utils.aoa_to_sheet([header, ...sample]);
  ws["!cols"] = COLUMNS.map((c) => ({ wch: Math.max(12, Math.min(40, c.header.length + 4)) }));
  ws["!cols"][1] = { wch: 32 };
  ws["!cols"][4] = { wch: 44 };
  ws["!autofilter"] = { ref: `A1:${XLSX.utils.encode_col(COLUMNS.length - 1)}1` };

  const help = XLSX.utils.aoa_to_sheet([
    ["How to fill in the Products sheet"],
    [""],
    ["• Write ONE ROW for every colour + size you have in stock (e.g. Pink S, Pink M, Blue M…)."],
    ["• Use the SAME Product Code on all rows of one product. Name, category and prices only need to be on its first row."],
    ["• Delete the sample rows (AC-KUR-101 and AC-SAR-101) before uploading, or change them to your products."],
    ["• Photos: name your photo files with the Product Code, e.g. AC-KUR-101.jpg, AC-KUR-101-2.jpg, AC-KUR-101-3.jpg."],
    ["  The photo ending in nothing or -1 becomes the main photo. Select the photos together with this file on the Bulk Upload page."],
    ["• If a Product Code already exists on the website, that product is UPDATED (prices, sizes, colours, stock)."],
    ["• Products with mistakes are not imported – the page shows each mistake with its row number so you can fix it."],
    [""],
    ["Column", "Required?", "What to write"],
    ...COLUMNS.map((c) => [c.header, c.required ? "Yes" : "Optional", c.help]),
  ]);
  help["!cols"] = [{ wch: 18 }, { wch: 10 }, { wch: 110 }];

  const ladies = cats.filter((c) => c.audience === "ladies").sort((a, b) => a.sort - b.sort).map((c) => c.name);
  const kids = cats.filter((c) => c.audience === "kids").sort((a, b) => a.sort - b.sort).map((c) => c.name);
  const colors = settings.colorOptions.map((c) => c.name);
  const sizes = settings.sizeOptions;
  const n = Math.max(ladies.length, kids.length, colors.length, sizes.length);
  const lists = XLSX.utils.aoa_to_sheet([
    ["Category", "Ladies Wear subcategories", "Kids Wear subcategories", "Colours", "Sizes", "Status"],
    ...Array.from({ length: n }, (_, i) => [["Ladies Wear", "Kids Wear"][i] ?? "", ladies[i] ?? "", kids[i] ?? "", colors[i] ?? "", sizes[i] ?? "", ["Active", "Inactive"][i] ?? ""]),
  ]);
  lists["!cols"] = [{ wch: 14 }, { wch: 26 }, { wch: 26 }, { wch: 18 }, { wch: 10 }, { wch: 10 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Products");
  XLSX.utils.book_append_sheet(wb, help, "Instructions");
  XLSX.utils.book_append_sheet(wb, lists, "Lists");
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

/** The same template as CSV (Products sheet only). */
export async function templateCsv(): Promise<string> {
  const wb = XLSX.read(await templateWorkbook(), { type: "buffer" });
  return XLSX.utils.sheet_to_csv(wb.Sheets.Products);
}

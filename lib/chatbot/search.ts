/**
 * Product matching for the shopping assistant. Works on the live product list, so
 * prices, sizes, colours and stock are always current. Nothing here is invented:
 * every result is a real, active product from the database.
 */
import type { Category, ChatbotPriority, Product } from "@/lib/types";
import { effectivePrice } from "@/lib/data";
import { productImage } from "@/lib/format";
import { isActive, onRequest, variantQty } from "@/lib/variants";
import type { ChatCard } from "./shared";

export interface SearchFilters {
  audience?: "ladies" | "kids";
  categories?: string[];
  gender?: "boy" | "girl";
  childAge?: number;
  occasion?: string;
  keywords?: string;
  size?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  onSaleOnly?: boolean;
  newOnly?: boolean;
  sort?: "best_match" | "price_low" | "price_high" | "newest" | "popular" | "discount";
}

export interface SearchResult {
  products: Product[];
  /** number of products matching every requirement (0 = only alternatives found) */
  exactCount: number;
  /** requirements dropped to find alternatives, e.g. ["colour", "budget"] */
  relaxed: string[];
}

const COLOUR_FAMILIES: string[][] = [
  ["blue", "navy", "indigo", "teal", "turquoise", "aqua", "sky", "royal blue", "powder blue", "denim"],
  ["red", "crimson", "maroon", "wine", "cherry", "scarlet", "rust"],
  ["pink", "rose", "rani", "magenta", "fuchsia", "blush", "peach", "baby pink", "onion"],
  ["green", "emerald", "olive", "mint", "bottle", "sea green", "pista", "mehendi", "parrot", "sage"],
  ["yellow", "mustard", "lemon", "haldi", "turmeric"],
  ["white", "ivory", "cream", "off white", "off-white", "pearl"],
  ["black", "charcoal", "jet"],
  ["purple", "violet", "lavender", "plum", "lilac", "mauve", "wine", "magenta"],
  ["orange", "peach", "coral", "rust", "saffron", "tangerine"],
  ["grey", "gray", "silver", "ash", "smoke"],
  ["brown", "beige", "tan", "khaki", "camel", "coffee", "chocolate", "nude", "sand"],
  ["gold", "golden", "mustard", "champagne"],
  ["multi", "multicolour", "multicolor", "printed"],
];

const OCCASION_WORDS: Record<string, string[]> = {
  party: ["party", "festive", "wedding", "sequin", "embroidered", "embellished", "georgette", "net", "silk", "gown", "glam"],
  festive: ["festive", "diwali", "navratri", "wedding", "silk", "zari", "banarasi", "embroidered", "traditional", "ethnic"],
  wedding: ["wedding", "bridal", "silk", "banarasi", "zari", "kanjeevaram", "festive", "heavy"],
  traditional: ["traditional", "ethnic", "silk", "banarasi", "zari", "paithani", "kurta", "lehenga", "festive"],
  ethnic: ["ethnic", "traditional", "kurta", "kurti", "lehenga", "festive"],
  daily: ["daily", "casual", "cotton", "everyday", "comfort", "comfortable", "rayon", "printed", "soft"],
  casual: ["casual", "daily", "everyday", "cotton", "tee", "t-shirt", "comfort", "comfortable", "denim"],
  office: ["office", "formal", "work", "workwear", "straight", "solid", "elegant", "cotton"],
  summer: ["summer", "cotton", "linen", "breathable", "light"],
  monsoon: ["monsoon", "quick-dry", "rayon", "synthetic"],
};

const STOP = new Set(["the", "and", "for", "with", "show", "want", "need", "some", "any", "please", "looking", "wear", "size", "colour", "color", "under", "below", "above", "my", "me", "a", "an", "of", "in", "to"]);

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ").trim();
const normSize = (s: string) => norm(s).replace(/\s|-/g, "").replace(/years?|yrs?/g, "y");

function textOf(p: Product, catName: string) {
  return norm([p.name, catName, p.categorySlug.replace(/-/g, " "), p.description, p.details.join(" "), p.tags.join(" ")].join(" "));
}

/** Plain colour family of a shade name, e.g. "Powder Blue" → "Blue". */
export function colourFamily(name: string): string | null {
  const n = norm(name);
  const fam = COLOUR_FAMILIES.find((f) => f.some((t) => n.includes(t)));
  if (!fam) return null;
  return fam[0] === "multi" ? "Multicolour" : fam[0][0].toUpperCase() + fam[0].slice(1);
}

function colourTerms(wanted: string): string[] {
  const w = norm(wanted);
  const fam = COLOUR_FAMILIES.find((f) => f.some((t) => t === w || w.includes(t)));
  return fam ? Array.from(new Set([w, ...fam])) : [w];
}

/** Colours of the product that match what the shopper asked for. */
function matchingColours(p: Product, wanted: string): string[] {
  const terms = colourTerms(wanted);
  return p.colors.filter((c) => terms.some((t) => norm(c.name).includes(t))).map((c) => c.name);
}

function matchingSize(p: Product, wanted: string): string | null {
  const w = normSize(wanted);
  const alias: Record<string, string> = { free: "freesize", onesize: "freesize", "2xl": "xxl", "3xl": "xxxl", xxxl: "xxxl" };
  const target = alias[w] ?? w;
  return p.sizes.find((s) => {
    const n = normSize(s);
    return n === target || alias[n] === target;
  }) ?? null;
}

/** Age-range sizes such as "6-7Y" that include the child's age. */
function ageSizes(p: Product, age: number): string[] {
  return p.sizes.filter((s) => {
    const m = s.match(/^\s*(\d{1,2})\s*(?:-|–|to)\s*(\d{1,2})\s*(?:y|yr|yrs|years?)\b/i);
    if (m) return age >= Number(m[1]) && age <= Number(m[2]) + 0.99;
    const one = s.match(/^\s*(\d{1,2})\s*(?:y|yr|yrs|years?)\s*$/i);
    return one ? Number(one[1]) === age : false;
  });
}

function genderOk(p: Product, gender: "boy" | "girl", catName: string) {
  const t = norm(`${p.name} ${catName} ${p.categorySlug}`);
  const girlish = /\bgirls?\b|\bfrock|\bdress(es)?\b|\blehenga|\bskirt/.test(t);
  const boyish = /\bboys?\b|\bkurta pyjama|\bsherwani|\bbow tie|\bbow-tie/.test(t);
  return gender === "girl" ? !boyish || girlish : !girlish || boyish;
}

/** Stock available in a colour (optional) and one of the sizes (optional). */
function stockFor(p: Product, colours: string[] | null, sizes: string[] | null) {
  // "Price on request" products have no stock count yet – treat them as available.
  if (onRequest(p)) return (colours === null || colours.length > 0) && (sizes === null || sizes.length > 0) ? 1 : 0;
  const cs = colours ?? (p.colors.length ? p.colors.map((c) => c.name) : [""]);
  const ss = sizes ?? p.sizes;
  let n = 0;
  for (const c of cs) for (const s of ss) n += variantQty(p, c, s);
  return n;
}

const totalStockOf = (p: Product) => stockFor(p, null, null);
const discountOf = (p: Product) => (p.price > 0 ? 1 - effectivePrice(p) / p.price : 0);

export function searchProducts(all: Product[], categories: Category[], f: SearchFilters, opts: { hideOutOfStock: boolean; priority: ChatbotPriority }): SearchResult {
  const catName = (p: Product) => categories.find((c) => c.slug === p.categorySlug)?.name ?? p.categorySlug;
  const validCats = (f.categories ?? []).filter((c) => categories.some((x) => x.slug === c));

  // Fixed requirements – never dropped.
  let base = all.filter((p) => isActive(p));
  if (opts.hideOutOfStock) base = base.filter((p) => totalStockOf(p) > 0);
  if (f.audience) base = base.filter((p) => p.audience === f.audience);
  if (f.gender && f.audience !== "ladies") base = base.filter((p) => p.audience === "kids" && genderOk(p, f.gender!, catName(p)));
  if (f.onSaleOnly) base = base.filter((p) => effectivePrice(p) < p.price || p.tags.some((t) => t === "clearance" || t === "special-discounts"));
  if (f.newOnly) base = base.filter((p) => p.isNew);

  const occasionWords = f.occasion ? (OCCASION_WORDS[norm(f.occasion).split(" ")[0]] ?? norm(f.occasion).split(" ").filter((w) => w.length > 2 && !STOP.has(w))) : [];
  const keywordWords = f.keywords ? norm(f.keywords).split(" ").filter((w) => w.length > 2 && !STOP.has(w)) : [];
  const hits = (p: Product, words: string[]) => {
    const t = textOf(p, catName(p));
    return words.reduce((n, w) => n + (t.includes(w.replace(/s$/, "")) ? 1 : 0), 0);
  };

  // Requirements that may be dropped, least important first, to offer alternatives.
  type Step = { name: string; active: boolean; test: (p: Product) => boolean };
  const steps: Step[] = [
    { name: "style", active: keywordWords.length > 0, test: (p) => hits(p, keywordWords) > 0 },
    { name: "occasion", active: occasionWords.length > 0, test: (p) => hits(p, occasionWords) > 0 },
    {
      name: "colour",
      active: !!f.color && !/^any/i.test(f.color),
      test: (p) => {
        const cs = matchingColours(p, f.color!);
        return cs.length > 0 && stockFor(p, cs, null) > 0;
      },
    },
    {
      name: "budget",
      active: f.minPrice != null || f.maxPrice != null,
      test: (p) => {
        if (onRequest(p)) return false; // price unknown
        const x = effectivePrice(p);
        return (f.minPrice == null || x >= f.minPrice) && (f.maxPrice == null || x <= f.maxPrice);
      },
    },
    {
      name: "size",
      active: !!f.size && !/^any/i.test(f.size),
      test: (p) => {
        const s = matchingSize(p, f.size!);
        const cs = f.color && !/^any/i.test(f.color) ? matchingColours(p, f.color) : null;
        return !!s && stockFor(p, cs && cs.length ? cs : null, [s]) > 0;
      },
    },
    {
      name: "age",
      active: f.childAge != null && f.childAge > 0 && f.childAge < 18,
      test: (p) => {
        const s = ageSizes(p, f.childAge!);
        return s.length > 0 && stockFor(p, null, s) > 0;
      },
    },
    { name: "category", active: validCats.length > 0, test: (p) => validCats.includes(p.categorySlug) },
  ];

  const active = steps.filter((s) => s.active);
  const run = (list: Step[]) => base.filter((p) => list.every((s) => s.test(p)));
  let found = run(active);
  const exactCount = found.length;
  let relaxed: string[] = [];
  if (found.length === 0 && active.length > 0) {
    // Drop the least important combination of wishes that still finds something
    // (e.g. keep the child's age and drop the category, rather than the other way round).
    const weight = (i: number) => 2 ** steps.indexOf(active[i]);
    const subsets: number[] = Array.from({ length: (1 << active.length) - 1 }, (_, k) => k + 1);
    subsets.sort((a, b) => {
      const cost = (m: number) => active.reduce((sum, _, i) => sum + (m & (1 << i) ? weight(i) : 0), 0);
      return cost(a) - cost(b);
    });
    for (const mask of subsets) {
      const keep = active.filter((_, i) => !(mask & (1 << i)));
      const r = run(keep);
      if (r.length) {
        found = r;
        relaxed = active.filter((_, i) => mask & (1 << i)).map((x) => x.name);
        break;
      }
    }
  }

  // Ranking
  const boost = (p: Product) =>
    opts.priority === "new" ? (p.isNew ? 3 : 0)
    : opts.priority === "bestseller" ? (p.isBestSeller ? 3 : 0) + (p.isTrending ? 1 : 0)
    : opts.priority === "offers" ? discountOf(p) * 6
    : opts.priority === "price_low" ? 0
    : 0;
  // when the category had to be dropped, still prefer products that fit its name (e.g. "party")
  const categoryWords = validCats.flatMap((c) => norm(categories.find((x) => x.slug === c)?.name ?? c).split(" ")).filter((w) => w.length > 3 && !["wear", "kids", "girls", "boys"].includes(w));
  const score = (p: Product) => hits(p, keywordWords) * 3 + hits(p, occasionWords) * 2 + hits(p, categoryWords) * 2 + boost(p) + Math.min(p.popularity, 1000) / 500 + p.rating / 10;
  const sort = f.sort ?? (opts.priority === "price_low" ? "price_low" : "best_match");
  found.sort((a, b) => {
    switch (sort) {
      case "price_low": return sortPrice(a, Infinity) - sortPrice(b, Infinity);
      case "price_high": return sortPrice(b, -1) - sortPrice(a, -1);
      case "newest": return b.createdAt.localeCompare(a.createdAt);
      case "popular": return b.popularity - a.popularity;
      case "discount": return discountOf(b) - discountOf(a);
      default: return score(b) - score(a);
    }
  });
  return { products: found, exactCount, relaxed };
}

/** Plain-language summary of a search, for the admin's "popular requests" report. */
export function describeFilters(f: SearchFilters, categories: Category[]) {
  const parts: string[] = [];
  if (f.audience) parts.push(f.audience === "kids" ? "Kids" : "Ladies");
  if (f.gender) parts.push(f.gender === "boy" ? "Boy" : "Girl");
  if (f.childAge) parts.push(`age ${f.childAge}`);
  for (const c of f.categories ?? []) parts.push(categories.find((x) => x.slug === c)?.name ?? c);
  if (f.occasion) parts.push(f.occasion);
  if (f.keywords) parts.push(`“${f.keywords}”`);
  if (f.size) parts.push(`size ${f.size}`);
  if (f.color) parts.push(f.color);
  if (f.minPrice != null || f.maxPrice != null) parts.push(`₹${f.minPrice ?? 0}–${f.maxPrice ?? "any"}`);
  if (f.onSaleOnly) parts.push("on offer");
  if (f.newOnly) parts.push("new arrivals");
  return parts.join(" · ") || "Everything";
}

/** price for sorting – "price on request" items go last */
const sortPrice = (p: Product, unknown: number) => (onRequest(p) ? unknown : effectivePrice(p));

export function toCard(p: Product, categories: Category[]): ChatCard {
  const stock: Record<string, number> = {};
  const colours = p.colors.length ? p.colors.map((c) => c.name) : [""];
  for (const c of colours) for (const s of p.sizes) stock[`${c}|${s}`] = variantQty(p, c, s);
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    sku: p.sku,
    image: productImage(p.images),
    categoryName: categories.find((c) => c.slug === p.categorySlug)?.name ?? "",
    price: effectivePrice(p),
    mrp: p.price,
    colors: p.colors,
    sizes: p.sizes,
    stock,
    totalStock: Object.values(stock).reduce((a, b) => a + b, 0),
    priceOnRequest: onRequest(p),
  };
}

/** Compact facts about a product for the AI – the only product information it is given. */
export function productFacts(p: Product, categories: Category[], detailed = false) {
  const card = toCard(p, categories);
  const colours = p.colors.length ? p.colors.map((c) => c.name) : [""];
  const inStockSizes = p.sizes.filter((s) => colours.some((c) => variantQty(p, c, s) > 0));
  const inStockColours = p.colors.filter((c) => p.sizes.some((s) => variantQty(p, c.name, s) > 0)).map((c) => c.name);
  const base = {
    id: p.id,
    name: p.name,
    code: p.sku,
    audience: p.audience,
    category: card.categoryName,
    ...(card.priceOnRequest
      ? { price: "on request – the customer can ask on WhatsApp (button on the card)", sizes: p.sizes.length ? p.sizes : "ask the store", colours: p.colors.map((c) => c.name) }
      : {
          price: card.price,
          original_price: card.mrp,
          discount_percent: card.mrp > card.price ? Math.round((1 - card.price / card.mrp) * 100) : 0,
          sizes_in_stock: inStockSizes,
          colours_in_stock: inStockColours,
          total_pieces_in_stock: card.totalStock,
        }),
    new_arrival: p.isNew,
    best_seller: p.isBestSeller,
    rating: p.reviewCount > 0 ? `${p.rating}/5 (${p.reviewCount} reviews)` : "no reviews yet",
    page: `/product/${p.slug}`,
  };
  if (!detailed) return base;
  const perColour: Record<string, Record<string, number>> = {};
  for (const c of colours) {
    perColour[c || "One colour"] = Object.fromEntries(p.sizes.map((s) => [s, variantQty(p, c, s)]));
  }
  return {
    ...base,
    all_sizes: p.sizes,
    all_colours: p.colors.map((c) => c.name),
    stock_by_colour_and_size: perColour,
    description: p.description,
    details: p.details,
    tags: p.tags,
  };
}

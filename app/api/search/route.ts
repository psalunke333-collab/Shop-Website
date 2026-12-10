import { NextResponse } from "next/server";
import { getCategories, getProducts, matchesQuery } from "@/lib/data";
import { productImage } from "@/lib/format";
import { audiencePath } from "@/lib/site";

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 60);
  if (q.length < 2) return NextResponse.json({ products: [], categories: [] });
  const [products, cats] = await Promise.all([getProducts(), getCategories()]);
  const names = Object.fromEntries(cats.map((c) => [c.slug, c.name]));
  const found = products.filter((p) => matchesQuery(p, q)).sort((a, b) => b.popularity - a.popularity).slice(0, 6);
  const ql = q.toLowerCase();
  const categories = cats
    .filter((c) => c.name.toLowerCase().includes(ql) || ql.includes(c.name.toLowerCase().replace(/s$/, "").replace(/'/g, "")))
    .slice(0, 4)
    .map((c) => ({ name: `${c.name} · ${c.audience === "kids" ? "Kids" : "Ladies"}`, href: `${audiencePath[c.audience]}/${c.slug}` }));
  return NextResponse.json({
    products: found.map((p) => ({ slug: p.slug, name: p.name, image: productImage(p.images), price: p.priceOnRequest || !(p.price > 0) ? 0 : p.salePrice ?? p.price, category: names[p.categorySlug] ?? "" })),
    categories,
  });
}

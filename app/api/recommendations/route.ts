import { NextResponse } from "next/server";
import { getProducts, similarProducts, currentFestiveTag } from "@/lib/data";
import type { Product } from "@/lib/types";

/** Personalised suggestions from viewing history & wishlist, topped up with festive and trending picks. */
export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter(Boolean).slice(0, 20);
  const all = await getProducts();
  const seen = new Set(ids);
  const score = new Map<string, number>();
  ids.forEach((id, rank) => {
    const p = all.find((x) => x.id === id);
    if (!p) return;
    similarProducts(all, p, 10).forEach((s, k) => score.set(s.id, (score.get(s.id) ?? 0) + (10 - k) * (1 / (1 + rank * 0.3))));
  });
  const festive = currentFestiveTag().tag;
  all.forEach((p) => {
    if (p.tags.includes(festive)) score.set(p.id, (score.get(p.id) ?? 0) + 2);
    if (p.isTrending) score.set(p.id, (score.get(p.id) ?? 0) + 1);
  });
  const products = [...score.entries()]
    .filter(([id]) => !seen.has(id))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([id]) => all.find((p) => p.id === id))
    .filter(Boolean) as Product[];
  return NextResponse.json({ products });
}

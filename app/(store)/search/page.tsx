import type { Metadata } from "next";
import { getCategories, getProducts, parseFilters } from "@/lib/data";
import Listing from "@/components/product/Listing";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const [products, cats] = await Promise.all([getProducts(), getCategories()]);
  const filters = parseFilters(sp);
  const q = filters.q?.trim() ?? "";
  return (
    <Listing
      title={q ? `Results for “${q}”` : "Search"}
      eyebrow="Search"
      base={products}
      filters={filters}
      categoryNames={Object.fromEntries(cats.map((c) => [c.slug, c.name]))}
      crumbs={[{ label: "Home", href: "/" }, { label: "Search" }]}
    />
  );
}

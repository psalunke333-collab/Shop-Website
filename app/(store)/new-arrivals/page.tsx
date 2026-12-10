import type { Metadata } from "next";
import { getCategories, getProducts, parseFilters } from "@/lib/data";
import Listing from "@/components/product/Listing";

export const metadata: Metadata = { title: "New Arrivals", description: "The latest kurtis, sarees, gowns and kids' wear – fresh at APARNA COLLECTIONS." };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [products, cats] = await Promise.all([getProducts(), getCategories()]);
  const cutoff = Date.now() - 1000 * 60 * 60 * 24 * 30;
  const base = products.filter((p) => p.isNew || new Date(p.createdAt).getTime() > cutoff);
  const filters = parseFilters(await searchParams);
  filters.sort ??= "new";
  return (
    <Listing
      title="New Arrivals"
      eyebrow="Just landed"
      description="Fresh styles added every week. Be the first to wear them."
      base={base}
      filters={filters}
      categoryNames={Object.fromEntries(cats.map((c) => [c.slug, c.name]))}
      crumbs={[{ label: "Home", href: "/" }, { label: "New Arrivals" }]}
    />
  );
}

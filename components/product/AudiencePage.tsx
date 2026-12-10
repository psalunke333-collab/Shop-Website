import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { Audience } from "@/lib/types";
import { getCategories, getShopCategories, getProducts, parseFilters } from "@/lib/data";
import { audienceLabel, audiencePath } from "@/lib/site";
import Listing from "./Listing";

type SP = Record<string, string | string[] | undefined>;

const COPY: Record<Audience, { title: string; desc: string; hero: string }> = {
  ladies: {
    title: "Ladies Wear",
    desc: "Kurtis, sarees, kurta sets, gowns, co-ords and everyday essentials – curated for grace and comfort.",
    hero: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=1800&q=80&auto=format&fit=crop",
  },
  kids: {
    title: "Kids Wear",
    desc: "Party wear, ethnic outfits and comfy everyday sets for your little ones.",
    hero: "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=1800&q=80&auto=format&fit=crop",
  },
};

export async function audienceMetadata(audience: Audience, sub?: string[]): Promise<Metadata> {
  const cats = await getCategories(audience);
  const cat = sub?.[0] ? cats.find((c) => c.slug === sub[0]) : undefined;
  const title = cat ? `${cat.name} – ${audienceLabel[audience]}` : audienceLabel[audience];
  return {
    title,
    description: `Shop ${cat?.name ?? audienceLabel[audience]} online at APARNA COLLECTIONS, Pune. ${COPY[audience].desc}`,
    alternates: { canonical: `${audiencePath[audience]}${cat ? `/${cat.slug}` : ""}` },
  };
}

export default async function AudiencePage({ audience, sub, searchParams }: { audience: Audience; sub?: string[]; searchParams: SP }) {
  const [cats, shopCats, products] = await Promise.all([getCategories(audience), getShopCategories(audience), getProducts()]);
  const cat = sub?.[0] ? cats.find((c) => c.slug === sub[0]) : undefined;
  if (sub?.length && (!cat || sub.length > 1)) notFound();
  const base = products.filter((p) => p.audience === audience && (!cat || p.categorySlug === cat.slug));
  const filters = parseFilters(searchParams);
  const names = Object.fromEntries(cats.map((c) => [c.slug, c.name]));
  const path = audiencePath[audience];
  return (
    <Listing
      title={cat?.name ?? COPY[audience].title}
      eyebrow={cat ? audienceLabel[audience] : "Collection"}
      description={cat ? undefined : COPY[audience].desc}
      hero={cat?.image ?? COPY[audience].hero}
      base={base}
      filters={filters}
      categoryNames={names}
      showCategoryFilter={!cat}
      crumbs={[{ label: "Home", href: "/" }, { label: audienceLabel[audience], href: cat ? path : undefined }, ...(cat ? [{ label: cat.name }] : [])]}
      chips={[{ label: "All", href: path, active: !cat }, ...shopCats.map((c) => ({ label: c.name, href: `${path}/${c.slug}`, active: c.slug === cat?.slug }))]}
    />
  );
}

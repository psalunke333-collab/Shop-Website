import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCategories, getProducts, parseFilters } from "@/lib/data";
import { COLLECTIONS } from "@/lib/site";
import Listing from "@/components/product/Listing";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = COLLECTIONS.find((x) => x.slug === slug);
  return c ? { title: c.name, description: `${c.blurb} Shop the ${c.name} at APARNA COLLECTIONS.` } : {};
}

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const c = COLLECTIONS.find((x) => x.slug === slug);
  if (!c) notFound();
  const [products, cats] = await Promise.all([getProducts(), getCategories()]);
  return (
    <Listing
      title={c.name}
      eyebrow="Seasonal & festive"
      description={c.blurb}
      hero={c.image.replace("w=900", "w=1800")}
      base={products.filter((p) => p.tags.includes(slug))}
      filters={parseFilters(await searchParams)}
      categoryNames={Object.fromEntries(cats.map((x) => [x.slug, x.name]))}
      crumbs={[{ label: "Home", href: "/" }, { label: "Offers", href: "/offers" }, { label: c.name }]}
      chips={COLLECTIONS.map((x) => ({ label: x.name, href: `/collections/${x.slug}`, active: x.slug === slug }))}
    />
  );
}

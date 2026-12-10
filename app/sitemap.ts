export const dynamic = "force-dynamic";

import type { MetadataRoute } from "next";
import { getCategories, getProducts } from "@/lib/data";
import { COLLECTIONS, SITE_URL, audiencePath } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, cats] = await Promise.all([getProducts(), getCategories()]);
  const statics = ["", "/ladies-wear", "/kids-wear", "/new-arrivals", "/offers", "/about", "/contact", "/size-guide", "/privacy"];
  return [
    ...statics.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...cats.map((c) => ({ url: `${SITE_URL}${audiencePath[c.audience]}/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...COLLECTIONS.map((c) => ({ url: `${SITE_URL}/collections/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...products.map((p) => ({ url: `${SITE_URL}/product/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}

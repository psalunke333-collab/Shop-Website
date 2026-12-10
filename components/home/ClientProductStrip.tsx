"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/lib/types";
import { useShop } from "@/components/providers/ShopProvider";
import ProductCard from "@/components/product/ProductCard";
import SectionHeader from "./SectionHeader";

/**
 * Personalised strips that depend on browser history:
 *  - "recent": recently viewed products
 *  - "for-you": recommendations from viewing history + wishlist
 */
export default function ClientProductStrip({ kind, excludeId, title, eyebrow }: { kind: "recent" | "for-you"; excludeId?: string; title: string; eyebrow?: string }) {
  const { recentlyViewed, wishlist } = useShop();
  const [items, setItems] = useState<Product[]>([]);
  const seed = kind === "recent" ? recentlyViewed.filter((x) => x !== excludeId) : [...recentlyViewed, ...wishlist];
  const key = seed.join(",");

  useEffect(() => {
    if (!key) {
      setItems([]);
      return;
    }
    const url = kind === "recent" ? `/api/products?ids=${key}` : `/api/recommendations?ids=${key}`;
    fetch(url)
      .then((r) => r.json())
      .then((d) => setItems((d.products as Product[]).filter((p) => p.id !== excludeId).slice(0, 8)))
      .catch(() => {});
  }, [key, kind, excludeId]);

  if (!items.length) return null;
  return (
    <section className="container-x mt-20">
      <SectionHeader eyebrow={eyebrow} title={title} />
      <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {items.map((p) => (
          <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[23%]">
            <ProductCard p={p} />
          </div>
        ))}
      </div>
    </section>
  );
}

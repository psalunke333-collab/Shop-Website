"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import type { Product } from "@/lib/types";
import { useShop } from "@/components/providers/ShopProvider";
import { ProductGrid } from "@/components/product/ProductCard";

export default function WishlistPage() {
  const { wishlist } = useShop();
  const [items, setItems] = useState<Product[] | null>(null);
  const key = wishlist.join(",");
  useEffect(() => {
    if (!key) return setItems([]);
    fetch(`/api/products?ids=${key}`).then((r) => r.json()).then((d) => setItems(d.products));
  }, [key]);
  return (
    <div className="container-x py-10">
      <h1 className="section-title">My Wishlist</h1>
      <p className="mt-2 text-sm text-plum-900/60">{wishlist.length} saved {wishlist.length === 1 ? "style" : "styles"}</p>
      <div className="mt-8">
        {items === null ? (
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">{Array.from({ length: 4 }).map((_, k) => <div key={k} className="skeleton aspect-[3/4] rounded-2xl" />)}</div>
        ) : items.length ? (
          <ProductGrid products={items} />
        ) : (
          <div className="card grid place-items-center gap-4 py-20 text-center">
            <Heart className="size-12 text-lilac-300" />
            <p className="font-display text-2xl">Save your favourites here</p>
            <Link href="/new-arrivals" className="btn-primary">Explore new arrivals</Link>
          </div>
        )}
      </div>
    </div>
  );
}

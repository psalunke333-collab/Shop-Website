"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, Sparkles, Star } from "lucide-react";
import type { Product } from "@/lib/types";
import { discountPct, inr, productImage, totalStock } from "@/lib/format";
import { useShop } from "@/components/providers/ShopProvider";
import { TRYON_ENABLED } from "@/lib/features";
import { onRequest } from "@/lib/variants";

export default function ProductCard({ p, priority = false }: { p: Product; priority?: boolean }) {
  const { wishlist, toggleWishlist } = useShop();
  const liked = wishlist.includes(p.id);
  const off = discountPct(p.price, p.salePrice);
  const ask = onRequest(p);
  const stock = ask ? 99 : totalStock(p.stock); // "price on request" items are not shown as out of stock
  const second = p.images[1];

  return (
    <article className="group relative">
      <Link href={`/product/${p.slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-lilac-50">
          <Image
            src={productImage(p.images)}
            alt={p.name}
            fill
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={`object-cover transition-all duration-700 group-hover:scale-105 ${second ? "group-hover:opacity-0" : ""}`}
          />
          {second && (
            <Image src={second} alt="" fill sizes="(max-width: 640px) 50vw, 25vw" className="scale-105 object-cover opacity-0 transition-all duration-700 group-hover:scale-100 group-hover:opacity-100" />
          )}
          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {off > 0 && <span className="rounded-full bg-plum-800 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-white">{off}% OFF</span>}
            {p.isNew && <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold tracking-wider text-plum-800">NEW</span>}
            {p.isBestSeller && <span className="rounded-full bg-gold px-2.5 py-1 text-[10px] font-semibold tracking-wider text-white">BESTSELLER</span>}
          </div>
          {stock <= 0 ? (
            <div className="absolute inset-x-0 bottom-0 bg-white/85 py-2 text-center text-xs font-medium tracking-wider text-plum-900 backdrop-blur">OUT OF STOCK · NOTIFY ME</div>
          ) : stock <= 3 ? (
            <div className="absolute inset-x-0 bottom-0 bg-plum-900/80 py-1.5 text-center text-[11px] tracking-wider text-white">Only {stock} left</div>
          ) : TRYON_ENABLED && p.tryOnEnabled ? (
            <div className="absolute inset-x-3 bottom-3 translate-y-2 rounded-full bg-white/90 py-2 text-center text-xs font-medium text-plum-800 opacity-0 backdrop-blur transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
              <Sparkles className="mr-1 inline size-3.5" /> Virtual Try-On available
            </div>
          ) : null}
        </div>
      </Link>
      <button
        onClick={() => toggleWishlist(p.id, p.name)}
        aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
        aria-pressed={liked}
        className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-white/90 shadow-sm backdrop-blur transition hover:scale-110"
      >
        <Heart className={`size-4 transition ${liked ? "fill-plum-600 text-plum-600" : "text-plum-900"}`} />
      </button>
      <div className="mt-3 space-y-1 px-0.5">
        <Link href={`/product/${p.slug}`} className="line-clamp-1 text-sm font-medium text-plum-950 hover:text-plum-600">{p.name}</Link>
        <div className="flex items-center gap-2">
          <span className="font-semibold text-plum-900">{ask ? "Price on request" : inr(p.salePrice ?? p.price)}</span>
          {!ask && off > 0 && <span className="text-xs text-plum-900/40 line-through">{inr(p.price)}</span>}
          {p.reviewCount > 0 && (
            <span className="ml-auto flex items-center gap-0.5 text-xs text-plum-900/60">
              <Star className="size-3 fill-gold text-gold" /> {p.rating.toFixed(1)}
            </span>
          )}
        </div>
        <div className="flex gap-1 pt-0.5">
          {p.colors.slice(0, 5).map((c) => (
            <span key={c.name} title={c.name} className="size-3.5 rounded-full border border-black/10" style={{ background: c.hex }} />
          ))}
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products, cols = 4 }: { products: Product[]; cols?: 3 | 4 }) {
  return (
    <div className={`grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3 ${cols === 4 ? "lg:grid-cols-4" : ""}`}>
      {products.map((p, i) => (
        <ProductCard key={p.id} p={p} priority={i < 4} />
      ))}
    </div>
  );
}

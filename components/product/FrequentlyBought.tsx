"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import type { Product } from "@/lib/types";
import { inr, productImage, totalStock } from "@/lib/format";
import { useShop } from "@/components/providers/ShopProvider";
import { onRequest, variantQty } from "@/lib/variants";

/** Adds each selected item in its first in-stock colour + size – customers can change it in the bag. */
export default function FrequentlyBought({ main, others }: { main: Product; others: Product[] }) {
  const { addToCart, toast, setCartOpen } = useShop();
  const list = onRequest(main) ? [] : [main, ...others.filter((o) => !onRequest(o) && totalStock(o.stock) > 0)].slice(0, 3);
  const [sel, setSel] = useState<string[]>(list.map((p) => p.id));
  if (list.length < 2) return null;
  const total = list.filter((p) => sel.includes(p.id)).reduce((s, p) => s + (p.salePrice ?? p.price), 0);

  const addAll = () => {
    list
      .filter((p) => sel.includes(p.id))
      .forEach((p) => {
        const colors = p.colors.length ? p.colors.map((c) => c.name) : [""];
        let pick: { color: string; size: string; n: number } | null = null;
        for (const color of colors) {
          const size = p.sizes.find((s) => variantQty(p, color, s) > 0);
          if (size) { pick = { color, size, n: variantQty(p, color, size) }; break; }
        }
        if (!pick) return;
        addToCart({ productId: p.id, slug: p.slug, name: p.name, image: productImage(p.images), size: pick.size, color: pick.color, qty: 1, unitPrice: p.salePrice ?? p.price, mrp: p.price, maxQty: Math.min(10, pick.n) });
      });
    toast("Added to bag – you can change sizes in your bag");
    setCartOpen(true);
  };

  return (
    <section className="card p-6">
      <h2 className="font-display text-2xl font-semibold">Frequently bought together</h2>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {list.map((p, i) => (
          <div key={p.id} className="flex items-center gap-3">
            {i > 0 && <Plus className="size-4 text-plum-900/40" />}
            <Link href={`/product/${p.slug}`} className={`relative aspect-[3/4] w-20 overflow-hidden rounded-xl bg-lilac-50 transition sm:w-24 ${sel.includes(p.id) ? "" : "opacity-40"}`}>
              <Image src={productImage(p.images)} alt={p.name} fill sizes="96px" className="object-cover" />
            </Link>
          </div>
        ))}
      </div>
      <ul className="mt-5 space-y-2">
        {list.map((p, i) => (
          <li key={p.id}>
            <label className="flex items-center gap-3 text-sm">
              <input type="checkbox" checked={sel.includes(p.id)} disabled={i === 0} onChange={() => setSel((s) => (s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id]))} className="size-4 accent-plum-700" />
              <span className="flex-1">{i === 0 ? <b>This item: </b> : null}{p.name}</span>
              <span className="font-medium">{inr(p.salePrice ?? p.price)}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-lilac-100 pt-4">
        <p className="text-sm">Total: <span className="font-display text-2xl font-semibold text-plum-900">{inr(total)}</span></p>
        <button onClick={addAll} className="btn-primary">Add {sel.length} to bag</button>
      </div>
    </section>
  );
}

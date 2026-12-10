"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useShop } from "@/components/providers/ShopProvider";
import { inr } from "@/lib/format";

export default function CartLines({ compact = false }: { compact?: boolean }) {
  const { cart, updateQty, removeFromCart } = useShop();
  return (
    <ul className="divide-y divide-lilac-100">
      {cart.map((l) => (
        <li key={`${l.productId}-${l.size}-${l.color}`} className="flex gap-4 py-4">
          <Link href={`/product/${l.slug}`} className={`relative shrink-0 overflow-hidden rounded-xl bg-lilac-50 ${compact ? "h-24 w-18" : "h-32 w-24"}`}>
            <Image src={l.image} alt={l.name} fill sizes="96px" className="object-cover" />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex justify-between gap-2">
              <Link href={`/product/${l.slug}`} className="line-clamp-2 text-sm font-medium hover:text-plum-600">{l.name}</Link>
              <button onClick={() => removeFromCart(l.productId, l.size, l.color)} className="h-fit p-1 text-plum-900/40 hover:text-red-600" aria-label={`Remove ${l.name}`}>
                <Trash2 className="size-4" />
              </button>
            </div>
            <p className="mt-0.5 text-xs text-plum-900/60">Size {l.size}{l.color && ` · ${l.color}`}</p>
            <div className="mt-auto flex items-center justify-between pt-2">
              <div className="flex items-center rounded-full border border-lilac-200">
                <button onClick={() => updateQty(l.productId, l.size, l.color, l.qty - 1)} disabled={l.qty <= 1} className="p-2 disabled:opacity-30" aria-label="Decrease"><Minus className="size-3" /></button>
                <span className="w-6 text-center text-sm">{l.qty}</span>
                <button onClick={() => updateQty(l.productId, l.size, l.color, l.qty + 1)} disabled={l.qty >= l.maxQty} className="p-2 disabled:opacity-30" aria-label="Increase"><Plus className="size-3" /></button>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold">{inr(l.unitPrice * l.qty)}</p>
                {l.mrp > l.unitPrice && <p className="text-xs text-plum-900/40 line-through">{inr(l.mrp * l.qty)}</p>}
              </div>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

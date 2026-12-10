"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Heart, ShoppingBag } from "lucide-react";
import { useShop } from "@/components/providers/ShopProvider";
import { discountPct, inr, waLink } from "@/lib/format";
import { WhatsAppIcon } from "@/components/layout/WhatsAppFloat";
import type { ChatCard } from "@/lib/chatbot/shared";

/** A real product inside the chat: live price, colours, sizes and stock, with add-to-bag. */
export default function ChatProductCard({ card, whatsapp, onSimilar, onAdded }: { card: ChatCard; whatsapp: string; onSimilar: (name: string) => void; onAdded: (text: string) => void }) {
  const ask = !!card.priceOnRequest;
  const { addToCart, toggleWishlist, wishlist, toast } = useShop();
  const qtyFor = (c: string, s: string) => card.stock[`${card.colors.length ? c : ""}|${s}`] ?? 0;
  const colourTotal = (c: string) => card.sizes.reduce((n, s) => n + qtyFor(c, s), 0);
  const [color, setColor] = useState(() => (card.colors.find((c) => colourTotal(c.name) > 0) ?? card.colors[0])?.name ?? "");
  const [size, setSize] = useState(() => (card.sizes.length === 1 ? card.sizes[0] : ""));
  const [err, setErr] = useState("");
  const off = discountPct(card.mrp, card.price < card.mrp ? card.price : null);
  const liked = wishlist.includes(card.id);

  const q = ask ? 99 : size ? qtyFor(color, size) : colourTotal(color);
  const stockText =
    ask ? "Ask us for price & sizes"
    : card.totalStock <= 0 ? "Out of stock"
    : size ? (q <= 0 ? "Not available in this size" : q <= 3 ? `Only ${q} left` : "In stock")
    : q <= 0 ? "Not available in this colour"
    : `In stock · ${card.sizes.filter((s) => qtyFor(color, s) > 0).length} size(s)`;

  const add = () => {
    if (!size) return setErr("Please choose a size");
    if (q <= 0) return setErr("Not in stock – try another size or colour");
    addToCart({ productId: card.id, slug: card.slug, name: card.name, image: card.image, size, color, qty: 1, unitPrice: card.price, mrp: card.mrp, maxQty: Math.max(1, Math.min(10, q)) });
    toast(`Added to bag: ${card.name}`);
    onAdded(`Added **${card.name}** (${[card.colors.length > 1 ? color : "", size].filter(Boolean).join(", ")}) to your bag.`);
  };

  return (
    <div className="flex w-56 shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-lilac-100 bg-white shadow-sm">
      <div className="relative">
        <Link href={`/product/${card.slug}`} className="relative block aspect-[4/5] bg-lilac-50">
          <Image src={card.image} alt={card.name} fill sizes="224px" className="object-cover" />
          {off > 0 && <span className="absolute left-2 top-2 rounded-full bg-plum-800 px-2 py-0.5 text-[10px] font-semibold text-white">{off}% OFF</span>}
        </Link>
        <button
          onClick={() => toggleWishlist(card.id, card.name)}
          aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={liked}
          className="absolute right-2 top-2 rounded-full bg-white/90 p-2 text-plum-700 shadow"
        >
          <Heart className={`size-4 ${liked ? "fill-plum-700" : ""}`} />
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-plum-600">{card.categoryName}</p>
          <Link href={`/product/${card.slug}`} className="line-clamp-2 text-sm font-medium leading-snug text-plum-950 hover:text-plum-700">{card.name}</Link>
          <p className="mt-1 text-sm">
            <span className="font-semibold text-plum-900">{ask ? "Price on request" : inr(card.price)}</span>
            {!ask && off > 0 && <span className="ml-1.5 text-xs text-plum-900/40 line-through">{inr(card.mrp)}</span>}
          </p>
        </div>
        {card.colors.length > 0 && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Colour">
            {card.colors.map((c) => {
              const none = !ask && colourTotal(c.name) <= 0;
              return (
                <button
                  key={c.name}
                  onClick={() => { setColor(c.name); setErr(""); }}
                  title={`${c.name}${none ? " – out of stock" : ""}`}
                  aria-label={`${c.name}${none ? " (out of stock)" : ""}`}
                  aria-pressed={color === c.name}
                  className={`relative grid size-7 place-items-center rounded-full border-2 ${color === c.name ? "border-plum-700" : "border-transparent"} ${none ? "opacity-40" : ""}`}
                >
                  <span className="size-5 rounded-full border border-black/10" style={{ background: c.hex }} />
                </button>
              );
            })}
          </div>
        )}
        <div className="flex flex-wrap gap-1" role="group" aria-label="Size">
          {card.sizes.map((s) => {
            const none = !ask && qtyFor(color, s) <= 0;
            return (
              <button
                key={s}
                disabled={none}
                onClick={() => { setSize(s); setErr(""); }}
                aria-pressed={size === s}
                className={`rounded-md border px-1.5 py-0.5 text-[11px] ${size === s ? "border-plum-800 bg-plum-800 text-white" : "border-lilac-200 text-plum-900"} ${none ? "cursor-not-allowed text-plum-900/30 line-through" : "hover:border-plum-600"}`}
              >
                {s}
              </button>
            );
          })}
        </div>
        <p className={`text-[11px] ${ask ? "text-plum-700" : q <= 0 || card.totalStock <= 0 ? "text-red-700" : q <= 3 && size ? "text-amber-700" : "text-emerald-700"}`}>{stockText}{!ask && color && card.colors.length > 1 ? ` in ${color}` : ""}</p>
        {err && <p className="text-[11px] text-red-700" role="alert">{err}</p>}
        <div className="mt-auto grid grid-cols-2 gap-1.5 pt-1">
          <Link href={`/product/${card.slug}`} className="rounded-full border border-plum-800 py-1.5 text-center text-xs font-medium text-plum-800 hover:bg-plum-800 hover:text-white">View</Link>
          {ask ? (
            <a
              href={waLink(whatsapp, `Hi Aparna Collections! Please share the price and available sizes for "${card.name}"${card.sku ? ` (code ${card.sku})` : ""}${size ? `, size ${size}` : ""}${color ? `, colour ${color}` : ""}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1 rounded-full bg-[#25D366] py-1.5 text-xs font-medium text-white hover:brightness-95"
            >
              <WhatsAppIcon className="size-3.5" /> Ask price
            </a>
          ) : (
          <button onClick={add} disabled={card.totalStock <= 0} className="flex items-center justify-center gap-1 rounded-full bg-plum-800 py-1.5 text-xs font-medium text-white hover:bg-plum-600 disabled:opacity-40">
            <ShoppingBag className="size-3.5" /> Add
          </button>
          )}
        </div>
        <button onClick={() => onSimilar(card.name)} className="text-[11px] text-plum-700 underline-offset-2 hover:underline">Find similar styles</button>
      </div>
    </div>
  );
}

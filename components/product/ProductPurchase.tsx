"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BellRing, Heart, Minus, Plus, Share2, ShoppingBag, Sparkles, Truck, Zap, RotateCcw, Check } from "lucide-react";
import type { Product } from "@/lib/types";
import { discountPct, inr, productImage, totalStock, waLink } from "@/lib/format";
import { colorQty, onRequest, variantQty } from "@/lib/variants";
import { useShop } from "@/components/providers/ShopProvider";
import SizeGuide from "./SizeGuide";
import { TRYON_ENABLED } from "@/lib/features";
import TryOnModal, { type TryOnProduct } from "@/components/tryon/TryOnModal";
import { WhatsAppIcon } from "@/components/layout/WhatsAppFloat";

export default function ProductPurchase({
  p,
  whatsapp,
  productUrl,
  tryOnAlternatives,
  freeShippingThreshold,
  categoryName,
}: {
  p: Product;
  whatsapp: string;
  productUrl: string;
  tryOnAlternatives: TryOnProduct[];
  freeShippingThreshold: number;
  categoryName: string;
}) {
  const { addToCart, toggleWishlist, wishlist, addRecentlyViewed, toast, setCartOpen } = useShop();
  const router = useRouter();
  const [size, setSize] = useState<string>(() => (p.sizes.length === 1 ? p.sizes[0] : ""));
  // start on the first colour that has stock
  const [color, setColor] = useState(() => (p.colors.find((c) => colorQty(p, c.name) > 0) ?? p.colors[0])?.name ?? "");
  const [qty, setQty] = useState(1);
  const [sizeError, setSizeError] = useState(false);
  const [tryOn, setTryOn] = useState(false);
  const [notify, setNotify] = useState<{ email: string; phone: string; done: boolean; error?: string }>({ email: "", phone: "", done: false });

  useEffect(() => addRecentlyViewed(p.id), [p.id, addRecentlyViewed]);

  const total = totalStock(p.stock);
  // stock for the selected colour + size (or the whole colour until a size is picked)
  const sizeStock = size ? variantQty(p, color, size) : p.colors.length ? colorQty(p, color) : total;
  // "Price on request": no public price or stock yet – customers enquire on WhatsApp
  const ask = onRequest(p);
  const outOfStock = !ask && (total <= 0 || sizeStock <= 0);
  const variantLabel = [p.colors.length > 1 ? color : "", size].filter(Boolean).join(" / ");
  const off = discountPct(p.price, p.salePrice);
  const price = p.salePrice ?? p.price;
  const liked = wishlist.includes(p.id);

  const item = useMemo(
    () => ({ productId: p.id, slug: p.slug, name: p.name, image: productImage(p.images), size, color, qty, unitPrice: price, mrp: p.price, maxQty: Math.max(1, Math.min(10, sizeStock)) }),
    [p, size, color, qty, price, sizeStock],
  );

  const ensureSize = () => {
    if (!size) {
      setSizeError(true);
      document.getElementById("size-picker")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    return true;
  };

  const add = () => {
    if (!ensureSize() || outOfStock) return false;
    addToCart(item);
    toast(`${p.name} added to bag`);
    setCartOpen(true);
    return true;
  };

  const buyNow = () => {
    if (!ensureSize() || outOfStock) return;
    addToCart(item);
    router.push("/checkout");
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: p.name, text: `Look at this from APARNA COLLECTIONS`, url: productUrl });
      } catch {}
    } else {
      await navigator.clipboard.writeText(productUrl);
      toast("Link copied");
    }
  };

  const submitNotify = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await fetch("/api/notify-me", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId: p.id, size: size || undefined, email: notify.email || undefined, phone: notify.phone || undefined }) });
    const d = await r.json();
    setNotify((n) => ({ ...n, done: r.ok, error: r.ok ? undefined : d.error }));
  };

  const askText = ask
    ? `Hi Aparna Collections! Please share the price and available sizes for "${p.name}"${p.sku ? ` (code ${p.sku})` : ""}${size ? `, size ${size}` : ""}${color ? `, colour ${color}` : ""}.\n${productUrl}`
    : `Hi Aparna Collections! I'm interested in "${p.name}" (${inr(price)})${size ? `, size ${size}` : ""}${color ? `, colour ${color}` : ""}. Is it available?\n${productUrl}`;
  const shareText = `Look what I found at APARNA COLLECTIONS 💜\n${p.name}${ask ? "" : ` – ${inr(price)}`}\n${productUrl}`;

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">{categoryName}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold leading-tight text-plum-950 sm:text-4xl">{p.name}</h1>
        {p.reviewCount > 0 && (
          <a href="#reviews" className="mt-2 inline-flex items-center gap-2 text-sm text-plum-900/70 hover:text-plum-700">
            <span className="text-gold">{"★".repeat(Math.round(p.rating))}{"☆".repeat(5 - Math.round(p.rating))}</span>
            {p.rating.toFixed(1)} · {p.reviewCount} review{p.reviewCount > 1 ? "s" : ""}
          </a>
        )}
      </div>

      <div className="flex flex-wrap items-baseline gap-3">
        <span className="font-display text-3xl font-semibold text-plum-900">{ask ? "Price on request" : inr(price)}</span>
        {!ask && off > 0 && (
          <>
            <span className="text-lg text-plum-900/40 line-through">{inr(p.price)}</span>
            <span className="rounded-full bg-plum-800 px-2.5 py-1 text-xs font-semibold text-white">{off}% OFF</span>
          </>
        )}
        <span className="w-full text-xs text-plum-900/50">{ask ? "Message us on WhatsApp for the price, sizes and availability" : "Inclusive of all taxes"}{p.sku ? <> · Product code: <span className="font-medium text-plum-900/70">{p.sku}</span></> : null}</span>
      </div>

      {p.colors.length > 0 && (
        <div>
          <p className="label">Colour: <span className="normal-case tracking-normal text-plum-900">{color}</span></p>
          <div className="flex flex-wrap gap-2">
            {p.colors.map((c) => {
              const none = !ask && colorQty(p, c.name) <= 0;
              return (
                <button key={c.name} onClick={() => { setColor(c.name); setQty(1); }} aria-label={`${c.name}${none ? " (out of stock)" : ""}`} aria-pressed={color === c.name} title={`${c.name}${none ? " – out of stock" : ""}`} className={`relative grid size-10 place-items-center rounded-full border-2 transition ${color === c.name ? "border-plum-700" : "border-transparent hover:border-lilac-300"} ${none ? "opacity-40" : ""}`}>
                  <span className="size-7 rounded-full border border-black/10" style={{ background: c.hex }} />
                  {none && <span aria-hidden className="absolute h-0.5 w-8 rotate-45 bg-plum-900/60" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* bags and other one-size items without sizes: no size section */}
      {!(ask && p.sizes.length === 0 && p.categorySlug.includes("bag")) && (
      <div id="size-picker">
        <div className="flex items-center justify-between">
          <p className="label">Size {size && <span className="normal-case tracking-normal text-plum-900">: {size}</span>}</p>
          <SizeGuide audience={p.audience} />
        </div>
        <div className="flex flex-wrap gap-2">
          {p.sizes.map((s) => {
            const st = ask ? 99 : variantQty(p, color, s);
            return (
              <button
                key={s}
                onClick={() => {
                  setSize(s);
                  setSizeError(false);
                  setQty(1);
                }}
                aria-pressed={size === s}
                className={`relative min-w-14 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${size === s ? "border-plum-800 bg-plum-800 text-white" : st > 0 ? "border-lilac-200 bg-white hover:border-plum-600" : "border-lilac-100 bg-lilac-50 text-plum-900/35 line-through"}`}
              >
                {s}
                {!ask && st > 0 && st <= 2 && <span className="absolute -right-1.5 -top-1.5 rounded-full bg-gold px-1.5 text-[9px] text-white">{st} left</span>}
              </button>
            );
          })}
        </div>
        {sizeError && <p className="mt-2 text-sm text-red-600">Please select a size.</p>}
        {ask ? (
          <p className="mt-3 text-sm text-plum-900/70">{p.sizes.length ? "Choose your size and colour, then ask us on WhatsApp – we'll confirm the price and availability." : "Please ask us on WhatsApp for the available sizes."}</p>
        ) : (
        <p className={`mt-3 flex items-center gap-1.5 text-sm ${outOfStock ? "text-red-600" : sizeStock <= 3 ? "text-amber-700" : "text-green-700"}`}>
          <span className={`size-2 rounded-full ${outOfStock ? "bg-red-500" : sizeStock <= 3 ? "bg-amber-500" : "bg-green-500"}`} />
          {outOfStock
            ? total <= 0 ? "Out of stock" : `${variantLabel || color} is out of stock${p.colors.length > 1 ? " – try another colour or size" : ""}`
            : size
              ? sizeStock <= 3 ? `Hurry – only ${sizeStock} left in ${variantLabel}` : `In stock: ${sizeStock} pieces available in ${variantLabel}`
              : `In stock${p.colors.length > 1 ? ` in ${color}` : ""} – select your size`}
        </p>
        )}
      </div>
      )}

      {TRYON_ENABLED && p.tryOnEnabled && (
        <button onClick={() => setTryOn(true)} className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-plum-700 via-plum-600 to-lilac-400 px-6 py-3.5 text-sm font-semibold tracking-wide text-white shadow-lg shadow-plum-600/30 transition hover:shadow-xl">
          <Sparkles className="size-4" /> Try It On – AI Virtual Try-On
          <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition duration-700 group-hover:translate-x-full" />
        </button>
      )}

      {ask ? (
        <div className="flex gap-3">
          <a href={waLink(whatsapp, askText)} target="_blank" rel="noopener noreferrer" className="btn-wa flex-1 py-3.5"><WhatsAppIcon className="size-5" /> Ask price & availability</a>
          <button onClick={() => toggleWishlist(p.id, p.name)} className="btn-outline px-4" aria-label={liked ? "Remove from wishlist" : "Add to wishlist"} aria-pressed={liked}>
            <Heart className={`size-4 ${liked ? "fill-plum-600 text-plum-600" : ""}`} />
          </button>
        </div>
      ) : outOfStock ? (
        <div className="rounded-2xl border border-lilac-200 bg-white p-5">
          <p className="flex items-center gap-2 font-medium text-plum-900"><BellRing className="size-4" /> Notify me when available</p>
          {notify.done ? (
            <p className="mt-2 flex items-center gap-2 text-sm text-green-700"><Check className="size-4" /> We&apos;ll let you know as soon as it&apos;s back.</p>
          ) : (
            <form onSubmit={submitNotify} className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
              <input type="email" placeholder="Email" value={notify.email} onChange={(e) => setNotify({ ...notify, email: e.target.value })} className="input" aria-label="Email" />
              <input type="tel" placeholder="or WhatsApp no." value={notify.phone} onChange={(e) => setNotify({ ...notify, phone: e.target.value })} className="input" aria-label="WhatsApp number" />
              <button className="btn-primary px-5 py-2.5">Notify me</button>
              {notify.error && <p className="text-xs text-red-600 sm:col-span-3">{notify.error}</p>}
            </form>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex gap-3">
            <div className="flex items-center rounded-full border border-lilac-200 bg-white">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="p-3" aria-label="Decrease quantity"><Minus className="size-4" /></button>
              <span className="w-8 text-center text-sm font-medium" aria-live="polite">{qty}</span>
              <button onClick={() => setQty((q) => Math.min(item.maxQty, q + 1))} className="p-3" aria-label="Increase quantity"><Plus className="size-4" /></button>
            </div>
            <button onClick={add} className="btn-outline flex-1"><ShoppingBag className="size-4" /> Add to Bag</button>
            <button onClick={() => toggleWishlist(p.id, p.name)} className="btn-outline px-4" aria-label={liked ? "Remove from wishlist" : "Add to wishlist"} aria-pressed={liked}>
              <Heart className={`size-4 ${liked ? "fill-plum-600 text-plum-600" : ""}`} />
            </button>
          </div>
          <button onClick={buyNow} className="btn-primary w-full py-3.5"><Zap className="size-4" /> Buy Now</button>
        </div>
      )}

      <div className={`grid gap-2 ${ask ? "grid-cols-1" : "grid-cols-2"}`}>
        {!ask && <a href={waLink(whatsapp, askText)} target="_blank" rel="noopener noreferrer" className="btn-wa py-2.5 text-xs sm:text-sm"><WhatsAppIcon className="size-4" /> Ask about this</a>}
        <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer" className="btn-outline border-[#25D366] py-2.5 text-xs text-[#128C7E] dark:text-[#4fe08a] hover:bg-[#25D366] hover:text-white sm:text-sm"><WhatsAppIcon className="size-4" /> Share on WhatsApp</a>
      </div>
      <button onClick={share} className="flex items-center gap-1.5 text-xs text-plum-900/60 hover:text-plum-800"><Share2 className="size-3.5" /> Share or copy link</button>

      <div className="grid gap-3 rounded-2xl bg-lilac-50 p-5 text-sm">
        <p className="flex items-center gap-3"><Truck className="size-4 text-plum-600" /> Free shipping on orders above {inr(freeShippingThreshold)}</p>
        <p className="flex items-center gap-3"><RotateCcw className="size-4 text-plum-600" /> Easy 7-day exchange on unused items</p>
        <p className="flex items-center gap-3"><Check className="size-4 text-plum-600" /> Cash on Delivery available</p>
      </div>

      {TRYON_ENABLED && tryOn && (
        <TryOnModal
          product={{ id: p.id, slug: p.slug, name: p.name, images: p.images, tryOnImageIndex: p.tryOnImageIndex }}
          alternatives={tryOnAlternatives}
          onClose={() => setTryOn(false)}
          onAddToCart={() => {
            if (!size) {
              setSizeError(true);
              toast("Select your size to add it to your bag");
              return;
            }
            add();
          }}
        />
      )}
    </div>
  );
}

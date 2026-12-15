"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { ShoppingBag, X } from "lucide-react";
import { useShop } from "@/components/providers/ShopProvider";
import { inr } from "@/lib/format";
import CartLines from "./CartLines";
import WhatsAppOrderButton from "./WhatsAppOrderButton";

export default function CartDrawer({ freeShippingThreshold }: { freeShippingThreshold: number; shippingFee?: number }) {
  const { cart, cartOpen, setCartOpen } = useShop();
  const path = usePathname();
  useEffect(() => setCartOpen(false), [path, setCartOpen]);
  useEffect(() => {
    document.body.style.overflow = cartOpen ? "hidden" : "";
  }, [cartOpen]);
  const subtotal = cart.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const gap = Math.max(0, freeShippingThreshold - subtotal);

  return (
    <div className={`fixed inset-0 z-[75] ${cartOpen ? "" : "pointer-events-none"}`} aria-hidden={!cartOpen}>
      <div className={`absolute inset-0 bg-plum-950/40 dark:bg-black/60 transition-opacity duration-300 ${cartOpen ? "opacity-100" : "opacity-0"}`} onClick={() => setCartOpen(false)} />
      <aside role="dialog" aria-label="Shopping bag" className={`absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-ivory shadow-2xl transition-transform duration-300 ${cartOpen ? "visible translate-x-0" : "invisible translate-x-full"}`}>
        <div className="flex items-center justify-between border-b border-lilac-100 px-6 py-5">
          <h2 className="font-display text-2xl font-semibold">Your Bag <span className="text-base text-plum-900/50">({cart.reduce((s, l) => s + l.qty, 0)})</span></h2>
          <button onClick={() => setCartOpen(false)} className="btn-ghost p-2" aria-label="Close bag"><X className="size-5" /></button>
        </div>
        {cart.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <ShoppingBag className="size-12 text-lilac-300" />
            <p className="font-display text-2xl">Your bag is empty</p>
            <Link href="/new-arrivals" className="btn-primary">Discover new arrivals</Link>
          </div>
        ) : (
          <>
            <div className="px-6 pt-4">
              <div className="rounded-xl bg-lilac-50 p-3 text-xs text-plum-800">
                {gap > 0 ? <>Add <b>{inr(gap)}</b> more for <b>FREE shipping</b></> : <>🎉 You&apos;ve unlocked <b>FREE shipping</b></>}
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-plum-600 transition-all" style={{ width: `${Math.min(100, (subtotal / freeShippingThreshold) * 100)}%` }} /></div>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-6">
              <CartLines compact />
            </div>
            <div className="space-y-3 border-t border-lilac-100 p-6">
              <div className="flex justify-between text-sm"><span>Subtotal</span><span className="font-semibold">{inr(subtotal)}</span></div>
              <p className="text-xs text-plum-900/50">Coupons, loyalty points & shipping calculated at checkout.</p>
              <Link href="/checkout" className="btn-primary w-full py-3.5">Checkout</Link>
              <div className="grid grid-cols-2 gap-2">
                <Link href="/cart" className="btn-outline py-2.5">View bag</Link>
                <WhatsAppOrderButton />
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

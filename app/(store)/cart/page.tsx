"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useShop } from "@/components/providers/ShopProvider";
import CartLines from "@/components/cart/CartLines";
import WhatsAppOrderButton from "@/components/cart/WhatsAppOrderButton";
import { inr } from "@/lib/format";

export default function CartPage() {
  const { cart } = useShop();
  const subtotal = cart.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const mrp = cart.reduce((s, l) => s + l.mrp * l.qty, 0);
  return (
    <div className="container-x py-10">
      <h1 className="section-title">Shopping Bag</h1>
      {cart.length === 0 ? (
        <div className="card mt-8 grid place-items-center gap-4 py-20 text-center">
          <ShoppingBag className="size-12 text-lilac-300" />
          <p className="font-display text-2xl">Your bag is empty</p>
          <div className="flex gap-3"><Link href="/ladies-wear" className="btn-primary">Shop Ladies</Link><Link href="/kids-wear" className="btn-outline">Shop Kids</Link></div>
        </div>
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
          <div className="card px-6"><CartLines /></div>
          <aside className="card h-fit space-y-4 p-6 lg:sticky lg:top-28">
            <h2 className="font-display text-2xl font-semibold">Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span>MRP total</span><span>{inr(mrp)}</span></div>
              {mrp > subtotal && <div className="flex justify-between text-green-700"><span>You save</span><span>− {inr(mrp - subtotal)}</span></div>}
              <div className="flex justify-between border-t border-lilac-100 pt-2 font-semibold"><span>Subtotal</span><span>{inr(subtotal)}</span></div>
            </div>
            <p className="text-xs text-plum-900/50">Apply coupons & loyalty points on the next step.</p>
            <Link href="/checkout" className="btn-primary w-full py-3.5">Proceed to checkout</Link>
            <WhatsAppOrderButton full />
            <p className="text-center text-xs text-plum-900/50">Prefer to chat? Send your bag to us on WhatsApp and we&apos;ll confirm your order.</p>
          </aside>
        </div>
      )}
    </div>
  );
}

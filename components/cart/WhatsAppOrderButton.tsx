"use client";

import { useEffect, useState } from "react";
import { useShop } from "@/components/providers/ShopProvider";
import { inr, waLink } from "@/lib/format";
import { WhatsAppIcon } from "@/components/layout/WhatsAppFloat";

/** Order enquiry via WhatsApp – lets customers order without completing online checkout. */
export default function WhatsAppOrderButton({ full = false }: { full?: boolean }) {
  const { cart } = useShop();
  const [number, setNumber] = useState("");
  useEffect(() => {
    fetch("/api/store-info").then((r) => r.json()).then((d) => setNumber(d.whatsapp ?? "")).catch(() => {});
  }, []);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const text =
    "Hi Aparna Collections! I'd like to order:\n" +
    cart.map((l) => `• ${l.name} – Size ${l.size}${l.color ? `, ${l.color}` : ""} × ${l.qty} (${inr(l.unitPrice * l.qty)})\n  ${origin}/product/${l.slug}`).join("\n") +
    `\n\nTotal: ${inr(cart.reduce((s, l) => s + l.unitPrice * l.qty, 0))}\nPlease confirm availability.`;
  return (
    <a href={waLink(number, text)} target="_blank" rel="noopener noreferrer" className={`btn-wa py-2.5 ${full ? "w-full" : ""}`}>
      <WhatsAppIcon className="size-4" /> {full ? "Order via WhatsApp" : "WhatsApp"}
    </a>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { quickPrice, quickStock } from "@/app/admin/actions";
import type { Product } from "@/lib/types";
import { productImage, totalStock } from "@/lib/format";
import { variantQty } from "@/lib/variants";

/** One product on the Inventory & Prices page: stock per colour + size (saves on leaving a box) and prices. */
export default function InventoryRow({ p }: { p: Product }) {
  const [pending, start] = useTransition();
  const [mrp, setMrp] = useState(String(p.price));
  const [selling, setSelling] = useState(String(p.sellingPrice ?? p.salePrice ?? p.price));
  const [discount, setDiscount] = useState(p.discountPrice ? String(p.discountPrice) : "");
  const [msg, setMsg] = useState("");
  const st = totalStock(p.stock);
  const colors = p.colors.length ? p.colors.map((c) => c.name) : [""];
  return (
    <li className="rounded-2xl border border-lilac-100 bg-white p-4">
      <div className="flex gap-3">
        <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-md bg-lilac-50"><Image src={productImage(p.images)} alt="" fill sizes="48px" className="object-cover" /></div>
        <div className="min-w-0 flex-1">
          <Link href={`/admin/products/${p.id}`} className="font-medium hover:text-plum-600">{p.name}</Link>
          <p className="text-xs text-plum-900/55"><span className="font-mono">{p.sku}</span>{p.status === "inactive" && " · Inactive"}</p>
          <p className={`text-xs font-medium ${st === 0 ? "text-red-600" : st <= 5 ? "text-amber-700" : "text-plum-900/60"}`}>Total stock: {st} pcs {pending && <Loader2 className="inline size-3 animate-spin" />}</p>
        </div>
      </div>
      <div className="mt-3 grid gap-4 lg:grid-cols-[1fr_auto]">
        <div className="space-y-2 overflow-x-auto">
          {colors.map((c) => (
            <div key={c} className="flex items-end gap-2">
              {c && <span className="w-24 shrink-0 truncate pb-2 text-xs font-medium" title={c}>{c}</span>}
              {p.sizes.map((s) => {
                const v = variantQty(p, c, s);
                return (
                  <label key={s} className="flex flex-col text-center text-[10px] text-plum-900/60">
                    {s}
                    <input
                      type="number"
                      min={0}
                      inputMode="numeric"
                      defaultValue={v}
                      aria-label={`${c} ${s} stock`}
                      onBlur={(e) => {
                        const n = Math.max(0, Math.floor(Number(e.target.value) || 0));
                        if (n !== v) start(() => quickStock(p.id, c, s, n));
                      }}
                      className={`input w-14 px-1 py-1.5 text-center text-sm ${v === 0 ? "border-red-200 bg-red-50" : ""}`}
                    />
                  </label>
                );
              })}
            </div>
          ))}
        </div>
        <div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-[10px] text-plum-900/60">Original (MRP)<input value={mrp} onChange={(e) => setMrp(e.target.value)} type="number" inputMode="numeric" className="input w-24 px-2 py-1.5 text-sm" /></label>
            <label className="text-[10px] text-plum-900/60">Selling<input value={selling} onChange={(e) => setSelling(e.target.value)} type="number" inputMode="numeric" className="input w-24 px-2 py-1.5 text-sm" /></label>
            <label className="text-[10px] text-plum-900/60">Discount<input value={discount} onChange={(e) => setDiscount(e.target.value)} type="number" inputMode="numeric" placeholder="—" className="input w-24 px-2 py-1.5 text-sm" /></label>
            <button
              type="button"
              disabled={pending}
              onClick={() => start(async () => { const r = await quickPrice(p.id, Number(mrp), selling ? Number(selling) : null, discount ? Number(discount) : null); setMsg(r.error ?? r.ok ?? ""); })}
              className="btn-outline px-3 py-1.5 text-xs"
            >
              Save prices
            </button>
          </div>
          {msg && <p className={`mt-1 text-xs ${msg === "Saved" ? "text-green-700" : "text-red-600"}`}>{msg}</p>}
        </div>
      </div>
    </li>
  );
}

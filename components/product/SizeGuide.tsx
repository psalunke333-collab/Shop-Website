"use client";

import { useState } from "react";
import { Ruler, X } from "lucide-react";
import { SIZE_GUIDE } from "@/lib/site";
import type { Audience } from "@/lib/types";

export function SizeGuideTable({ audience }: { audience: Audience }) {
  const g = SIZE_GUIDE[audience];
  return (
    <div className="overflow-x-auto rounded-xl border border-lilac-100">
      <table className="w-full text-sm">
        <thead className="bg-lilac-50 text-left text-xs uppercase tracking-wider text-plum-800">
          <tr>{g.headers.map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-lilac-100">
          {g.rows.map((r) => (
            <tr key={r[0]} className="hover:bg-lilac-50/50">
              {r.map((c, k) => <td key={k} className={`px-4 py-2.5 ${k === 0 ? "font-medium" : "text-plum-900/80"}`}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function SizeGuide({ audience }: { audience: Audience }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 text-xs font-medium text-plum-600 underline underline-offset-4">
        <Ruler className="size-3.5" /> Size guide
      </button>
      {open && (
        <div className="fixed inset-0 z-[85] grid place-items-center bg-plum-950/50 p-4 animate-fade-in dark:bg-black/60" role="dialog" aria-modal="true" aria-label="Size guide" onClick={() => setOpen(false)}>
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-ivory p-6 sm:p-8" onClick={(e) => e.stopPropagation()}>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-3xl font-semibold">Size Guide</h2>
              <button onClick={() => setOpen(false)} className="btn-ghost p-2" aria-label="Close"><X className="size-5" /></button>
            </div>
            <SizeGuideTable audience={audience} />
            <div className="mt-5 grid gap-3 text-sm text-plum-900/70 sm:grid-cols-3">
              {audience === "ladies" ? (
                <>
                  <p><b className="text-plum-900">Bust:</b> measure around the fullest part of your chest.</p>
                  <p><b className="text-plum-900">Waist:</b> measure around your natural waistline.</p>
                  <p><b className="text-plum-900">Hip:</b> measure around the fullest part of your hips.</p>
                </>
              ) : (
                <>
                  <p><b className="text-plum-900">Height:</b> stand straight against a wall, without shoes.</p>
                  <p><b className="text-plum-900">Chest:</b> around the fullest part, under the arms.</p>
                  <p><b className="text-plum-900">Tip:</b> between sizes? Choose the larger one.</p>
                </>
              )}
            </div>
            <p className="mt-4 text-xs text-plum-900/50">Measurements are body measurements in inches unless stated. Need help? Ask us on WhatsApp – we&apos;ll gladly help you pick.</p>
          </div>
        </div>
      )}
    </>
  );
}

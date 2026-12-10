"use client";

import { useState } from "react";

/**
 * Single-series column chart (one hue, no legend – the panel title names it).
 * Thin columns with a 4px rounded data-end on the baseline, 2px gaps, recessive grid,
 * per-column hover tooltip with hit targets wider than the mark.
 */
const fmtInr = (n: number) => (n >= 1000 ? `₹${Math.round(n / 1000)}k` : `₹${Math.round(n)}`);

export default function BarChart({ data, height = 220, ariaLabel }: { data: { label: string; value: number; sub?: string }[]; height?: number; ariaLabel: string }) {
  const format = fmtInr;
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const nice = niceMax(max);
  const ticks = [0, nice / 2, nice];
  const W = 100 / data.length;

  return (
    <figure aria-label={ariaLabel} className="relative">
      <div className="relative ml-12" style={{ height }}>
        {ticks.map((t) => (
          <div key={t} className="absolute inset-x-0 border-t border-lilac-100" style={{ bottom: `${(t / nice) * 100}%` }}>
            <span className="absolute -left-12 -translate-y-1/2 text-[10px] text-plum-900/50 tabular-nums">{format(t)}</span>
          </div>
        ))}
        <div className="absolute inset-0 flex items-end">
          {data.map((d, i) => (
            <div key={i} className="relative flex h-full items-end justify-center" style={{ width: `${W}%`, paddingInline: 1 }} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <div
                className={`w-full max-w-[18px] rounded-t-[4px] transition-colors ${hover === i ? "bg-plum-800" : "bg-[#6b3fa0]"}`}
                style={{ height: `${(d.value / nice) * 100}%`, minHeight: d.value > 0 ? 2 : 0 }}
              />
              {hover === i && (
                <div className="pointer-events-none absolute bottom-full z-10 mb-2 whitespace-nowrap rounded-lg bg-plum-950 px-3 py-2 text-xs text-white shadow-lg" style={{ bottom: `${(d.value / nice) * 100}%` }}>
                  <p className="font-medium">{d.label}</p>
                  <p className="tabular-nums">{format(d.value)}</p>
                  {d.sub && <p className="text-lilac-300">{d.sub}</p>}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="ml-12 mt-2 flex justify-between text-[10px] text-plum-900/50">
        <span>{data[0]?.label}</span>
        <span>{data[Math.floor(data.length / 2)]?.label}</span>
        <span>{data[data.length - 1]?.label}</span>
      </div>
    </figure>
  );
}

function niceMax(v: number) {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";

export interface FilterOptions {
  categories: { slug: string; name: string; count: number }[];
  sizes: string[];
  colors: { name: string; hex: string }[];
  priceMax: number;
  showCategories: boolean;
}

const SORTS = [
  ["popular", "Popularity"],
  ["new", "Newest first"],
  ["price-asc", "Price: Low to High"],
  ["price-desc", "Price: High to Low"],
  ["rating", "Top rated"],
  ["discount", "Biggest discount"],
];

const PRICES: [string, number | undefined, number | undefined][] = [
  ["Under ₹1,000", undefined, 999],
  ["₹1,000 – ₹2,000", 1000, 2000],
  ["₹2,000 – ₹4,000", 2000, 4000],
  ["Above ₹4,000", 4000, undefined],
];

export function SortSelect() {
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="hidden text-plum-900/60 sm:inline">Sort by</span>
      <select
        className="input w-auto rounded-full py-2 pr-8"
        value={sp.get("sort") ?? "popular"}
        onChange={(e) => {
          const p = new URLSearchParams(sp);
          p.set("sort", e.target.value);
          router.push(`${path}?${p}`, { scroll: false });
        }}
      >
        {SORTS.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </label>
  );
}

export default function Filters({ options }: { options: FilterOptions }) {
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const [open, setOpen] = useState(false);

  const getList = (k: string) => (sp.get(k) ? sp.get(k)!.split(",") : []);
  const push = (p: URLSearchParams) => router.push(`${path}${p.toString() ? `?${p}` : ""}`, { scroll: false });
  const toggle = (k: string, v: string) => {
    const p = new URLSearchParams(sp);
    const cur = getList(k);
    const next = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
    if (next.length) p.set(k, next.join(","));
    else p.delete(k);
    push(p);
  };
  const setFlag = (k: string, on: boolean) => {
    const p = new URLSearchParams(sp);
    if (on) p.set(k, "1");
    else p.delete(k);
    push(p);
  };
  const setPrice = (min?: number, max?: number) => {
    const p = new URLSearchParams(sp);
    const same = sp.get("min") === (min?.toString() ?? null) && sp.get("max") === (max?.toString() ?? null);
    p.delete("min");
    p.delete("max");
    if (!same) {
      if (min != null) p.set("min", String(min));
      if (max != null) p.set("max", String(max));
    }
    push(p);
  };
  const activeCount = ["category", "size", "color", "min", "max", "stock", "sale"].filter((k) => sp.get(k)).length;

  const body = (
    <div className="space-y-7">
      {options.showCategories && options.categories.length > 0 && (
        <Group title="Category">
          <div className="space-y-1.5">
            {options.categories.map((c) => (
              <Check key={c.slug} label={`${c.name}`} count={c.count} checked={getList("category").includes(c.slug)} onChange={() => toggle("category", c.slug)} />
            ))}
          </div>
        </Group>
      )}
      <Group title="Price">
        <div className="space-y-1.5">
          {PRICES.map(([l, min, max]) => (
            <Check key={l} label={l} radio checked={sp.get("min") === (min?.toString() ?? null) && sp.get("max") === (max?.toString() ?? null)} onChange={() => setPrice(min, max)} />
          ))}
        </div>
      </Group>
      <Group title="Size">
        <div className="flex flex-wrap gap-2">
          {options.sizes.map((s) => (
            <button key={s} onClick={() => toggle("size", s)} className={`chip ${getList("size").includes(s) ? "chip-active" : ""}`}>{s}</button>
          ))}
        </div>
      </Group>
      <Group title="Colour">
        <div className="flex flex-wrap gap-2">
          {options.colors.map((c) => {
            const on = getList("color").includes(c.name);
            return (
              <button key={c.name} onClick={() => toggle("color", c.name)} title={c.name} aria-label={c.name} aria-pressed={on} className={`flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-xs transition ${on ? "border-plum-800 bg-lilac-50" : "border-lilac-200 bg-white"}`}>
                <span className="size-4 rounded-full border border-black/10" style={{ background: c.hex }} />
                {c.name}
              </button>
            );
          })}
        </div>
      </Group>
      <Group title="Availability">
        <div className="space-y-1.5">
          <Check label="In stock only" checked={sp.get("stock") === "1"} onChange={() => setFlag("stock", sp.get("stock") !== "1")} />
          <Check label="On sale" checked={sp.get("sale") === "1"} onChange={() => setFlag("sale", sp.get("sale") !== "1")} />
        </div>
      </Group>
      {activeCount > 0 && (
        <button
          onClick={() => {
            const p = new URLSearchParams();
            if (sp.get("sort")) p.set("sort", sp.get("sort")!);
            if (sp.get("q")) p.set("q", sp.get("q")!);
            push(p);
          }}
          className="text-sm font-medium text-plum-600 underline underline-offset-4"
        >
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-outline px-4 py-2 lg:hidden">
        <SlidersHorizontal className="size-4" /> Filters {activeCount > 0 && `(${activeCount})`}
      </button>
      <aside className="hidden lg:block">{body}</aside>
      {open && (
        <div className="fixed inset-0 z-[65] lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-plum-950/40 dark:bg-black/60" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-ivory p-6 animate-fade-up">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold">Filters</h2>
              <button onClick={() => setOpen(false)} className="btn-ghost p-2" aria-label="Close filters"><X className="size-5" /></button>
            </div>
            {body}
            <button onClick={() => setOpen(false)} className="btn-primary mt-8 w-full">Show results</button>
          </div>
        </div>
      )}
    </>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-plum-900">{title}</h3>
      {children}
    </div>
  );
}

function Check({ label, count, checked, onChange, radio }: { label: string; count?: number; checked: boolean; onChange: () => void; radio?: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-plum-900/80 hover:text-plum-900">
      <input type="checkbox" checked={checked} onChange={onChange} className={`size-4 accent-plum-700 ${radio ? "rounded-full" : ""}`} />
      <span className="flex-1">{label}</span>
      {count != null && <span className="text-xs text-plum-900/40">{count}</span>}
    </label>
  );
}

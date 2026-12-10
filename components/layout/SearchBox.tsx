"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Clock, Search, X, TrendingUp } from "lucide-react";
import { useShop } from "@/components/providers/ShopProvider";
import { inr } from "@/lib/format";

type Suggestion = { slug: string; name: string; image: string; price: number; category: string };

const POPULAR = ["Kurtis", "Sarees", "Kurta sets", "Gowns", "Feeding kurti", "Kids party wear"];

export default function SearchBox({ onSubmit, autoFocus }: { onSubmit: (q: string) => void; autoFocus?: boolean }) {
  const { recentSearches, addRecentSearch, clearRecentSearches } = useShop();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Suggestion[]>([]);
  const [cats, setCats] = useState<{ name: string; href: string }[]>([]);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (q.trim().length < 2) {
      setItems([]);
      setCats([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d) => {
          setItems(d.products ?? []);
          setCats(d.categories ?? []);
        })
        .catch(() => {});
    }, 180);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const submit = (v: string) => {
    if (!v.trim()) return;
    addRecentSearch(v);
    setOpen(false);
    onSubmit(v.trim());
  };

  return (
    <div ref={wrap} className="relative">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit(q);
        }}
        className="relative"
      >
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-plum-600" />
        <input
          autoFocus={autoFocus}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => setOpen(true)}
          placeholder="Search kurtis, sarees, gowns, kids wear…"
          className="input rounded-full py-3 pl-11 pr-10"
          aria-label="Search products"
        />
        {q && (
          <button type="button" onClick={() => setQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-plum-900/50" aria-label="Clear search">
            <X className="size-4" />
          </button>
        )}
      </form>
      {open && (
        <div className="card absolute inset-x-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto p-4 shadow-2xl shadow-plum-900/10">
          {q.trim().length < 2 ? (
            <div className="space-y-4">
              {recentSearches.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="eyebrow">Recent searches</p>
                    <button onClick={clearRecentSearches} className="text-xs text-plum-600 hover:underline">Clear</button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((s) => (
                      <button key={s} onClick={() => submit(s)} className="chip"><Clock className="size-3" />{s}</button>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <p className="eyebrow mb-2">Popular</p>
                <div className="flex flex-wrap gap-2">
                  {POPULAR.map((s) => (
                    <button key={s} onClick={() => submit(s)} className="chip"><TrendingUp className="size-3" />{s}</button>
                  ))}
                </div>
              </div>
            </div>
          ) : items.length === 0 && cats.length === 0 ? (
            <p className="py-4 text-center text-sm text-plum-900/60">No matches yet – press Enter to search all products.</p>
          ) : (
            <div className="space-y-3">
              {cats.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {cats.map((c) => (
                    <Link key={c.href} href={c.href} onClick={() => setOpen(false)} className="chip">{c.name}</Link>
                  ))}
                </div>
              )}
              <ul className="divide-y divide-lilac-100">
                {items.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/product/${p.slug}`} onClick={() => { addRecentSearch(q); setOpen(false); }} className="flex items-center gap-3 py-2 hover:bg-lilac-50">
                      <div className="relative h-14 w-11 shrink-0 overflow-hidden rounded-md bg-lilac-50">
                        <Image src={p.image} alt="" fill sizes="44px" className="object-cover" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{p.name}</p>
                        <p className="text-xs text-plum-900/60">{p.category}</p>
                      </div>
                      <span className="text-sm font-medium text-plum-700">{p.price > 0 ? inr(p.price) : "Price on request"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <button onClick={() => submit(q)} className="w-full rounded-lg bg-lilac-50 py-2 text-sm font-medium text-plum-700 hover:bg-lilac-100">
                See all results for “{q}”
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

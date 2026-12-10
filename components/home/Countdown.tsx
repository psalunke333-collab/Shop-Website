"use client";

import { useEffect, useState } from "react";

export default function Countdown({ endsAt, compact = false, dark = false }: { endsAt: string; compact?: boolean; dark?: boolean }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, new Date(endsAt).getTime() - Date.now()));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [endsAt]);
  if (left === null) return <div className={compact ? "h-6" : "h-16"} />;
  if (left === 0) return <p className="text-sm font-medium">Offer ended</p>;
  const d = Math.floor(left / 86400000);
  const h = Math.floor((left / 3600000) % 24);
  const m = Math.floor((left / 60000) % 60);
  const s = Math.floor((left / 1000) % 60);
  const parts: [number, string][] = [[d, "Days"], [h, "Hrs"], [m, "Min"], [s, "Sec"]];
  if (compact) return <span className="font-mono text-sm tabular-nums">{d}d {String(h).padStart(2, "0")}:{String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}</span>;
  return (
    <div className="flex gap-2 sm:gap-3" role="timer" aria-label="Offer ends in">
      {parts.map(([v, l]) => (
        <div key={l} className={`min-w-14 rounded-xl px-2 py-2 text-center ${dark ? "bg-white/10 text-white backdrop-blur" : "bg-white text-plum-900 shadow-sm"}`}>
          <div className="font-display text-2xl font-semibold tabular-nums sm:text-3xl">{String(v).padStart(2, "0")}</div>
          <div className="text-[10px] uppercase tracking-widest opacity-70">{l}</div>
        </div>
      ))}
    </div>
  );
}

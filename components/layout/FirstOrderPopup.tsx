"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X, Gift, Copy, Check } from "lucide-react";
import { img } from "@/lib/site";

export default function FirstOrderPopup() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState("");
  const path = usePathname();

  useEffect(() => {
    if (localStorage.getItem("ac_popup_seen")) return;
    if (/^\/(checkout|login|register|account)/.test(path)) return;
    const t = setTimeout(() => setOpen(true), 7000);
    return () => clearTimeout(t);
  }, [path]);

  const close = () => {
    localStorage.setItem("ac_popup_seen", "1");
    setOpen(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    const r = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, source: "first-order-popup" }) });
    if (r.ok) setDone(true);
    else setErr((await r.json()).error ?? "Please enter a valid email.");
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-plum-950/50 p-4 backdrop-blur-sm dark:bg-black/60 animate-fade-in" role="dialog" aria-modal="true" aria-label="First order offer">
      <div className="relative grid w-full max-w-3xl overflow-hidden rounded-3xl bg-ivory shadow-2xl animate-fade-up md:grid-cols-2">
        <button onClick={close} className="absolute right-3 top-3 z-10 rounded-full bg-white/80 p-2 text-plum-900 hover:bg-white" aria-label="Close">
          <X className="size-4" />
        </button>
        <div className="relative hidden min-h-[420px] md:block">
          <Image src={img("1583391733956-3750e0ff4e8b", 800)} alt="" fill sizes="400px" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-plum-900/60 to-transparent" />
        </div>
        <div className="flex flex-col justify-center p-8 sm:p-10">
          <Gift className="size-8 text-gold" />
          <p className="eyebrow mt-4">Welcome to Aparna Collections</p>
          <h2 className="mt-2 font-display text-4xl font-semibold text-plum-900">Get 10% off your first order</h2>
          {!done ? (
            <form onSubmit={submit} className="mt-6 space-y-3">
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email address" className="input" aria-label="Email" />
              {err && <p className="text-xs text-red-600">{err}</p>}
              <button className="btn-primary w-full">Unlock my code</button>
              <p className="text-[11px] text-plum-900/50">By subscribing you agree to receive offers by email. Unsubscribe anytime.</p>
            </form>
          ) : (
            <div className="mt-6">
              <p className="text-sm text-plum-900/70">Use this code at checkout:</p>
              <button
                onClick={() => {
                  navigator.clipboard.writeText("WELCOME10");
                  setCopied(true);
                }}
                className="mt-2 flex w-full items-center justify-between rounded-xl border-2 border-dashed border-plum-500 bg-lilac-50 px-5 py-4 font-display text-2xl font-semibold tracking-widest text-plum-800"
              >
                WELCOME10 {copied ? <Check className="size-5" /> : <Copy className="size-5" />}
              </button>
              <button onClick={close} className="btn-primary mt-4 w-full">Start shopping</button>
            </div>
          )}
          <button onClick={close} className="mt-3 text-xs text-plum-900/50 underline">No thanks</button>
        </div>
      </div>
    </div>
  );
}

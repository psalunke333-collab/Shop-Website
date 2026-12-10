"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useShop } from "@/components/providers/ShopProvider";
import { img } from "@/lib/site";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const sp = useSearchParams();
  const next = sp.get("next");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : null;
  const { setUser } = useShop();
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "", referralCode: sp.get("ref") ?? "", birthday: "", consentEmail: true, consentWhatsapp: false });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const body = mode === "login" ? { email: f.email, password: f.password } : f;
    const r = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) return setErr(d.error);
    setUser(d.user);
    router.push(safeNext ?? (d.user.role === "admin" ? "/admin" : "/account"));
    router.refresh();
  };

  return (
    <div className="container-x grid gap-10 py-12 lg:grid-cols-2 lg:items-center">
      <div className="relative hidden aspect-[4/5] overflow-hidden rounded-3xl lg:block">
        <Image src={img(mode === "login" ? "1610030469983-98e550d6193c" : "1597983073493-88cd35cf93b0", 1000)} alt="" fill sizes="50vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-plum-950/70 to-transparent" />
        <p className="absolute bottom-10 left-10 right-10 font-display text-4xl italic text-white">Your Style, Your Elegance.</p>
      </div>
      <div className="mx-auto w-full max-w-md">
        <h1 className="section-title">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="mt-2 text-sm text-plum-900/60">
          {mode === "login" ? "Log in to track orders, save addresses and use loyalty points." : "Join for loyalty points, faster checkout, birthday offers & more."}
        </p>
        <form onSubmit={submit} className="mt-8 space-y-4">
          {mode === "register" && (
            <div><label className="label" htmlFor="r-name">Full name</label><input id="r-name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="input" autoComplete="name" /></div>
          )}
          <div><label className="label" htmlFor="r-email">Email</label><input id="r-email" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className="input" autoComplete="email" /></div>
          {mode === "register" && (
            <div><label className="label" htmlFor="r-phone">Mobile (optional)</label><input id="r-phone" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className="input" autoComplete="tel" placeholder="10-digit mobile" /></div>
          )}
          <div>
            <label className="label" htmlFor="r-pw">Password</label>
            <input id="r-pw" type="password" required minLength={mode === "register" ? 8 : 1} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} className="input" autoComplete={mode === "login" ? "current-password" : "new-password"} />
            {mode === "register" && <p className="mt-1 text-xs text-plum-900/50">At least 8 characters with a letter and a number.</p>}
          </div>
          {mode === "register" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label" htmlFor="r-bday">Birthday (optional)</label><input id="r-bday" type="date" value={f.birthday} onChange={(e) => setF({ ...f, birthday: e.target.value })} className="input" /></div>
                <div><label className="label" htmlFor="r-ref">Referral code (optional)</label><input id="r-ref" value={f.referralCode} onChange={(e) => setF({ ...f, referralCode: e.target.value.toUpperCase() })} className="input uppercase" /></div>
              </div>
              <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={f.consentEmail} onChange={(e) => setF({ ...f, consentEmail: e.target.checked })} className="mt-0.5 accent-plum-700" /> Email me new arrivals, offers & birthday surprises</label>
              <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={f.consentWhatsapp} onChange={(e) => setF({ ...f, consentWhatsapp: e.target.checked })} className="mt-0.5 accent-plum-700" /> Send me offers & cart reminders on WhatsApp</label>
            </>
          )}
          {err && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{err}</p>}
          <button disabled={busy} className="btn-primary w-full py-3.5">{busy && <Loader2 className="size-4 animate-spin" />}{mode === "login" ? "Log in" : "Create account"}</button>
        </form>
        <p className="mt-6 text-center text-sm text-plum-900/70">
          {mode === "login" ? <>New here? <Link href={`/register${safeNext ? `?next=${encodeURIComponent(safeNext)}` : ""}`} className="font-medium text-plum-700 underline">Create an account</Link></> : <>Already have an account? <Link href="/login" className="font-medium text-plum-700 underline">Log in</Link></>}
        </p>
        <p className="mt-2 text-center text-sm"><Link href="/checkout" className="text-plum-900/60 underline">or continue as guest</Link></p>
      </div>
    </div>
  );
}

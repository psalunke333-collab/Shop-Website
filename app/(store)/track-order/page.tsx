"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PackageSearch } from "lucide-react";

export default function TrackOrder() {
  const router = useRouter();
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [err, setErr] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    const r = await fetch(`/api/orders/track?number=${encodeURIComponent(number)}&phone=${encodeURIComponent(phone)}`);
    const d = await r.json();
    if (r.ok) router.push(d.href);
    else setErr(d.error);
  };
  return (
    <div className="container-x grid max-w-md place-items-center py-20">
      <PackageSearch className="size-12 text-plum-600" />
      <h1 className="section-title mt-4 text-center">Track your order</h1>
      <p className="mt-2 text-center text-sm text-plum-900/60">Enter your order number (e.g. AC-24015) and the mobile number used at checkout.</p>
      <form onSubmit={submit} className="mt-8 w-full space-y-4">
        <div><label className="label" htmlFor="t-n">Order number</label><input id="t-n" required value={number} onChange={(e) => setNumber(e.target.value.toUpperCase())} className="input" placeholder="AC-24015" /></div>
        <div><label className="label" htmlFor="t-p">Mobile number</label><input id="t-p" required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="input" placeholder="10-digit mobile" /></div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button className="btn-primary w-full">Track order</button>
      </form>
    </div>
  );
}

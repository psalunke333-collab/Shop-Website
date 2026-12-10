"use client";

import { useState } from "react";

export default function ContactForm() {
  const [f, setF] = useState({ name: "", email: "", phone: "", message: "" });
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [err, setErr] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    setErr("");
    const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    if (r.ok) setState("done");
    else {
      setErr((await r.json()).error);
      setState("idle");
    }
  };
  if (state === "done") return <p className="rounded-xl bg-green-50 p-4 text-sm text-green-800">Thank you! We&apos;ve received your message and will get back to you soon.</p>;
  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><label className="label" htmlFor="cf-n">Name</label><input id="cf-n" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="input" /></div>
      <div><label className="label" htmlFor="cf-e">Email</label><input id="cf-e" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className="input" /></div>
      <div><label className="label" htmlFor="cf-p">Phone</label><input id="cf-p" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className="input" /></div>
      <div className="sm:col-span-2"><label className="label" htmlFor="cf-m">Message</label><textarea id="cf-m" required rows={4} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} className="input" /></div>
      {err && <p className="text-sm text-red-600 sm:col-span-2">{err}</p>}
      <button disabled={state === "sending"} className="btn-primary sm:col-span-2">Send message</button>
    </form>
  );
}

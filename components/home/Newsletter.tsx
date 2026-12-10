"use client";

import { useState } from "react";

export default function Newsletter({ dark = false, source = "newsletter" }: { dark?: boolean; source?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("loading");
    const r = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, source }) });
    const d = await r.json();
    setState(r.ok ? "done" : "error");
    setMsg(r.ok ? "You're in! Watch your inbox for new arrivals & offers." : d.error ?? "Something went wrong.");
  };
  return (
    <form onSubmit={submit} className="w-full">
      <div className={`flex gap-2 rounded-full p-1.5 ${dark ? "bg-white/10" : "bg-white shadow-sm ring-1 ring-lilac-200"}`}>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          aria-label="Email address"
          className={`min-w-0 flex-1 bg-transparent px-4 text-sm outline-none ${dark ? "text-white placeholder:text-white/50" : "placeholder:text-plum-900/40"}`}
        />
        <button disabled={state === "loading"} className={`btn px-5 py-2.5 ${dark ? "bg-white text-plum-900 hover:bg-lilac-100" : "bg-plum-800 text-white hover:bg-plum-600"}`}>Subscribe</button>
      </div>
      {msg && <p className={`mt-2 px-4 text-xs ${state === "error" ? "text-red-400" : dark ? "text-lilac-200" : "text-plum-600"}`}>{msg}</p>}
    </form>
  );
}

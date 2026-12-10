"use client";

import { useActionState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Copy } from "lucide-react";
import { addAddress, removeAddress, setDefaultAddress, updateProfile } from "@/app/(store)/account/actions";
import { useShop } from "@/components/providers/ShopProvider";
import type { Address } from "@/lib/types";
import type { SafeUser } from "@/lib/auth";
import { WhatsAppIcon } from "@/components/layout/WhatsAppFloat";

type State = { ok?: string; error?: string } | null;

export function ProfileForm({ u }: { u: SafeUser }) {
  const [state, action, pending] = useActionState<State, FormData>(updateProfile, null);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div><label className="label" htmlFor="p-name">Name</label><input id="p-name" name="name" defaultValue={u.name} required className="input" /></div>
      <div><label className="label" htmlFor="p-phone">Mobile</label><input id="p-phone" name="phone" defaultValue={u.phone ?? ""} className="input" /></div>
      <div><label className="label" htmlFor="p-b">Birthday 🎂</label><input id="p-b" type="date" name="birthday" defaultValue={u.birthday ?? ""} className="input" /></div>
      <div><label className="label" htmlFor="p-a">Anniversary 💍</label><input id="p-a" type="date" name="anniversary" defaultValue={u.anniversary ?? ""} className="input" /></div>
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="consentEmail" defaultChecked={u.consent.email} className="accent-plum-700" /> Email me offers & new arrivals</label>
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="consentWhatsapp" defaultChecked={u.consent.whatsapp} className="accent-plum-700" /> WhatsApp me offers & cart reminders</label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button disabled={pending} className="btn-primary">Save profile</button>
        {state?.ok && <span className="text-sm text-green-700">{state.ok}</span>}
        {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
      </div>
    </form>
  );
}

export function AddressBook({ addresses }: { addresses: Address[] }) {
  const [state, action, pending] = useActionState<State, FormData>(addAddress, null);
  const [, start] = useTransition();
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {addresses.map((a) => (
          <div key={a.id} className="card p-4 text-sm">
            <p className="font-medium">{a.name} {a.isDefault && <span className="ml-1 rounded-full bg-lilac-100 px-2 py-0.5 text-[10px] text-plum-700">DEFAULT</span>}</p>
            <p className="text-plum-900/70">{a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} – {a.pincode} · {a.phone}</p>
            <div className="mt-2 flex gap-3 text-xs">
              {!a.isDefault && <button onClick={() => start(() => setDefaultAddress(a.id))} className="text-plum-700 underline">Make default</button>}
              <button onClick={() => start(() => removeAddress(a.id))} className="text-red-600 underline">Remove</button>
            </div>
          </div>
        ))}
      </div>
      <details className="card p-4">
        <summary className="cursor-pointer text-sm font-medium text-plum-700">+ Add a new address</summary>
        <form action={action} className="mt-4 grid gap-3 sm:grid-cols-2">
          {[["name", "Full name"], ["phone", "Phone"], ["line1", "House / street"], ["line2", "Area / landmark"], ["city", "City"], ["state", "State"], ["pincode", "PIN code"]].map(([n, l]) => (
            <div key={n}><label className="label" htmlFor={`ad-${n}`}>{l}</label><input id={`ad-${n}`} name={n} required={n !== "line2"} defaultValue={n === "city" ? "Pune" : n === "state" ? "Maharashtra" : ""} className="input" /></div>
          ))}
          <div className="flex items-center gap-3 sm:col-span-2">
            <button disabled={pending} className="btn-primary">Save address</button>
            {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
          </div>
        </form>
      </details>
    </div>
  );
}

export function ReferralBox({ code, origin }: { code: string; origin: string }) {
  const { toast } = useShop();
  const link = `${origin}/register?ref=${code}`;
  const text = `Shop beautiful ladies & kids wear at APARNA COLLECTIONS 💜 Sign up with my code ${code} and get 100 bonus points: ${link}`;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button onClick={() => { navigator.clipboard.writeText(code); toast("Referral code copied"); }} className="flex items-center gap-3 rounded-xl border-2 border-dashed border-plum-500 bg-lilac-50 px-5 py-3 font-display text-2xl font-semibold tracking-widest text-plum-800">{code} <Copy className="size-4" /></button>
      <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="btn-wa py-2.5"><WhatsAppIcon className="size-4" /> Share on WhatsApp</a>
    </div>
  );
}

export function LogoutButton() {
  const router = useRouter();
  const { setUser } = useShop();
  return (
    <button
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        setUser(null);
        router.push("/");
        router.refresh();
      }}
      className="btn-ghost"
    >
      <LogOut className="size-4" /> Log out
    </button>
  );
}

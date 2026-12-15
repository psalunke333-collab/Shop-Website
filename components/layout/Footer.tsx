import Link from "next/link";
import { MapPin, Phone, Mail, Clock, MessageCircle } from "lucide-react";
import { Facebook, Instagram } from "@/components/icons";
import Logo from "./Logo";
import Newsletter from "@/components/home/Newsletter";
import type { StoreSettings } from "@/lib/types";
import { INSTAGRAM_HANDLE, mapsSearchUrl } from "@/lib/site";
import { waLink } from "@/lib/format";

export default function Footer({ settings }: { settings: StoreSettings }) {
  const s = settings;
  return (
    <footer className="keep-light mt-24 bg-plum-950 text-lilac-100">
      <div className="border-b border-white/10">
        <div className="container-x grid items-center gap-6 py-12 md:grid-cols-2">
          <div>
            <p className="eyebrow text-lilac-300">Join the Aparna circle</p>
            <h2 className="mt-2 font-display text-3xl text-white sm:text-4xl">New arrivals & festive offers, first.</h2>
          </div>
          <Newsletter dark source="footer" />
        </div>
      </div>
      <div className="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo light small />
          <p className="text-sm leading-relaxed text-lilac-200/80">{s.tagline}</p>
          <div className="flex gap-2">
            <a href={s.instagram} target="_blank" rel="noopener noreferrer" aria-label={`Instagram ${INSTAGRAM_HANDLE}`} className="grid size-10 place-items-center rounded-full border border-white/15 transition hover:bg-white hover:text-plum-900">
              <Instagram className="size-4" />
            </a>
            {s.facebook ? (
              <a href={s.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="grid size-10 place-items-center rounded-full border border-white/15 transition hover:bg-white hover:text-plum-900">
                <Facebook className="size-4" />
              </a>
            ) : null}
            <a href={waLink(s.whatsapp, "Hi Aparna Collections! I'd like to know more.")} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="grid size-10 place-items-center rounded-full border border-white/15 transition hover:bg-white hover:text-plum-900">
              <MessageCircle className="size-4" />
            </a>
          </div>
        </div>
        <FooterCol title="Shop" links={[["Ladies Wear", "/ladies-wear"], ["Kids Wear", "/kids-wear"], ["New Arrivals", "/new-arrivals"], ["Offers", "/offers"], ["Wedding Collection", "/collections/wedding"], ["Navratri Collection", "/collections/navratri"]]} />
        <FooterCol title="Help" links={[["My Account", "/account"], ["Track Order", "/track-order"], ["Wishlist", "/wishlist"], ["Size Guide", "/size-guide"], ["Privacy Policy", "/privacy"], ["About Us", "/about"], ["Admin login", "/admin"]]} />
        <div className="space-y-3 text-sm">
          <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.25em] text-white">Visit the boutique</h3>
          <a href={mapsSearchUrl(s.address)} target="_blank" rel="noopener noreferrer" className="flex gap-3 text-lilac-200/80 hover:text-white">
            <MapPin className="mt-0.5 size-4 shrink-0" /> {s.address}
          </a>
          <p className="flex gap-3 text-lilac-200/80">
            <Phone className="mt-0.5 size-4 shrink-0" />
            {s.phone ? <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="hover:text-white">{s.phone}</a> : <span className="italic opacity-70">Phone number – update in Admin → Settings</span>}
          </p>
          <p className="flex gap-3 text-lilac-200/80">
            <Mail className="mt-0.5 size-4 shrink-0" />
            {s.email ? <a href={`mailto:${s.email}`} className="hover:text-white">{s.email}</a> : <span className="italic opacity-70">Email – update in Admin → Settings</span>}
          </p>
          <div className="flex gap-3 text-lilac-200/80">
            <Clock className="mt-0.5 size-4 shrink-0" />
            <div>
              {s.hours.map((h) => (
                <p key={h.day}>{h.day}: {h.time || <span className="italic opacity-70">timings to be updated</span>}</p>
              ))}
            </div>
          </div>
          <Link href="/contact" className="inline-block text-lilac-300 underline underline-offset-4 hover:text-white">Get directions →</Link>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-6 text-xs text-lilac-200/60 sm:flex-row">
          <p>© {new Date().getFullYear()} APARNA COLLECTIONS, Dhayari, Pune. All rights reserved.</p>
          <p>Secure payments · Cash on Delivery · Easy WhatsApp support</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h3 className="mb-4 font-sans text-xs font-semibold uppercase tracking-[0.25em] text-white">{title}</h3>
      <ul className="space-y-2.5 text-sm">
        {links.map(([l, h]) => (
          <li key={h}>
            <Link href={h} className="text-lilac-200/80 transition hover:text-white">{l}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

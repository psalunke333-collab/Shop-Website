"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Logo from "@/components/layout/Logo";
import { useState } from "react";
import { LayoutDashboard, Package, PackagePlus, FileSpreadsheet, Tags, ShoppingCart, Users, Image as ImageIcon, TicketPercent, Star, Megaphone, Settings, Boxes, ExternalLink, LogOut, Menu, X, Bot } from "lucide-react";

const LINKS = [
  ["/admin", "Dashboard", LayoutDashboard],
  ["/admin/products/new", "Add New Product", PackagePlus],
  ["/admin/products", "Manage Products", Package],
  ["/admin/products/bulk", "Bulk Upload (Excel)", FileSpreadsheet],
  ["/admin/orders", "Orders", ShoppingCart],
  ["/admin/inventory", "Inventory & Prices", Boxes],
  ["/admin/categories", "Categories", Tags],
  ["/admin/customers", "Customers", Users],
  ["/admin/banners", "Banners", ImageIcon],
  ["/admin/coupons", "Coupons", TicketPercent],
  ["/admin/reviews", "Reviews", Star],
  ["/admin/marketing", "Marketing", Megaphone],
  ["/admin/chatbot", "AI Assistant", Bot],
  ["/admin/settings", "Store Settings", Settings],
] as const;

export default function AdminNav({ name }: { name: string }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const nav = (
    <nav className="flex flex-col gap-1">
      {LINKS.map(([href, label, Icon]) => {
        // exact match for the dashboard and the product list, so "Add New Product" / "Bulk Upload" don't light up "Manage Products"
        const active = href === "/admin" || href === "/admin/products" ? path === href || (href === "/admin/products" && /^\/admin\/products\/(?!new$|bulk$)[^/]+$/.test(path)) : path.startsWith(href);
        return (
          <Link key={href} href={href} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${active ? "bg-white/15 font-medium text-white" : "text-lilac-200 hover:bg-white/10 hover:text-white"}`}>
            <Icon className="size-4" /> {label}
          </Link>
        );
      })}
    </nav>
  );
  const footer = (
    <div className="space-y-1 border-t border-white/10 pt-4 text-sm">
      <p className="px-3 pb-2 text-xs text-lilac-300">Signed in as {name}</p>
      <Link href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2 text-lilac-200 hover:bg-white/10"><ExternalLink className="size-4" /> View store</Link>
      <button onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); router.push("/admin/login?signedOut=1"); router.refresh(); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-lilac-200 hover:bg-white/10"><LogOut className="size-4" /> Log out</button>
    </div>
  );
  return (
    <>
      <div className="sticky top-0 z-40 flex items-center justify-between bg-plum-950 px-4 py-3 text-white lg:hidden">
        <Logo light compact href="/admin" />
        <button onClick={() => setOpen(true)} aria-label="Open admin menu"><Menu className="size-5" /></button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col gap-6 overflow-y-auto bg-plum-950 p-5">
            <button onClick={() => setOpen(false)} className="self-end text-white" aria-label="Close"><X className="size-5" /></button>
            {nav}
            {footer}
          </aside>
        </div>
      )}
      <aside className="sticky top-0 hidden h-screen flex-col gap-8 overflow-y-auto bg-plum-950 p-5 lg:flex">
        <div className="px-1 pt-2">
          <Logo light compact href="/admin" />
          <p className="mt-2 pl-12 text-[10px] tracking-[0.4em] text-lilac-300">ADMIN PANEL</p>
        </div>
        {nav}
        <div className="mt-auto">{footer}</div>
      </aside>
    </>
  );
}

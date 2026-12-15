"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Heart, Menu, Search, ShoppingBag, User, X, ChevronDown, LayoutDashboard } from "lucide-react";
import Logo from "./Logo";
import SearchBox from "./SearchBox";
import ThemeToggle from "./ThemeToggle";
import { useShop } from "@/components/providers/ShopProvider";

type Cat = { slug: string; name: string };

export default function Header({ announcement, ladies, kids }: { announcement: string; ladies: Cat[]; kids: Cat[] }) {
  const { cartCount, wishlist, user, setCartOpen } = useShop();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 10);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  if (pathname.startsWith("/admin")) return null;

  const nav: { label: string; href: string; mega?: Cat[]; base?: string }[] = [
    { label: "Home", href: "/" },
    { label: "Ladies Wear", href: "/ladies-wear", mega: ladies, base: "/ladies-wear" },
    { label: "Kids Wear", href: "/kids-wear", mega: kids, base: "/kids-wear" },
    { label: "New Arrivals", href: "/new-arrivals" },
    { label: "Offers", href: "/offers" },
    { label: "About Us", href: "/about" },
    { label: "Contact", href: "/contact" },
  ];

  return (
    <>
      {announcement && (
        <div className="keep-light bg-plum-900 text-white">
          <div className="container-x overflow-hidden py-2 text-center text-[11px] tracking-[0.15em] sm:text-xs">{announcement}</div>
        </div>
      )}
      <header className={`sticky top-0 z-50 border-b transition-all duration-300 ${scrolled ? "border-lilac-100 bg-white/90 shadow-sm backdrop-blur-lg" : "border-transparent bg-ivory"}`}>
        <div className="container-x flex h-16 items-center justify-between gap-2 sm:h-20 sm:gap-4">
          <button className="btn-ghost -ml-2 p-2 lg:hidden" aria-label="Open menu" onClick={() => setMobileOpen(true)}>
            <Menu className="size-5" />
          </button>
          <Logo />
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {nav.map((n) => {
              const active = n.href === "/" ? pathname === "/" : pathname.startsWith(n.href);
              return (
                <div key={n.href} className="group relative">
                  <Link
                    href={n.href}
                    className={`flex items-center gap-1 rounded-full px-3 py-2 text-[13px] font-medium tracking-wide transition hover:text-plum-600 ${active ? "text-plum-600" : "text-plum-900"}`}
                  >
                    {n.label}
                    {n.mega && <ChevronDown className="size-3.5 transition group-hover:rotate-180" />}
                  </Link>
                  {n.mega && (
                    <div className="invisible absolute left-1/2 top-full z-50 w-[520px] -translate-x-1/2 translate-y-2 pt-3 opacity-0 transition-all duration-300 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                      <div className="card grid grid-cols-2 gap-1 p-5 shadow-2xl shadow-plum-900/10">
                        <p className="eyebrow col-span-2 mb-2">Shop by category</p>
                        {n.mega.map((c) => (
                          <Link key={c.slug} href={`${n.base}/${c.slug}`} className="rounded-lg px-3 py-2 text-sm text-plum-900 transition hover:bg-lilac-50 hover:text-plum-600">
                            {c.name}
                          </Link>
                        ))}
                        <Link href={n.href} className="col-span-2 mt-2 rounded-lg bg-lilac-50 px-3 py-2.5 text-center text-sm font-medium text-plum-700 hover:bg-lilac-100">
                          View all {n.label} →
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
          <div className="flex items-center gap-0.5 sm:gap-1">
            <button className="btn-ghost p-2 sm:p-2.5" aria-label="Search" onClick={() => setSearchOpen((s) => !s)}>
              <Search className="size-5" />
            </button>
            {user?.role === "admin" && (
              <Link href="/admin" className="btn-ghost hidden p-2.5 sm:inline-flex" aria-label="Admin dashboard" title="Admin dashboard">
                <LayoutDashboard className="size-5" />
              </Link>
            )}
            <Link href={user ? "/account" : "/login"} className="btn-ghost hidden p-2.5 sm:inline-flex" aria-label={user ? "My account" : "Login or register"} title={user ? `Hi, ${user.name.split(" ")[0]}` : "Login / Register"}>
              <User className="size-5" />
            </Link>
            <Link href="/wishlist" className="btn-ghost relative p-2 sm:p-2.5" aria-label={`Wishlist (${wishlist.length})`}>
              <Heart className="size-5" />
              {wishlist.length > 0 && <Badge n={wishlist.length} />}
            </Link>
            <button className="btn-ghost relative p-2 sm:p-2.5" aria-label={`Cart (${cartCount})`} onClick={() => setCartOpen(true)}>
              <ShoppingBag className="size-5" />
              {cartCount > 0 && <Badge n={cartCount} />}
            </button>
            <ThemeToggle />
          </div>
        </div>
        {searchOpen && (
          <div className="animate-fade-in border-t border-lilac-100 bg-white">
            <div className="container-x py-4">
              <SearchBox autoFocus onSubmit={(q) => router.push(`/search?q=${encodeURIComponent(q)}`)} />
            </div>
          </div>
        )}
      </header>

      {/* Mobile drawer */}
      <div className={`fixed inset-0 z-[60] lg:hidden ${mobileOpen ? "" : "pointer-events-none"}`} aria-hidden={!mobileOpen}>
        <div className={`absolute inset-0 bg-plum-950/40 dark:bg-black/60 transition-opacity ${mobileOpen ? "opacity-100" : "opacity-0"}`} onClick={() => setMobileOpen(false)} />
        <aside className={`absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col overflow-y-auto bg-ivory shadow-2xl transition-transform duration-300 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex items-center justify-between border-b border-lilac-100 p-4">
            <Logo compact />
            <button className="btn-ghost p-2" aria-label="Close menu" onClick={() => setMobileOpen(false)}>
              <X className="size-5" />
            </button>
          </div>
          <div className="p-4">
            <SearchBox onSubmit={(q) => router.push(`/search?q=${encodeURIComponent(q)}`)} />
          </div>
          <nav className="flex flex-col px-2" aria-label="Mobile">
            {nav.map((n) =>
              n.mega ? (
                <details key={n.href} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg px-3 py-3 font-medium">
                    {n.label}
                    <ChevronDown className="size-4 transition group-open:rotate-180" />
                  </summary>
                  <div className="grid grid-cols-2 gap-1 px-3 pb-3">
                    <Link href={n.href} className="col-span-2 rounded-md bg-lilac-50 px-3 py-2 text-sm font-medium text-plum-700">All {n.label}</Link>
                    {n.mega.map((c) => (
                      <Link key={c.slug} href={`${n.base}/${c.slug}`} className="rounded-md px-3 py-2 text-sm text-plum-900/80 hover:bg-lilac-50">
                        {c.name}
                      </Link>
                    ))}
                  </div>
                </details>
              ) : (
                <Link key={n.href} href={n.href} className="rounded-lg px-3 py-3 font-medium hover:bg-lilac-50">
                  {n.label}
                </Link>
              ),
            )}
          </nav>
          <div className="mt-auto space-y-2 border-t border-lilac-100 p-4">
            <Link href={user ? "/account" : "/login"} className="btn-primary w-full">
              <User className="size-4" /> {user ? "My Account" : "Login / Register"}
            </Link>
            {user?.role === "admin" && (
              <Link href="/admin" className="btn-outline w-full">
                <LayoutDashboard className="size-4" /> Admin Dashboard
              </Link>
            )}
            <Link href="/track-order" className="btn-ghost w-full">Track Order</Link>
            {user?.role !== "admin" && (
              // store owner's way in: /admin opens the dashboard, or the admin login page when signed out
              <Link href="/admin" className="flex items-center justify-center gap-1.5 pt-1 text-xs text-plum-900/50 hover:text-plum-700" onClick={() => setMobileOpen(false)}>
                <LayoutDashboard className="size-3.5" /> Admin login
              </Link>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}

function Badge({ n }: { n: number }) {
  return (
    <span className="absolute right-0.5 top-0.5 grid min-w-[18px] place-items-center rounded-full bg-plum-600 px-1 text-[10px] font-semibold leading-[18px] text-white">
      {n > 99 ? "99+" : n}
    </span>
  );
}

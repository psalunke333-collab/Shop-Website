"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  size: string;
  color: string;
  qty: number;
  unitPrice: number;
  mrp: number;
  maxQty: number;
}

export interface SessionInfo {
  id: string;
  name: string;
  email: string;
  role: "customer" | "admin";
  loyaltyPoints: number;
}

interface Toast {
  id: number;
  text: string;
  href?: string;
}

interface ShopCtx {
  cart: CartItem[];
  cartCount: number;
  addToCart: (item: CartItem) => void;
  updateQty: (productId: string, size: string, color: string, qty: number) => void;
  removeFromCart: (productId: string, size: string, color: string) => void;
  clearCart: () => void;
  wishlist: string[];
  toggleWishlist: (productId: string, name?: string) => void;
  recentlyViewed: string[];
  addRecentlyViewed: (productId: string) => void;
  recentSearches: string[];
  addRecentSearch: (q: string) => void;
  clearRecentSearches: () => void;
  user: SessionInfo | null;
  setUser: (u: SessionInfo | null) => void;
  toast: (text: string, href?: string) => void;
  cartOpen: boolean;
  setCartOpen: (o: boolean) => void;
}

const Ctx = createContext<ShopCtx | null>(null);

function load<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function ShopProvider({ children, initialUser }: { children: React.ReactNode; initialUser: SessionInfo | null }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [user, setUser] = useState<SessionInfo | null>(initialUser);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const hydrated = useRef(false);

  useEffect(() => {
    setCart(load("ac_cart", []));
    setWishlist(load("ac_wishlist", []));
    setRecentlyViewed(load("ac_recent", []));
    setRecentSearches(load("ac_searches", []));
    hydrated.current = true;
  }, []);

  // merge server wishlist on login
  useEffect(() => {
    if (!user) return;
    fetch("/api/me/sync")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { wishlist: string[] } | null) => {
        if (d?.wishlist) setWishlist((w) => Array.from(new Set([...w, ...d.wishlist])));
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!hydrated.current) return;
    localStorage.setItem("ac_cart", JSON.stringify(cart));
    localStorage.setItem("ac_wishlist", JSON.stringify(wishlist));
    localStorage.setItem("ac_recent", JSON.stringify(recentlyViewed));
    localStorage.setItem("ac_searches", JSON.stringify(recentSearches));
  }, [cart, wishlist, recentlyViewed, recentSearches]);

  // sync cart + wishlist to the account (enables abandoned-cart reminders & cross-device wishlist)
  useEffect(() => {
    if (!hydrated.current || !user) return;
    const t = setTimeout(() => {
      fetch("/api/me/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wishlist, cart: cart.map(({ productId, size, color, qty }) => ({ productId, size, color, qty })) }),
      }).catch(() => {});
    }, 1200);
    return () => clearTimeout(t);
  }, [cart, wishlist, user]);

  const toast = useCallback((text: string, href?: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, href }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const addToCart = useCallback((item: CartItem) => {
    setCart((c) => {
      const i = c.findIndex((x) => x.productId === item.productId && x.size === item.size && x.color === item.color);
      if (i >= 0) {
        const next = [...c];
        next[i] = { ...next[i], qty: Math.min(next[i].qty + item.qty, item.maxQty) };
        return next;
      }
      return [...c, { ...item, qty: Math.min(item.qty, item.maxQty) }];
    });
  }, []);

  const updateQty = useCallback((productId: string, size: string, color: string, qty: number) => {
    setCart((c) =>
      c.map((x) => (x.productId === productId && x.size === size && x.color === color ? { ...x, qty: Math.max(1, Math.min(qty, x.maxQty)) } : x)),
    );
  }, []);

  const removeFromCart = useCallback((productId: string, size: string, color: string) => {
    setCart((c) => c.filter((x) => !(x.productId === productId && x.size === size && x.color === color)));
  }, []);

  const toggleWishlist = useCallback(
    (productId: string, name?: string) => {
      setWishlist((w) => {
        const has = w.includes(productId);
        toast(has ? "Removed from wishlist" : `${name ?? "Item"} added to wishlist`, has ? undefined : "/wishlist");
        return has ? w.filter((x) => x !== productId) : [productId, ...w];
      });
    },
    [toast],
  );

  const addRecentlyViewed = useCallback((id: string) => {
    setRecentlyViewed((r) => [id, ...r.filter((x) => x !== id)].slice(0, 12));
  }, []);

  const addRecentSearch = useCallback((q: string) => {
    const v = q.trim();
    if (!v) return;
    setRecentSearches((r) => [v, ...r.filter((x) => x.toLowerCase() !== v.toLowerCase())].slice(0, 8));
  }, []);

  const value = useMemo<ShopCtx>(
    () => ({
      cart, cartCount: cart.reduce((s, x) => s + x.qty, 0), addToCart, updateQty, removeFromCart, clearCart: () => setCart([]),
      wishlist, toggleWishlist, recentlyViewed, addRecentlyViewed, recentSearches, addRecentSearch,
      clearRecentSearches: () => setRecentSearches([]), user, setUser, toast, cartOpen, setCartOpen,
    }),
    [cart, addToCart, updateQty, removeFromCart, wishlist, toggleWishlist, recentlyViewed, addRecentlyViewed, recentSearches, addRecentSearch, user, toast, cartOpen],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto animate-fade-up rounded-full bg-plum-900 px-5 py-3 text-sm text-white shadow-xl">
            {t.text}
            {t.href && (
              <a href={t.href} className="ml-3 font-medium text-lilac-300 underline underline-offset-4">
                View
              </a>
            )}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useShop() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useShop must be used inside ShopProvider");
  return c;
}

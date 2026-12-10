"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { Clock, MapPin, MoreVertical, Navigation, Phone, RotateCcw, Send, ShoppingBag, Sparkles, Trash2, X } from "lucide-react";
import { useShop } from "@/components/providers/ShopProvider";
import { WhatsAppIcon } from "@/components/layout/WhatsAppFloat";
import ChatProductCard from "./ChatProductCard";
import { waLink } from "@/lib/format";
import { mapsDirectionsUrl } from "@/lib/site";
import { prefsToRemember, type ChatCard, type ChatPrefs, type ChatPublicConfig, type ChatResponse } from "@/lib/chatbot/shared";

interface UiMsg {
  id: string;
  role: "user" | "assistant" | "note";
  text: string;
  products?: ChatCard[];
  quickReplies?: string[];
  showContact?: boolean;
  showCheckout?: boolean;
  ask?: string;
}

const SESSION_KEY = "ac_chat_v1";
const REMEMBER_KEY = "ac_chat_remember";
const SAVED_KEY = "ac_chat_saved_prefs";
const uid = () => Math.random().toString(36).slice(2, 10);

function readJson<T>(store: Storage, key: string): T | null {
  try {
    const v = store.getItem(key);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}

/** **bold**, line breaks and links to pages of this website. */
function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(\/[^)\s]*\)|(?<![\w/])\/(?:size-guide|track-order|checkout|cart|wishlist|offers|new-arrivals|ladies-wear|kids-wear|contact)\b)/g);
  return (
    <>
      {parts.map((p, i) => {
        if (!p) return null;
        if (p.startsWith("**") && p.endsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
        const md = p.match(/^\[([^\]]+)\]\((\/[^)\s]*)\)$/);
        if (md) return <Link key={i} href={md[2]} className="font-medium underline">{md[1]}</Link>;
        if (/^\/[a-z-]+$/.test(p)) return <Link key={i} href={p} className="font-medium underline">{p.replace("/", "").replace(/-/g, " ")}</Link>;
        return <Fragment key={i}>{p.split("\n").map((line, j) => (j ? [<br key={j} />, line] : line))}</Fragment>;
      })}
    </>
  );
}

export default function ChatAssistant({ config }: { config: ChatPublicConfig }) {
  const path = usePathname();
  const { cart, setCartOpen } = useShop();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<UiMsg[]>([]);
  const [prefs, setPrefs] = useState<ChatPrefs>({});
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const greeting = useCallback((): { msg: UiMsg; prefs: ChatPrefs } => {
    const saved = localStorage.getItem(REMEMBER_KEY) === "1" ? readJson<ChatPrefs>(localStorage, SAVED_KEY) : null;
    const interest = saved ? [saved.style, saved.categoryName ?? (saved.audience === "kids" ? "kids' wear" : saved.audience === "ladies" ? "ladies' wear" : "")].filter(Boolean).join(" ") : "";
    if (saved && interest) {
      return {
        msg: { id: uid(), role: "assistant", text: `Welcome back! 😊 Would you like to explore more **${interest}** like last time?`, quickReplies: ["Yes, show me", "Something different", ...config.quickReplies.slice(0, 4)] },
        prefs: saved,
      };
    }
    return { msg: { id: uid(), role: "assistant", text: config.welcome, quickReplies: config.quickReplies }, prefs: {} };
  }, [config.welcome, config.quickReplies]);

  // restore this tab's conversation
  useEffect(() => {
    const s = readJson<{ sessionId?: string; msgs: UiMsg[]; prefs: ChatPrefs }>(sessionStorage, SESSION_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser storage after mount
    setRemember(localStorage.getItem(REMEMBER_KEY) === "1");
    if (s?.msgs?.length) {
      setMsgs(s.msgs);
      setPrefs(s.prefs ?? {});
      setSessionId(s.sessionId);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded && msgs.length) sessionStorage.setItem(SESSION_KEY, JSON.stringify({ sessionId, msgs: msgs.slice(-60), prefs }));
  }, [loaded, msgs, prefs, sessionId]);

  useEffect(() => {
    if (!open) return;
    if (msgs.length === 0) {
      const g = greeting();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- greet when the chat is first opened
      setMsgs([g.msg]);
      setPrefs(g.prefs);
    }
    setTimeout(() => inputRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, msgs.length, greeting]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy]);

  const send = async (raw: string) => {
    const text = raw.trim().slice(0, 600);
    if (!text || busy) return;
    const lastAsk = [...msgs].reverse().find((m) => m.role === "assistant")?.ask;
    const history = msgs
      .filter((m) => m.role !== "note")
      .slice(-16)
      .map((m) => ({ role: m.role as "user" | "assistant", text: m.text.slice(0, 2000), products: m.products?.map((p) => ({ id: p.id, name: p.name })) }));
    setMsgs((m) => [...m, { id: uid(), role: "user", text }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          message: text,
          history,
          prefs,
          page: path,
          lastAsk,
          cart: cart.slice(0, 30).map((c) => ({ name: c.name, size: c.size, color: c.color, qty: c.qty })),
        }),
      });
      const j = (await res.json().catch(() => ({}))) as Partial<ChatResponse> & { error?: string };
      if (!res.ok || !j.reply) {
        setMsgs((m) => [...m, { id: uid(), role: "assistant", text: j.error ?? "Sorry, I couldn't connect just now. Please try again, or contact the store directly.", showContact: true, quickReplies: ["Try again"] }]);
        return;
      }
      setSessionId(j.sessionId);
      const nextPrefs = j.prefs ?? prefs;
      setPrefs(nextPrefs);
      if (localStorage.getItem(REMEMBER_KEY) === "1") localStorage.setItem(SAVED_KEY, JSON.stringify(prefsToRemember(nextPrefs)));
      setMsgs((m) => [...m, { id: uid(), role: "assistant", text: j.reply!, products: j.products, quickReplies: j.quickReplies, showContact: j.showContact, showCheckout: j.showCheckout, ask: j.ask }]);
    } catch {
      setMsgs((m) => [...m, { id: uid(), role: "assistant", text: "Sorry, I couldn't connect just now. Please check your internet and try again.", quickReplies: ["Try again"], showContact: true }]);
    } finally {
      setBusy(false);
    }
  };

  const lastUserText = [...msgs].reverse().find((m) => m.role === "user")?.text;
  const onQuick = (q: string) => (q === "Try again" && lastUserText ? (setMsgs((m) => m.slice(0, -2)), send(lastUserText)) : send(q));

  const toggleRemember = () => {
    const next = !remember;
    setRemember(next);
    if (next) {
      localStorage.setItem(REMEMBER_KEY, "1");
      localStorage.setItem(SAVED_KEY, JSON.stringify(prefsToRemember(prefs)));
    } else {
      localStorage.removeItem(REMEMBER_KEY);
      localStorage.removeItem(SAVED_KEY);
    }
  };

  const clearSaved = () => {
    localStorage.removeItem(SAVED_KEY);
    localStorage.removeItem(REMEMBER_KEY);
    setRemember(false);
    setPrefs({});
    setMsgs((m) => [...m, { id: uid(), role: "note", text: "Your saved preferences have been cleared." }]);
    setMenu(false);
  };

  const restart = () => {
    sessionStorage.removeItem(SESSION_KEY);
    const g = greeting();
    setSessionId(undefined);
    setPrefs(g.prefs);
    setMsgs([g.msg]);
    setMenu(false);
  };

  const showStore = () => {
    setMsgs((m) => [...m, { id: uid(), role: "assistant", text: "Here's how to reach us – we'd love to help you personally! 😊", showContact: true }]);
    setMenu(false);
  };

  if (!config.enabled || path.startsWith("/checkout")) return null;

  const interestLine = [prefs.style, prefs.categoryName].filter(Boolean).join(" ");
  const waText = `Hi Aparna Collections! I was chatting with your website assistant${interestLine ? ` about ${interestLine}` : ""}. Could you help me?`;
  const lastAssistant = [...msgs].reverse().find((m) => m.role === "assistant");

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Open shopping assistant"
          className="group fixed bottom-[5.5rem] right-5 z-[56] flex items-center gap-2 rounded-full bg-plum-800 p-3.5 text-white shadow-xl shadow-plum-900/30 transition hover:scale-105 hover:pr-5"
        >
          <Sparkles className="size-6" />
          <span className="hidden max-w-0 overflow-hidden whitespace-nowrap text-sm font-medium transition-all duration-300 group-hover:max-w-48 sm:inline">Help me choose</span>
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-label="APARNA COLLECTIONS shopping assistant"
          className="fixed inset-0 z-[70] flex flex-col sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(700px,calc(100dvh-2.5rem))] sm:w-[410px] sm:overflow-hidden sm:rounded-3xl sm:border sm:border-lilac-100 sm:shadow-2xl"
          style={{ backgroundColor: "#fdfbff" }}
        >
          <header className="flex items-center gap-3 bg-gradient-to-r from-plum-900 to-plum-700 px-4 py-3 text-white">
            <span className="grid size-10 place-items-center rounded-full bg-white/15"><Sparkles className="size-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg font-semibold leading-tight">Shopping Assistant</p>
              <p className="truncate text-xs text-lilac-200">English · हिंदी · मराठी</p>
            </div>
            <div className="relative">
              <button onClick={() => setMenu((v) => !v)} aria-label="Chat options" aria-expanded={menu} className="rounded-full p-2 hover:bg-white/10"><MoreVertical className="size-5" /></button>
              {menu && (
                <div className="absolute right-0 top-11 z-10 w-64 rounded-2xl border border-lilac-100 bg-white p-2 text-sm text-plum-900 shadow-xl">
                  <label className="flex cursor-pointer items-start gap-2 rounded-xl px-3 py-2 hover:bg-lilac-50">
                    <input type="checkbox" checked={remember} onChange={toggleRemember} className="mt-0.5 accent-plum-700" />
                    <span>Remember my preferences on this device<span className="block text-xs text-plum-900/50">Style, colour, size and budget only – never details about your children.</span></span>
                  </label>
                  <button onClick={clearSaved} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-lilac-50"><Trash2 className="size-4" /> Clear saved preferences</button>
                  <button onClick={restart} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-lilac-50"><RotateCcw className="size-4" /> Start a new chat</button>
                  <button onClick={showStore} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-lilac-50"><Phone className="size-4" /> Talk to the store</button>
                </div>
              )}
            </div>
            <button onClick={() => { setOpen(false); setMenu(false); }} aria-label="Close assistant" className="rounded-full p-2 hover:bg-white/10"><X className="size-5" /></button>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-3 py-4" aria-live="polite" onClick={() => menu && setMenu(false)}>
            {msgs.map((m) => (
              <div key={m.id} className="space-y-2">
                {m.role === "note" ? (
                  <p className="mx-auto w-fit rounded-full bg-lilac-50 px-3 py-1 text-center text-xs text-plum-800"><RichText text={m.text} /></p>
                ) : (
                  <div className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                    <p className={`max-w-[85%] whitespace-pre-line break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.role === "user" ? "rounded-br-md bg-plum-800 text-white" : "rounded-bl-md border border-lilac-100 bg-white text-plum-950"}`}>
                      <RichText text={m.text} />
                    </p>
                  </div>
                )}
                {!!m.products?.length && (
                  <div className="-mx-3 flex snap-x gap-3 overflow-x-auto px-3 pb-2">
                    {m.products.map((c) => (
                      <ChatProductCard key={c.id} card={c} whatsapp={config.store.whatsapp} onSimilar={(name) => send(`Show me styles similar to ${name}`)} onAdded={(t) => setMsgs((x) => [...x, { id: uid(), role: "note", text: t, showCheckout: true }])} />
                    ))}
                  </div>
                )}
                {m.showContact && <StoreCard config={config} waText={waText} />}
                {m.showCheckout && (
                  <div className="flex justify-center gap-2">
                    <button onClick={() => { setOpen(false); setCartOpen(true); }} className="rounded-full border border-plum-800 px-4 py-1.5 text-xs font-medium text-plum-800 hover:bg-lilac-50"><ShoppingBag className="mr-1 inline size-3.5" /> View bag ({cart.reduce((n, c) => n + c.qty, 0)})</button>
                    <Link href="/checkout" onClick={() => setOpen(false)} className="rounded-full bg-plum-800 px-4 py-1.5 text-xs font-medium text-white hover:bg-plum-600">Checkout</Link>
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-lilac-100 bg-white px-4 py-3 w-fit" aria-label="Assistant is typing">
                {[0, 1, 2].map((i) => <span key={i} className="size-1.5 animate-bounce rounded-full bg-plum-400" style={{ animationDelay: `${i * 150}ms` }} />)}
              </div>
            )}
            {!busy && lastAssistant?.quickReplies?.length && msgs[msgs.length - 1]?.id === lastAssistant.id ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {lastAssistant.quickReplies.map((q) => (
                  <button key={q} onClick={() => onQuick(q)} className="rounded-full border border-plum-300 bg-white px-3 py-1.5 text-xs font-medium text-plum-800 transition hover:border-plum-800 hover:bg-plum-800 hover:text-white">{q}</button>
                ))}
              </div>
            ) : null}
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); send(input); }}
            className="border-t border-lilac-100 bg-white p-3"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
                rows={1}
                maxLength={600}
                placeholder="Type your message… (English, हिंदी, मराठी)"
                aria-label="Your message"
                className="max-h-28 min-h-11 flex-1 resize-none rounded-2xl border border-lilac-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-plum-500"
              />
              <button disabled={busy || !input.trim()} aria-label="Send" className="grid size-11 shrink-0 place-items-center rounded-full bg-plum-800 text-white transition hover:bg-plum-600 disabled:opacity-40"><Send className="size-4" /></button>
            </div>
            <p className="mt-2 text-center text-[10px] leading-snug text-plum-900/45">
              AI assistant – prices & stock are live from our store. Please don&apos;t share phone numbers or addresses here. <Link href="/privacy#assistant" className="underline">Privacy</Link>
            </p>
          </form>
        </section>
      )}
    </>
  );
}

function StoreCard({ config, waText }: { config: ChatPublicConfig; waText: string }) {
  const s = config.store;
  return (
    <div className="space-y-2.5 rounded-2xl border border-lilac-100 bg-white p-4 text-sm text-plum-950">
      <p className="font-display text-base font-semibold">{s.name}</p>
      <p className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-plum-600" /> {s.address}</p>
      <p className="flex gap-2">
        <Clock className="mt-0.5 size-4 shrink-0 text-plum-600" />
        <span>{s.hours.length ? s.hours.map((h) => <span key={h.day} className="block">{h.day}: {h.time}</span>) : "Please call to confirm today's timings."}</span>
      </p>
      <div className="grid grid-cols-2 gap-2 pt-1">
        <a href={waLink(s.whatsapp, waText)} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 rounded-full bg-[#25D366] py-2 text-xs font-medium text-white hover:brightness-95"><WhatsAppIcon className="size-4" /> WhatsApp</a>
        {s.phone ? (
          <a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`} className="flex items-center justify-center gap-1.5 rounded-full border border-plum-800 py-2 text-xs font-medium text-plum-800 hover:bg-lilac-50"><Phone className="size-3.5" /> Call {s.phone}</a>
        ) : (
          <Link href="/contact" className="flex items-center justify-center gap-1.5 rounded-full border border-plum-800 py-2 text-xs font-medium text-plum-800 hover:bg-lilac-50"><Phone className="size-3.5" /> Contact</Link>
        )}
        <a href={mapsDirectionsUrl(s.address)} target="_blank" rel="noopener noreferrer" className="col-span-2 flex items-center justify-center gap-1.5 rounded-full border border-lilac-200 py-2 text-xs font-medium text-plum-800 hover:bg-lilac-50"><Navigation className="size-3.5" /> Get directions on Google Maps</a>
      </div>
    </div>
  );
}

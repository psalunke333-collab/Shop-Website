/**
 * The guided part of the shopping assistant: the step-by-step questions
 * (Kids → boy/girl → age → occasion, Kurtis → type → size → colour, Sarees → occasion,
 * budget, offers, store contact). Taps on these quick replies are answered here,
 * instantly and without the AI, which keeps the AI free for typed questions.
 * Anything this file doesn't recognise returns null and goes to the AI.
 */
import type { Category } from "@/lib/types";
import type { ChatPrefs } from "./shared";
import type { SearchFilters } from "./search";

export type Ask = "ladies_category" | "gender" | "age" | "kids_occasion" | "kurti_type" | "size" | "color" | "saree_occasion" | "budget";

export interface GuideStep {
  reply: string;
  quickReplies: string[];
  prefs: ChatPrefs;
  ask?: Ask;
  /** show products for these preferences */
  show?: { intro: string; extra?: SearchFilters; after?: string[] };
  showContact?: boolean;
}

/* Words customers tap or type, mapped to search filters. */
const KURTI_TYPES: Record<string, Partial<SearchFilters>> = {
  "Cotton Kurtis": { categories: ["cotton-kurtis", "kurtis", "daily-wear"], keywords: "cotton" },
  "Office Wear": { categories: ["office-wear", "kurtis", "cotton-kurtis"], occasion: "office" },
  "Daily Wear": { categories: ["daily-wear", "kurtis", "cotton-kurtis"], occasion: "daily" },
  "Short Kurtis": { categories: ["short-tops", "kurtis"], keywords: "short" },
  "Party Wear": { categories: ["kurtis", "kurta-sets"], occasion: "party" },
  "Feeding Kurtis": { categories: ["feeding-kurtis"] },
  "Long Kurtis": { categories: ["kurtis", "kurta-sets"], keywords: "long anarkali" },
};
const KIDS_OCCASIONS: Record<string, Partial<SearchFilters>> = {
  "Casual Wear": { occasion: "casual" },
  "Party Wear": { categories: ["party-wear"], occasion: "party" },
  "Traditional Wear": { categories: ["kids-ethnic-wear"], occasion: "traditional" },
  "T-shirts and Shorts": { keywords: "t-shirt tee shorts polo" },
  "Shirt and Pant Sets": { categories: ["kids-sets"], keywords: "shirt pant set" },
  "Show All Collections": {},
};
const SAREE_OCCASIONS: Record<string, Partial<SearchFilters>> = {
  "Daily Wear": { occasion: "daily" },
  "Cotton Sarees": { keywords: "cotton" },
  "Festive Wear": { occasion: "festive" },
  "Party Wear": { occasion: "party" },
  "Traditional Sarees": { occasion: "traditional" },
  "Show All Sarees": {},
};
const BUDGETS: Record<string, [number | undefined, number | undefined]> = {
  "Below ₹500": [undefined, 500],
  "₹500–₹1,000": [500, 1000],
  "₹1,000–₹1,500": [1000, 1500],
  "₹1,500–₹2,500": [1500, 2500],
  "Above ₹2,500": [2500, undefined],
  "No Budget Preference": [undefined, undefined],
};
const LADY_SIZES = ["S", "M", "L", "XL", "XXL", "Free Size"];
const AGES = ["2–3 years", "4–5 years", "6–7 years", "8–9 years", "10–11 years", "12+ years"];
const AFTER_SHOW = ["Similar styles", "Talk to the store", "Start again"];

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu, "").replace(/[^a-z0-9₹+ ]/g, " ").replace(/\s+/g, " ").trim();
const pick = <T>(map: Record<string, T>, msg: string) => Object.keys(map).find((k) => norm(k) === norm(msg));

/** Search filters for what the shopper has told us so far. */
export function filtersFromPrefs(p: ChatPrefs, extra: Partial<SearchFilters> = {}): SearchFilters {
  const styleMap = p.category === "sarees" ? SAREE_OCCASIONS : p.audience === "kids" ? KIDS_OCCASIONS : p.category === "kurtis" ? KURTI_TYPES : {};
  const styleKey = p.style ? Object.keys(styleMap).find((k) => norm(k) === norm(p.style!)) : undefined;
  const style = styleKey ? styleMap[styleKey] : p.style ? { occasion: p.style } : {};
  const f: SearchFilters = {
    audience: p.audience,
    gender: p.gender,
    childAge: p.childAge,
    categories: p.category && !style.categories ? [p.category] : undefined,
    size: p.size,
    color: p.color && !/^any/i.test(p.color) ? p.color : undefined,
    minPrice: p.budgetMin,
    maxPrice: p.budgetMax,
    ...style,
    ...extra,
  };
  return f;
}

export function guide(message: string, prefsIn: ChatPrefs, lastAsk: string | undefined, ctx: { categories: Category[]; colourChoices: (p: ChatPrefs) => string[]; offers: string[] }): GuideStep | null {
  const m = norm(message);
  const prefs: ChatPrefs = { ...prefsIn };
  const showNow = (intro: string, extra?: SearchFilters, after = AFTER_SHOW): GuideStep => ({ reply: "", quickReplies: after, prefs, show: { intro, extra, after } });

  /* ── start / audience ── */
  if (["start again", "start over", "something different", "something else"].includes(m)) {
    return { reply: "Of course! 😊 Are you looking for something from our Ladies Collection or Kids Collection today?", quickReplies: ["Ladies Wear", "Kids Wear", "Sarees", "Kurtis", "New Arrivals", "Current Offers"], prefs: {} };
  }
  if (["ladies wear", "ladies", "ladies collection", "for me", "women"].includes(m)) {
    const ladies = ctx.categories.filter((c) => c.audience === "ladies");
    const top = ["kurtis", "sarees", "kurta-sets", "gowns", "co-ord-sets"].map((s) => ladies.find((c) => c.slug === s)?.name).filter((x): x is string => !!x);
    return { reply: "Lovely! 😊 What would you like to explore from our Ladies Collection?", quickReplies: [...top, "Show All"], prefs: { audience: "ladies" }, ask: "ladies_category" };
  }
  if (["kids wear", "kids", "kids collection", "for my kid", "for my child"].includes(m)) {
    return { reply: "Sure! 😊 I would love to help you find something lovely for your child. May I know whether you are shopping for a boy or a girl?", quickReplies: ["Boy", "Girl"], prefs: { audience: "kids" }, ask: "gender" };
  }

  /* ── kids ── */
  if ((lastAsk === "gender" || prefs.audience === "kids") && ["boy", "girl", "a boy", "a girl", "for a boy", "for a girl", "son", "daughter"].includes(m)) {
    prefs.audience = "kids";
    prefs.gender = /boy|son/.test(m) ? "boy" : "girl";
    if (prefs.childAge) return { reply: "Lovely! Are you looking for casual daily wear, party wear, traditional wear, or a complete clothing set?", quickReplies: Object.keys(KIDS_OCCASIONS), prefs, ask: "kids_occasion" };
    return { reply: "Wonderful! What is your child's age?", quickReplies: AGES, prefs, ask: "age" };
  }
  if (lastAsk === "age") {
    // "6", "6 years old", "6–7 years" (the dash becomes a space), "12+ years"
    const n = m.match(/^(\d{1,2})(?:\s*(?:to)?\s*\d{1,2})?\s*\+?\s*(?:y|yr|yrs|year|years|saal|varsh)?(?:\s*old)?$/);
    if (n && Number(n[1]) <= 16) {
      prefs.audience = "kids";
      prefs.childAge = Number(n[1]);
      const who = prefs.gender === "boy" ? "boy" : prefs.gender === "girl" ? "girl" : "child";
      const ageText = AGES.includes(message.trim()) ? message.trim().replace(" years", "-year-old") : `${prefs.childAge}-year-old`;
      if (prefs.style) return showNow(`Here are some lovely options for your ${who}! 😊`);
      return { reply: `Great! For a ${ageText} ${who}, we have several options to explore. Are you looking for casual daily wear, party wear, traditional wear, or a complete clothing set?`, quickReplies: Object.keys(KIDS_OCCASIONS), prefs, ask: "kids_occasion" };
    }
  }
  const kidsOcc = prefs.audience === "kids" ? pick(KIDS_OCCASIONS, message) : undefined;
  if (kidsOcc && (lastAsk === "kids_occasion" || prefs.gender || prefs.childAge)) {
    prefs.style = kidsOcc === "Show All Collections" ? undefined : kidsOcc;
    if (kidsOcc === "Show All Collections") delete prefs.category;
    return showNow("Here are some lovely options matching your preferences! 😊 Fit can vary by child, so please check our /size-guide or ask us for the right size. Which one would you like to explore?");
  }

  /* ── kurtis ── */
  if (["kurtis", "kurti", "kurtas"].includes(m)) {
    return { reply: "Absolutely! We have beautiful kurti collections at APARNA COLLECTIONS. 😊 What type of kurti are you looking for?", quickReplies: Object.keys(KURTI_TYPES), prefs: { ...keepBudget(prefs), audience: "ladies", category: "kurtis", categoryName: "Kurtis" }, ask: "kurti_type" };
  }
  const kurtiType = (lastAsk === "kurti_type" || prefs.category === "kurtis") ? pick(KURTI_TYPES, message) : undefined;
  if (kurtiType) {
    Object.assign(prefs, { audience: "ladies", category: "kurtis", categoryName: "Kurtis", style: kurtiType });
    if (prefs.size) return askColour(prefs, ctx);
    return { reply: "What size do you usually wear?", quickReplies: LADY_SIZES, prefs, ask: "size" };
  }

  /* ── sarees ── */
  if (["sarees", "saree", "sari", "saris"].includes(m)) {
    return { reply: "Of course! We have beautiful saree collections for different occasions. Are you looking for daily wear, festive wear, party wear, or traditional sarees?", quickReplies: Object.keys(SAREE_OCCASIONS), prefs: { ...keepBudget(prefs), audience: "ladies", category: "sarees", categoryName: "Sarees" }, ask: "saree_occasion" };
  }
  const sareeOcc = (lastAsk === "saree_occasion" || prefs.category === "sarees") ? pick(SAREE_OCCASIONS, message) : undefined;
  if (sareeOcc) {
    Object.assign(prefs, { audience: "ladies", category: "sarees", categoryName: "Sarees", style: sareeOcc === "Show All Sarees" ? undefined : sareeOcc });
    return showNow("Here are some beautiful sarees for you! 😊 Which one would you like to explore?");
  }

  /* ── size & colour ── */
  if (lastAsk === "size") {
    const size = LADY_SIZES.find((s) => norm(s) === m.replace(/^size /, "")) ?? (/^(any|any size|show all sizes)$/.test(m) ? "any" : undefined);
    if (size) {
      if (size === "any") delete prefs.size;
      else prefs.size = size;
      if (prefs.category === "kurtis" && !prefs.color) return askColour(prefs, ctx);
      return showNow("Here are some lovely options in your size! 😊 Which one would you like to explore?");
    }
  }
  if (lastAsk === "color") {
    const any = /^(any|any colour|any color|no preference)$/.test(m);
    const colour = any ? "any" : ctx.colourChoices(prefs).find((c) => norm(c) === m) ?? (/^[a-z]+( [a-z]+)?$/.test(m) && m.length <= 15 ? message.trim() : undefined);
    if (colour) {
      if (colour === "any") delete prefs.color;
      else prefs.color = colour;
      return showNow("Here are some lovely options matching your preferences! 😊 Which one would you like to explore?");
    }
  }

  /* ── other categories (Gowns, Kurta Sets, Girls' Dresses…) ── */
  const cat = ctx.categories.find((c) => norm(c.name) === m || norm(c.slug.replace(/-/g, " ")) === m);
  if (cat) {
    Object.assign(prefs, { audience: cat.audience, category: cat.slug, categoryName: cat.name });
    delete prefs.style;
    if (cat.audience === "kids") {
      if (!prefs.gender && !/girls|boys/.test(cat.slug)) return { reply: `Lovely choice! May I know whether you are shopping for a boy or a girl?`, quickReplies: ["Boy", "Girl"], prefs, ask: "gender" };
      if (/girls/.test(cat.slug)) prefs.gender = "girl";
      if (/boys/.test(cat.slug)) prefs.gender = "boy";
      if (!prefs.childAge) return { reply: "Wonderful! What is your child's age?", quickReplies: AGES, prefs, ask: "age" };
      return showNow(`Here are our ${cat.name} for you! 😊 Which one would you like to explore?`);
    }
    if (prefs.size) return showNow(`Here are our ${cat.name} in your size! 😊 Which one would you like to explore?`);
    return { reply: `Lovely choice! 😊 What size do you usually wear?`, quickReplies: [...LADY_SIZES, "Show all sizes"], prefs, ask: "size" };
  }
  if (m === "show all" && prefs.audience) {
    delete prefs.category;
    delete prefs.style;
    return showNow(`Here are some of our favourite ${prefs.audience === "kids" ? "kids' styles" : "styles"} right now! 😊 Tell me what you're looking for and I'll narrow it down.`);
  }

  /* ── new arrivals, offers, budget ── */
  if (["new arrivals", "new arrival", "whats new", "latest"].includes(m)) {
    return showNow("Here are our latest arrivals! ✨ Which one catches your eye?", { newOnly: true, categories: undefined, occasion: undefined, keywords: undefined });
  }
  if (["current offers", "offers", "offer", "discounts", "sale"].includes(m)) {
    const intro = ctx.offers.length ? `Here are our current offers 🎉\n${ctx.offers.map((o) => `• ${o}`).join("\n")}\n\nAnd these styles are at a special price right now:` : "Here are the styles at a special price right now 🎉";
    return showNow(intro, { onSaleOnly: true, categories: undefined, occasion: undefined, keywords: undefined }, ["Ladies Wear", "Kids Wear", "Set a budget", "Talk to the store"]);
  }
  if (["set a budget", "budget", "change budget"].includes(m)) {
    return { reply: "May I know your preferred budget so I can show you the best options?", quickReplies: Object.keys(BUDGETS), prefs, ask: "budget" };
  }
  const budget = pick(BUDGETS, message);
  if (budget) {
    const [lo, hi] = BUDGETS[budget];
    prefs.budgetMin = lo;
    prefs.budgetMax = hi;
    if (lo == null) delete prefs.budgetMin;
    if (hi == null) delete prefs.budgetMax;
    if (!prefs.audience) return { reply: "Thank you! Are you shopping from our Ladies Collection or Kids Collection?", quickReplies: ["Ladies Wear", "Kids Wear"], prefs };
    return showNow(budget === "No Budget Preference" ? "No problem! Here are some lovely options for you 😊" : `Here are the best options within ${budget} 😊 Which one would you like to explore?`);
  }

  /* ── people ── */
  if (["talk to the store", "talk to store", "talk to store representative", "whatsapp", "contact store", "store details", "visit the store"].includes(m)) {
    return { reply: "Of course! Our team would be happy to help you personally. 😊 You can WhatsApp or call us, or visit the boutique:", quickReplies: ["Ladies Wear", "Kids Wear"], prefs, showContact: true };
  }
  if (["yes show me", "yes", "show me"].includes(m) && prefs.audience && !lastAsk) {
    return showNow("Here you go! 😊 Which one would you like to explore?");
  }
  return null;
}

function keepBudget(p: ChatPrefs): ChatPrefs {
  return { ...(p.budgetMin != null ? { budgetMin: p.budgetMin } : {}), ...(p.budgetMax != null ? { budgetMax: p.budgetMax } : {}) };
}

function askColour(prefs: ChatPrefs, ctx: { colourChoices: (p: ChatPrefs) => string[] }): GuideStep {
  const colours = ctx.colourChoices(prefs).slice(0, 6);
  return { reply: "Do you have any preferred colour?", quickReplies: [...colours, "Any colour"], prefs, ask: "color" };
}

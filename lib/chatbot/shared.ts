/**
 * Types shared by the shopping-assistant widget (browser) and /api/chat (server).
 * Safe to import from client components.
 */
import type { ProductColor } from "@/lib/types";

/** What the assistant has learnt about the shopper in this conversation. */
export interface ChatPrefs {
  audience?: "ladies" | "kids";
  /** for kids wear */
  gender?: "boy" | "girl";
  /** for kids wear – used to find age-range sizes, never to guess a size */
  childAge?: number;
  /** subcategory slug, e.g. "kurtis" */
  category?: string;
  categoryName?: string;
  /** occasion or type, e.g. "cotton", "party wear", "daily wear" */
  style?: string;
  size?: string;
  color?: string;
  budgetMin?: number;
  budgetMax?: number;
}

/** A real product, as shown in the chat. Built on the server from the live database. */
export interface ChatCard {
  id: string;
  slug: string;
  name: string;
  sku: string;
  image: string;
  categoryName: string;
  price: number; // what the customer pays
  mrp: number;
  colors: ProductColor[];
  sizes: string[];
  /** pieces in stock, keyed "Colour|Size" ("" colour when the product has no colours) */
  stock: Record<string, number>;
  totalStock: number;
  /** no public price yet – the card offers a WhatsApp enquiry instead of Add to bag */
  priceOnRequest?: boolean;
}

export interface ChatHistoryItem {
  role: "user" | "assistant";
  text: string;
  /** products shown with an assistant message (id + name), so "the second one" makes sense */
  products?: { id: string; name: string }[];
}

export interface ChatRequest {
  sessionId?: string;
  history: ChatHistoryItem[];
  message: string;
  prefs: ChatPrefs;
  page?: string;
  cart?: { name: string; size: string; color: string; qty: number }[];
  /** the guided question the assistant asked last, e.g. "age" */
  lastAsk?: string;
}

export interface ChatResponse {
  sessionId: string;
  reply: string;
  quickReplies: string[];
  products: ChatCard[];
  prefs: ChatPrefs;
  showContact: boolean;
  showCheckout: boolean;
  /** the guided question this reply asks, sent back as lastAsk */
  ask?: string;
  error?: string;
}

/** Public part of the assistant settings, passed to the widget. */
export interface ChatPublicConfig {
  enabled: boolean;
  welcome: string;
  quickReplies: string[];
  store: {
    name: string;
    address: string;
    phone: string;
    whatsapp: string;
    hours: { day: string; time: string }[];
  };
}

/**
 * The part of the preferences kept on this device when the shopper ticks
 * "Remember my preferences". Details about children (age, boy/girl) are never kept.
 */
export function prefsToRemember(p: ChatPrefs): ChatPrefs {
  const keep: ChatPrefs = {};
  if (p.audience) keep.audience = p.audience;
  if (p.category) {
    keep.category = p.category;
    keep.categoryName = p.categoryName;
  }
  if (p.style) keep.style = p.style;
  if (p.color) keep.color = p.color;
  if (p.audience === "ladies" && p.size) keep.size = p.size;
  if (p.budgetMin != null) keep.budgetMin = p.budgetMin;
  if (p.budgetMax != null) keep.budgetMax = p.budgetMax;
  return keep;
}

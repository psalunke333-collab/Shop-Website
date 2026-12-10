import "server-only";
import { db } from "@/lib/db";
import type { ChatbotConfig } from "@/lib/types";
import type { ChatPublicConfig } from "./shared";

export const DEFAULT_WELCOME =
  "Namaste! Welcome to APARNA COLLECTIONS! 😊\n\nWe are happy to help you find something beautiful.\n\nAre you looking for something from our Ladies Collection or Kids Collection today?";

export const DEFAULT_QUICK_REPLIES = ["Ladies Wear", "Kids Wear", "Sarees", "Kurtis", "New Arrivals", "Current Offers"];

export function defaultChatbotConfig(): ChatbotConfig {
  return {
    id: "config",
    enabled: true,
    welcome: DEFAULT_WELCOME,
    quickReplies: DEFAULT_QUICK_REPLIES,
    faqs: [],
    promos: [],
    storeNotes: "",
    rules: { maxResults: 4, hideOutOfStock: true, priority: "best_match" },
    privacy: { saveConversations: true, retentionDays: 30 },
    updatedAt: new Date().toISOString(),
  };
}

/** The saved settings, with defaults filled in for anything missing. */
export async function getChatbotConfig(): Promise<ChatbotConfig> {
  const saved = await db.get("chatbot", "config");
  const d = defaultChatbotConfig();
  if (!saved) return d;
  return {
    ...d,
    ...saved,
    rules: { ...d.rules, ...saved.rules },
    privacy: { ...d.privacy, ...saved.privacy },
    quickReplies: saved.quickReplies?.length ? saved.quickReplies : d.quickReplies,
    welcome: saved.welcome?.trim() ? saved.welcome : d.welcome,
  };
}

export const aiConfigured = () => !!process.env.GROQ_API_KEY;

export async function getPublicChatConfig(): Promise<ChatPublicConfig> {
  const [c, s] = await Promise.all([getChatbotConfig(), db.get("settings", "store")]);
  return {
    enabled: c.enabled,
    welcome: c.welcome,
    quickReplies: c.quickReplies,
    store: {
      name: s?.storeName ?? "APARNA COLLECTIONS",
      address: s?.address ?? "",
      phone: s?.phone ?? "",
      whatsapp: s?.whatsapp ?? "",
      hours: (s?.hours ?? []).filter((h) => h.day && h.time),
    },
  };
}

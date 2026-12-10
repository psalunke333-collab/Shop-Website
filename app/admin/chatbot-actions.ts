"use server";

import { revalidatePath } from "next/cache";
import { db, newId } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getChatbotConfig } from "@/lib/chatbot/config";
import type { ChatbotConfig, ChatbotPriority } from "@/lib/types";

type Result = { ok?: string; error?: string } | null;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const lines = (v: string, max: number, len: number) =>
  v.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, max).map((l) => l.slice(0, len));

const PRIORITIES: ChatbotPriority[] = ["best_match", "new", "bestseller", "offers", "price_low"];

export async function saveChatbotSettings(_: Result, fd: FormData): Promise<Result> {
  await requireAdmin();
  const cur = await getChatbotConfig();

  const welcome = str(fd, "welcome");
  if (welcome.length > 600) return { error: "Please keep the welcome message under 600 characters." };
  const quickReplies = lines(str(fd, "quickReplies"), 8, 30);
  if (quickReplies.length < 2) return { error: "Add at least 2 quick reply buttons (one per line)." };

  const qs = fd.getAll("faqQ").map((v) => String(v).trim());
  const as = fd.getAll("faqA").map((v) => String(v).trim());
  const faqs: ChatbotConfig["faqs"] = [];
  for (let i = 0; i < qs.length; i++) {
    if (!qs[i] && !as[i]) continue;
    if (!qs[i] || !as[i]) return { error: `FAQ ${i + 1}: please fill in both the question and the answer (or clear both).` };
    faqs.push({ id: newId("f"), q: qs[i].slice(0, 200), a: as[i].slice(0, 800) });
  }
  if (faqs.length > 40) return { error: "You can add up to 40 FAQs." };

  const storeNotes = str(fd, "storeNotes");
  if (storeNotes.length > 2000) return { error: "Please keep the extra store information under 2000 characters." };

  const maxResults = Math.round(Number(str(fd, "maxResults")));
  const retentionDays = Math.round(Number(str(fd, "retentionDays")));
  const priority = str(fd, "priority") as ChatbotPriority;

  const next: ChatbotConfig = {
    ...cur,
    enabled: fd.get("enabled") === "on",
    welcome: welcome || cur.welcome,
    quickReplies,
    faqs,
    promos: lines(str(fd, "promos"), 10, 200),
    storeNotes,
    rules: {
      maxResults: Math.min(6, Math.max(1, maxResults || 4)),
      hideOutOfStock: fd.get("hideOutOfStock") === "on",
      priority: PRIORITIES.includes(priority) ? priority : "best_match",
    },
    privacy: {
      saveConversations: fd.get("saveConversations") === "on",
      retentionDays: Math.min(365, Math.max(1, retentionDays || 30)),
    },
    updatedAt: new Date().toISOString(),
  };
  await db.put("chatbot", next);
  revalidatePath("/", "layout");
  return { ok: next.enabled ? "Saved – the assistant is live on the website." : "Saved – the assistant is switched off." };
}

export async function deleteConversation(id: string) {
  await requireAdmin();
  await db.remove("chatSessions", id);
  for (const s of await db.find("chatSearches", (x) => x.sessionId === id)) await db.remove("chatSearches", s.id);
  revalidatePath("/admin/chatbot");
}

export async function deleteAllConversations() {
  await requireAdmin();
  for (const s of await db.all("chatSessions")) await db.remove("chatSessions", s.id);
  revalidatePath("/admin/chatbot");
}

export async function clearSearchReport() {
  await requireAdmin();
  for (const s of await db.all("chatSearches")) await db.remove("chatSearches", s.id);
  revalidatePath("/admin/chatbot");
}

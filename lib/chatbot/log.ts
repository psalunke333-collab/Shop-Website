import "server-only";
import { db, newId } from "@/lib/db";
import type { ChatbotConfig, ChatSession, ChatTurn } from "@/lib/types";

/** Removes phone numbers, emails and PIN-code-like numbers before anything is saved. */
export function redact(text: string) {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email removed]")
    .replace(/(?:\+?\d[\s-]?){10,14}/g, "[phone removed]")
    .replace(/\b\d{6}\b/g, "[number removed]")
    .slice(0, 1000);
}

const SESSION_ID = /^cs[a-f0-9]{16}$/;

const g = globalThis as unknown as { __acChatPurge?: number };

/** Deletes conversations and search logs older than the retention period (at most once an hour). */
async function purgeOld(cfg: ChatbotConfig) {
  if (g.__acChatPurge && Date.now() - g.__acChatPurge < 60 * 60 * 1000) return;
  g.__acChatPurge = Date.now();
  const cutoff = new Date(Date.now() - cfg.privacy.retentionDays * 86400000).toISOString();
  const [sessions, searches] = await Promise.all([db.all("chatSessions"), db.all("chatSearches")]);
  for (const s of sessions) if (s.updatedAt < cutoff) await db.remove("chatSessions", s.id);
  for (const s of searches) if (s.at < cutoff) await db.remove("chatSearches", s.id);
}

/** Returns a valid session id: the one sent by the browser if well-formed, else a new one. */
export function sessionIdFrom(raw: string | undefined) {
  return raw && SESSION_ID.test(raw) ? raw : newId("cs");
}

export async function saveTurns(cfg: ChatbotConfig, sessionId: string, turns: ChatTurn[], extra: { handoff: boolean; page?: string }) {
  if (!cfg.privacy.saveConversations) return;
  await purgeOld(cfg).catch(() => {});
  const now = new Date().toISOString();
  const cur = await db.get("chatSessions", sessionId);
  const clean = turns.map((t) => ({ ...t, text: redact(t.text) }));
  const next: ChatSession = cur
    ? { ...cur, updatedAt: now, turns: [...cur.turns, ...clean].slice(-200), handoff: cur.handoff || extra.handoff }
    : { id: sessionId, startedAt: now, updatedAt: now, turns: clean, handoff: extra.handoff, page: extra.page?.slice(0, 200) };
  await db.put("chatSessions", next);
}

export async function logSearch(cfg: ChatbotConfig, entry: { sessionId: string; query: string; summary: string; resultCount: number; relaxed: string[] }) {
  // The search summary ("Kids · Boy · Party Wear · Blue") is always kept for the reports.
  // The customer's own words are kept only when saving conversations is switched on.
  await purgeOld(cfg).catch(() => {});
  await db.put("chatSearches", {
    id: newId("q"),
    at: new Date().toISOString(),
    ...entry,
    sessionId: cfg.privacy.saveConversations ? entry.sessionId : "",
    query: cfg.privacy.saveConversations ? redact(entry.query).slice(0, 200) : "",
  });
}

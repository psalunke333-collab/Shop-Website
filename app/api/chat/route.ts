import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/auth";
import { clientIp, parseJson } from "@/lib/http";
import { getCategories } from "@/lib/data";
import { getChatbotConfig } from "@/lib/chatbot/config";
import { fallbackAssistant, guidedAssistant, runAssistant, type AssistantResult } from "@/lib/chatbot/engine";
import { logSearch, saveTurns, sessionIdFrom } from "@/lib/chatbot/log";
import { toCard } from "@/lib/chatbot/search";
import type { ChatResponse } from "@/lib/chatbot/shared";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({
  sessionId: z.string().max(40).optional(),
  message: z.string().trim().min(1, "Please type a message.").max(600, "Please keep your message under 600 characters."),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        text: z.string().max(2000),
        products: z.array(z.object({ id: z.string().max(40), name: z.string().max(160) })).max(8).optional(),
      }),
    )
    .max(40)
    .default([]),
  prefs: z.record(z.string(), z.unknown()).default({}),
  page: z.string().max(300).optional(),
  lastAsk: z.string().max(30).optional(),
  cart: z
    .array(z.object({ name: z.string().max(160), size: z.string().max(30), color: z.string().max(40), qty: z.number().int().min(1).max(99) }))
    .max(30)
    .optional(),
});

export async function POST(req: Request) {
  const cfg = await getChatbotConfig();
  if (!cfg.enabled) return NextResponse.json({ error: "The shopping assistant is not available right now." }, { status: 404 });

  const ip = clientIp(req);
  if (!rateLimit(`chat:${ip}`, 40, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "You're sending messages very quickly. Please wait a few minutes, or chat with us on WhatsApp." }, { status: 429 });
  }

  const parsed = await parseJson(req, Body);
  if ("error" in parsed) return parsed.error;
  const body = parsed.data;
  const sessionId = sessionIdFrom(body.sessionId);
  const request = { ...body, prefs: body.prefs as never };

  // Guided quick replies are answered instantly; typed messages go to the AI.
  let result: AssistantResult | null = await guidedAssistant(request, cfg);
  if (!result) try {
    result = await runAssistant(request, cfg);
  } catch (e) {
    if (!(e instanceof Error && e.message === "no-key")) console.error("[chat] AI unavailable, using simple matching:", e instanceof Error ? e.message : e);
    result = await fallbackAssistant(request, cfg);
  }

  const [products, categories] = await Promise.all([db.all("products"), getCategories()]);
  const cards = result.productIds.map((id) => products.find((p) => p.id === id)).filter((p) => !!p).map((p) => toCard(p, categories));

  // Logging must never break the chat.
  const now = new Date().toISOString();
  await Promise.all([
    saveTurns(
      cfg,
      sessionId,
      [
        { role: "user", text: body.message, at: now },
        { role: "assistant", text: result.reply, at: now, productIds: cards.map((c) => c.id) },
      ],
      { handoff: result.showContact, page: body.page },
    ),
    ...result.searches.map((s) => logSearch(cfg, { sessionId, ...s })),
  ]).catch((e) => console.error("[chat] could not save log:", e));

  const res: ChatResponse = {
    sessionId,
    reply: result.reply,
    quickReplies: result.quickReplies,
    products: cards,
    prefs: result.prefs,
    showContact: result.showContact,
    showCheckout: result.showCheckout,
    ask: result.ask,
  };
  return NextResponse.json(res);
}

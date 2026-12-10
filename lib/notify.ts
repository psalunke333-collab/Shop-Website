import "server-only";
import { db, newId } from "./db";
import type { OutboxMessage } from "./types";

/**
 * Notification service. Every message is recorded in the outbox (visible in Admin).
 * Email is sent through Resend when RESEND_API_KEY + EMAIL_FROM are set.
 * WhatsApp is sent through the WhatsApp Cloud API when WHATSAPP_CLOUD_TOKEN +
 * WHATSAPP_PHONE_NUMBER_ID are set. Note: Meta requires approved *templates* for
 * business-initiated marketing messages – adapt sendWhatsApp to your template names.
 * Callers must only notify customers who gave consent (transactional order updates excepted).
 */
async function record(m: Omit<OutboxMessage, "id" | "createdAt">) {
  await db.put("outbox", { ...m, id: newId("m"), createdAt: new Date().toISOString() });
}

/**
 * `logBody` replaces the body in the message log – used for secrets such as password-reset links,
 * which must never be stored in the database.
 */
export async function sendEmail(to: string, subject: string, text: string, opts: { logBody?: string } = {}) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const body = opts.logBody ?? text;
  if (!key || !from) return record({ channel: "email", to, subject, body, status: "skipped", reason: "Email provider not configured" });
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, text }),
    });
    await record({ channel: "email", to, subject, body, status: r.ok ? "sent" : "failed", reason: r.ok ? undefined : `HTTP ${r.status}` });
  } catch (e) {
    await record({ channel: "email", to, subject, body, status: "failed", reason: e instanceof Error ? e.message : "error" });
  }
}

export async function sendWhatsApp(toDigits: string, body: string) {
  const token = process.env.WHATSAPP_CLOUD_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const to = toDigits.replace(/\D/g, "");
  const normalised = to.length === 10 ? `91${to}` : to;
  if (!token || !phoneId) return record({ channel: "whatsapp", to: normalised, body, status: "skipped", reason: "WhatsApp Cloud API not configured" });
  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to: normalised, type: "text", text: { body } }),
    });
    await record({ channel: "whatsapp", to: normalised, body, status: r.ok ? "sent" : "failed", reason: r.ok ? undefined : `HTTP ${r.status}` });
  } catch (e) {
    await record({ channel: "whatsapp", to: normalised, body, status: "failed", reason: e instanceof Error ? e.message : "error" });
  }
}

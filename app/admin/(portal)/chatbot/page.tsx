import Link from "next/link";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { db } from "@/lib/db";
import { PageHead, Panel, Stat } from "@/components/admin/ui";
import SimpleForm from "@/components/admin/SimpleForm";
import FaqEditor from "@/components/admin/FaqEditor";
import { ActionButton, DeleteButton } from "@/components/admin/Buttons";
import { aiConfigured, getChatbotConfig } from "@/lib/chatbot/config";
import { clearSearchReport, deleteAllConversations, deleteConversation, saveChatbotSettings } from "@/app/admin/chatbot-actions";
import { formatDate } from "@/lib/format";

export const metadata = { title: "AI Shopping Assistant" };

const TABS = [
  ["settings", "Settings"],
  ["insights", "Customer insights"],
  ["conversations", "Conversations"],
] as const;

export default async function ChatbotAdmin({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab = "settings" } = await searchParams;
  const [cfg, settings] = await Promise.all([getChatbotConfig(), db.get("settings", "store")]);
  const ai = aiConfigured();

  return (
    <div className="space-y-6">
      <PageHead
        title="AI Shopping Assistant"
        sub="The chat helper on your website that asks customers what they want and recommends your real products."
        action={<Link href="/" target="_blank" className="btn-outline py-2 text-sm">Try it on the website</Link>}
      />

      <div className={`flex flex-wrap items-start gap-3 rounded-2xl border p-4 text-sm ${cfg.enabled && ai ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
        {cfg.enabled && ai ? <CheckCircle2 className="size-5 shrink-0" /> : <AlertTriangle className="size-5 shrink-0" />}
        <div className="space-y-1">
          <p className="font-medium">{!cfg.enabled ? "The assistant is switched OFF – customers don't see it." : ai ? "The assistant is ON and the AI is connected." : "The assistant is ON in simple mode."}</p>
          {!ai && <p>The AI key (<code>GROQ_API_KEY</code>) is missing, so the assistant can only match simple keywords. Add the key to the server settings to switch on full conversations.</p>}
        </div>
      </div>

      <nav className="flex gap-1 rounded-full border border-lilac-100 bg-white p-1 text-sm w-fit">
        {TABS.map(([k, label]) => (
          <Link key={k} href={`/admin/chatbot?tab=${k}`} className={`rounded-full px-4 py-1.5 ${tab === k ? "bg-plum-800 text-white" : "text-plum-800 hover:bg-lilac-50"}`}>{label}</Link>
        ))}
      </nav>

      {tab === "insights" ? <Insights /> : tab === "conversations" ? <Conversations saving={cfg.privacy.saveConversations} days={cfg.privacy.retentionDays} /> : (
        <SimpleForm action={saveChatbotSettings} submit="Save assistant settings" className="space-y-6">
          <Panel title="1. Switch on / off and welcome message">
            <label className="mb-4 flex items-center gap-3 text-sm font-medium">
              <input type="checkbox" name="enabled" defaultChecked={cfg.enabled} className="size-5 accent-plum-700" /> Show the shopping assistant on the website
            </label>
            <label className="block">
              <span className="label">Welcome message (first thing customers see)</span>
              <textarea name="welcome" defaultValue={cfg.welcome} rows={5} maxLength={600} className="input" />
            </label>
            <label className="mt-4 block">
              <span className="label">Quick reply buttons under the welcome (one per line, 2–8)</span>
              <textarea name="quickReplies" defaultValue={cfg.quickReplies.join("\n")} rows={6} className="input" />
            </label>
          </Panel>

          <Panel title="2. Offers & promotions">
            <p className="mb-2 text-xs text-plum-900/60">One offer per line. The assistant mentions these when customers ask about offers. Your active coupon codes are included automatically. Only write offers that are really running.</p>
            <textarea name="promos" defaultValue={cfg.promos.join("\n")} rows={4} placeholder={"e.g. Navratri special – 15% off all kurta sets till 12 October"} className="input" />
          </Panel>

          <Panel title="3. Frequently asked questions">
            <p className="mb-3 text-xs text-plum-900/60">The assistant answers with exactly these answers. Leave a row empty to remove it.</p>
            <FaqEditor initial={cfg.faqs} />
          </Panel>

          <Panel title="4. Store information">
            <div className="mb-4 rounded-xl bg-lilac-50 p-4 text-sm text-plum-900">
              <p className="font-medium">The assistant uses your Store Settings:</p>
              <p className="mt-1">📍 {settings?.address || "—"}</p>
              <p>📞 {settings?.phone || <em>phone not set</em>} · WhatsApp: {settings?.whatsapp || <em>not set</em>}</p>
              <p>🕒 {settings?.hours.filter((h) => h.time).map((h) => `${h.day}: ${h.time}`).join(" · ") || <em>timings not set – the assistant asks customers to call</em>}</p>
              <Link href="/admin/settings" className="mt-2 inline-block font-medium underline">Change these in Store Settings →</Link>
            </div>
            <label className="block">
              <span className="label">Anything else the assistant should know (optional)</span>
              <textarea name="storeNotes" defaultValue={cfg.storeNotes} rows={4} maxLength={2000} placeholder={"e.g. We offer free fall & pico for sarees bought in the store.\nParking is available in the DSK Vishwa complex."} className="input" />
            </label>
          </Panel>

          <Panel title="5. Product recommendation rules">
            <div className="grid gap-4 sm:grid-cols-3">
              <label>
                <span className="label">Products per reply</span>
                <select name="maxResults" defaultValue={String(cfg.rules.maxResults)} className="input">
                  {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
              <label className="sm:col-span-2">
                <span className="label">When several products match, show first</span>
                <select name="priority" defaultValue={cfg.rules.priority} className="input">
                  <option value="best_match">Best match for the customer</option>
                  <option value="new">New arrivals</option>
                  <option value="bestseller">Best sellers & trending</option>
                  <option value="offers">Biggest discounts</option>
                  <option value="price_low">Lowest price</option>
                </select>
              </label>
            </div>
            <label className="mt-4 flex items-center gap-2 text-sm">
              <input type="checkbox" name="hideOutOfStock" defaultChecked={cfg.rules.hideOutOfStock} className="accent-plum-700" /> Never recommend products that are completely out of stock
            </label>
          </Panel>

          <Panel title="6. Privacy">
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="saveConversations" defaultChecked={cfg.privacy.saveConversations} className="mt-1 accent-plum-700" />
              <span>Save conversations so I can read them<span className="block text-xs text-plum-900/55">Phone numbers, emails and PIN codes are removed before saving. Customers are told about this in the Privacy Policy. When this is off, only anonymous search summaries are kept for the reports.</span></span>
            </label>
            <label className="mt-4 block max-w-xs">
              <span className="label">Delete conversations automatically after (days)</span>
              <input name="retentionDays" type="number" min={1} max={365} defaultValue={cfg.privacy.retentionDays} className="input" />
            </label>
          </Panel>
        </SimpleForm>
      )}
    </div>
  );
}

async function Insights() {
  const since = new Date(Date.now() - 30 * 86400000).toISOString();
  const [searches, sessions] = await Promise.all([db.find("chatSearches", (s) => s.at >= since), db.find("chatSessions", (s) => s.updatedAt >= since)]);
  const group = (list: typeof searches) => {
    const m = new Map<string, { summary: string; count: number; found: number; sample: string }>();
    for (const s of list) {
      const g = m.get(s.summary) ?? { summary: s.summary, count: 0, found: 0, sample: "" };
      g.count++;
      if (s.resultCount > 0) g.found++;
      if (!g.sample && s.query) g.sample = s.query;
      m.set(s.summary, g);
    }
    return [...m.values()].sort((a, b) => b.count - a.count);
  };
  const popular = group(searches).slice(0, 15);
  const missing = group(searches.filter((s) => s.resultCount === 0)).slice(0, 15);
  const customerMsgs = sessions.reduce((n, s) => n + s.turns.filter((t) => t.role === "user").length, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="Conversations" value={String(sessions.length)} sub="last 30 days" />
        <Stat label="Customer messages" value={String(customerMsgs)} sub="last 30 days" />
        <Stat label="Wanted the store" value={String(sessions.filter((s) => s.handoff).length)} sub="shown WhatsApp / call" />
        <Stat label="Searches with no match" value={String(searches.filter((s) => s.resultCount === 0).length)} sub={`of ${searches.length} searches`} />
      </div>

      <Panel title="Searched for but not found – ideas for new stock">
        {missing.length ? (
          <ul className="divide-y divide-lilac-100 text-sm">
            {missing.map((g) => (
              <li key={g.summary} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5">
                <span><b>{g.summary}</b>{g.sample && <span className="block text-xs text-plum-900/55">Customer said: “{g.sample}”</span>}</span>
                <span className="text-xs text-plum-900/60">{g.count} time{g.count > 1 ? "s" : ""}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-plum-900/60">Nothing yet – every search found a matching product.</p>}
      </Panel>

      <Panel title="Most requested" action={searches.length ? <ActionButton action={clearSearchReport} confirmText="Clear the search report? Conversations are not affected.">Clear report</ActionButton> : null}>
        {popular.length ? (
          <ul className="divide-y divide-lilac-100 text-sm">
            {popular.map((g) => (
              <li key={g.summary} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5">
                <span className="font-medium">{g.summary}</span>
                <span className="text-xs text-plum-900/60">{g.count} search{g.count > 1 ? "es" : ""} · {g.found === g.count ? "always found" : `${g.count - g.found} not found`}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-plum-900/60">No searches yet. Insights appear as customers use the assistant.</p>}
      </Panel>
    </div>
  );
}

async function Conversations({ saving, days }: { saving: boolean; days: number }) {
  const sessions = (await db.all("chatSessions")).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 100);
  return (
    <Panel
      title={`Recent conversations (${sessions.length})`}
      action={sessions.length ? <DeleteButton action={deleteAllConversations} label="Delete ALL saved conversations? This cannot be undone." text="Delete all" /> : null}
    >
      <p className="mb-4 text-xs text-plum-900/60">
        {saving ? `Saved for ${days} days, then deleted automatically. Phone numbers and emails are removed. Please treat these as private customer information.` : "Saving conversations is switched off in Settings – new chats are not saved."}
      </p>
      {sessions.length ? (
        <ul className="divide-y divide-lilac-100">
          {sessions.map((s) => {
            const first = s.turns.find((t) => t.role === "user")?.text ?? "";
            const n = s.turns.filter((t) => t.role === "user").length;
            return (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <Link href={`/admin/chatbot/${s.id}`} className="min-w-0 flex-1 hover:text-plum-700">
                  <span className="block truncate font-medium">“{first.slice(0, 120)}”</span>
                  <span className="text-xs text-plum-900/55">{formatDate(s.updatedAt)} · {n} message{n === 1 ? "" : "s"}{s.handoff ? " · asked for the store" : ""}</span>
                </Link>
                <DeleteButton action={deleteConversation.bind(null, s.id)} label="Delete this conversation?" />
              </li>
            );
          })}
        </ul>
      ) : <p className="text-sm text-plum-900/60">No conversations saved yet.</p>}
    </Panel>
  );
}

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { PageHead, Panel } from "@/components/admin/ui";
import { DeleteButton } from "@/components/admin/Buttons";
import { deleteConversation } from "@/app/admin/chatbot-actions";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Conversation" };

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await db.get("chatSessions", id);
  if (!s) notFound();
  const products = await db.all("products");
  const name = (pid: string) => products.find((p) => p.id === pid);

  async function remove() {
    "use server";
    await deleteConversation(id);
    redirect("/admin/chatbot?tab=conversations");
  }

  return (
    <div className="space-y-6">
      <PageHead
        title="Conversation"
        sub={`Started ${formatDate(s.startedAt)} · last message ${formatDate(s.updatedAt)}${s.page ? ` · opened on ${s.page}` : ""}`}
        action={<div className="flex items-center gap-4"><Link href="/admin/chatbot?tab=conversations" className="text-sm underline">← All conversations</Link><DeleteButton action={remove} label="Delete this conversation?" /></div>}
      />
      <Panel>
        <p className="mb-4 text-xs text-plum-900/55">Private customer conversation. Phone numbers and emails were removed before saving.</p>
        <div className="space-y-3">
          {s.turns.map((t, i) => (
            <div key={i} className={`flex ${t.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${t.role === "user" ? "bg-plum-800 text-white" : "border border-lilac-100 bg-lilac-50/50 text-plum-950"}`}>
                <p className="whitespace-pre-line">{t.text}</p>
                {!!t.productIds?.length && (
                  <p className="mt-2 border-t border-lilac-200 pt-2 text-xs">
                    Showed:{" "}
                    {t.productIds.map((pid, k) => {
                      const p = name(pid);
                      return <span key={pid}>{k > 0 && ", "}{p ? <Link href={`/admin/products/${p.id}`} className="underline">{p.name}</Link> : "deleted product"}</span>;
                    })}
                  </p>
                )}
                <p className={`mt-1 text-[10px] ${t.role === "user" ? "text-white/60" : "text-plum-900/40"}`}>{t.role === "user" ? "Customer" : "Assistant"} · {new Date(t.at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" })}</p>
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

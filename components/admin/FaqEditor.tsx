"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { ChatbotFaq } from "@/lib/types";

/** Question + answer rows for the shopping assistant. Submitted as faqQ / faqA lists. */
export default function FaqEditor({ initial }: { initial: ChatbotFaq[] }) {
  const [rows, setRows] = useState(() => (initial.length ? initial : [{ id: "new0", q: "", a: "" }]).map((f) => ({ key: f.id, q: f.q, a: f.a })));
  return (
    <div className="space-y-3">
      {rows.map((r, i) => (
        <div key={r.key} className="grid gap-2 rounded-xl border border-lilac-100 p-3 sm:grid-cols-[1fr_1.4fr_auto]">
          <input name="faqQ" defaultValue={r.q} maxLength={200} placeholder="Question, e.g. Do you do alterations?" className="input" aria-label={`Question ${i + 1}`} />
          <textarea name="faqA" defaultValue={r.a} maxLength={800} rows={2} placeholder="Answer, e.g. Yes, basic alterations are free for purchases from our boutique." className="input" aria-label={`Answer ${i + 1}`} />
          <button type="button" onClick={() => setRows((x) => x.filter((y) => y.key !== r.key))} className="self-start rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label={`Remove question ${i + 1}`}>
            <Trash2 className="size-4" />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => setRows((x) => [...x, { key: `new${Date.now()}`, q: "", a: "" }])} className="btn-outline py-2 text-xs">
        <Plus className="size-4" /> Add a question
      </button>
    </div>
  );
}

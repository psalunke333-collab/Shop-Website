"use client";

import { useTransition } from "react";

export function DeleteButton({ action, label, text = "Delete" }: { action: () => Promise<unknown>; label: string; text?: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (confirm(label))
          start(async () => {
            const r = (await action()) as { error?: string } | undefined;
            if (r?.error) alert(r.error);
          });
      }}
      className="text-xs text-red-600 underline disabled:opacity-50"
    >
      {pending ? "…" : text}
    </button>
  );
}

export function ActionButton({ action, children, className = "text-xs text-plum-700 underline", confirmText }: { action: () => Promise<unknown>; children: React.ReactNode; className?: string; confirmText?: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (confirmText && !confirm(confirmText)) return;
        start(async () => {
          const r = (await action()) as { error?: string; ok?: string } | undefined;
          if (r?.error) alert(r.error);
          else if (r?.ok) alert(r.ok);
        });
      }}
      className={`${className} disabled:opacity-50`}
    >
      {pending ? "…" : children}
    </button>
  );
}

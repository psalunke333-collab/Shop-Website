"use client";

import { startTransition, useActionState } from "react";
import { FormMsg } from "./ui";

type R = { ok?: string; error?: string } | null;

/** Generic wrapper so server-rendered admin forms get pending state + messages. */
export default function SimpleForm({ action, children, submit = "Save", className = "" }: { action: (s: R, fd: FormData) => Promise<R>; children: React.ReactNode; submit?: string; className?: string }) {
  const [state, act, pending] = useActionState(action, null);
  return (
    <form
      // submit manually so React doesn't clear the fields after saving (it does that for `action={…}` forms)
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => act(fd));
      }}
      className={className}
    >
      {children}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button disabled={pending} className="btn-primary py-2.5">{pending ? "Saving…" : submit}</button>
        <FormMsg state={state} />
      </div>
    </form>
  );
}

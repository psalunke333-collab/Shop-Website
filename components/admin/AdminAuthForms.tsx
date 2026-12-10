"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { adminLogin, requestPasswordReset, resetPassword } from "@/app/admin/auth-actions";

type Result = { ok?: string; error?: string } | null;

function Msg({ state }: { state: Result }) {
  if (!state) return null;
  return state.error ? (
    <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>
  ) : (
    <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{state.ok}</p>
  );
}

function PasswordInput({ id, name, label, autoComplete, hint }: { id: string; name: string; label: string; autoComplete: string; hint?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="relative">
        <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-plum-900/40" />
        <input id={id} name={name} type={show ? "text" : "password"} required autoComplete={autoComplete} className="input pl-10 pr-11" />
        <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-plum-900/50" aria-label={show ? "Hide password" : "Show password"}>
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {hint && <p className="mt-1 text-xs text-plum-900/50">{hint}</p>}
    </div>
  );
}

/** Controlled, so the email stays filled in after a failed attempt (React resets uncontrolled form fields after an action). */
function EmailInput() {
  const [email, setEmail] = useState("");
  return (
    <div>
      <label className="label" htmlFor="a-email">Email</label>
      <div className="relative">
        <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-plum-900/40" />
        <input id="a-email" name="email" type="email" required autoComplete="username" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input pl-10" />
      </div>
    </div>
  );
}

export function AdminLoginForm({ next, notice }: { next: string; notice?: string }) {
  const [state, action, pending] = useActionState(adminLogin, null);
  return (
    <form action={action} className="space-y-4">
      <div>
        <h1 className="font-display text-3xl font-semibold text-plum-950">Admin Login</h1>
        <p className="mt-1 text-sm text-plum-900/60">Sign in to add and manage your products.</p>
      </div>
      {notice && !state && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
      <input type="hidden" name="next" value={next} />
      <EmailInput />
      <PasswordInput id="a-pw" name="password" label="Password" autoComplete="current-password" />
      <Msg state={state} />
      <button disabled={pending} className="btn-primary w-full py-3.5">{pending && <Loader2 className="size-4 animate-spin" />} Log in</button>
      <p className="text-center text-sm"><Link href="/admin/forgot-password" className="font-medium text-plum-700 underline">Forgot password?</Link></p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, null);
  return (
    <form action={action} className="space-y-4">
      <div>
        <h1 className="font-display text-3xl font-semibold text-plum-950">Forgot password?</h1>
        <p className="mt-1 text-sm text-plum-900/60">Enter your admin email address. We&apos;ll email you a link to choose a new password.</p>
      </div>
      {state?.ok ? <Msg state={state} /> : (
        <>
          <EmailInput />
          <Msg state={state} />
          <button disabled={pending} className="btn-primary w-full py-3.5">{pending && <Loader2 className="size-4 animate-spin" />} Email me a reset link</button>
        </>
      )}
      <p className="text-center text-sm"><Link href="/admin/login" className="font-medium text-plum-700 underline">Back to login</Link></p>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPassword, null);
  return (
    <form action={action} className="space-y-4">
      <div>
        <h1 className="font-display text-3xl font-semibold text-plum-950">Choose a new password</h1>
        <p className="mt-1 text-sm text-plum-900/60">You&apos;ll be signed out on every other device.</p>
      </div>
      <input type="hidden" name="token" value={token} />
      <PasswordInput id="r-pw" name="password" label="New password" autoComplete="new-password" hint="At least 10 characters, with letters and numbers." />
      <PasswordInput id="r-pw2" name="confirm" label="Type it again" autoComplete="new-password" />
      <Msg state={state} />
      <button disabled={pending} className="btn-primary w-full py-3.5">{pending && <Loader2 className="size-4 animate-spin" />} Save new password</button>
    </form>
  );
}

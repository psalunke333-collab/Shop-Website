import type { Metadata } from "next";
import Link from "next/link";
import { resetLinkIsValid } from "@/app/admin/auth-actions";
import { ResetPasswordForm } from "@/components/admin/AdminAuthForms";

export const metadata: Metadata = { title: "Reset Password", referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const token = (await searchParams).token ?? "";
  if (!(await resetLinkIsValid(token))) {
    return (
      <div className="space-y-4">
        <h1 className="font-display text-3xl font-semibold text-plum-950">Link expired</h1>
        <p className="text-sm text-plum-900/70">This password reset link has expired or has already been used. Links work once, for 30 minutes.</p>
        <Link href="/admin/forgot-password" className="btn-primary w-full py-3.5">Send a new link</Link>
      </div>
    );
  }
  return <ResetPasswordForm token={token} />;
}

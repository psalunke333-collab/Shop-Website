import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { AdminLoginForm } from "@/components/admin/AdminAuthForms";

export const metadata: Metadata = { title: "Admin Login" };

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const next = sp.next && sp.next.startsWith("/admin") && !sp.next.includes("//") ? sp.next : "/admin";
  const user = await currentUser();
  if (user?.role === "admin") redirect(next);
  const notice = sp.reset ? "Password changed. Log in with your new password." : sp.signedOut ? "You have been logged out." : undefined;
  return <AdminLoginForm next={next} notice={notice} />;
}

import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import AdminNav from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin | APARNA COLLECTIONS" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="min-h-screen bg-[#f6f3fa] lg:grid lg:grid-cols-[250px_1fr]">
      <AdminNav name={admin.name} />
      <div className="min-w-0 px-4 py-6 sm:px-8 lg:py-8">{children}</div>
    </div>
  );
}

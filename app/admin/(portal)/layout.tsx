import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import AdminNav from "@/components/admin/AdminNav";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin | APARNA COLLECTIONS" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="min-h-screen bg-[#f6f3fa] lg:grid lg:grid-cols-[250px_1fr]">
      <AdminNav name={admin.name} />
      <div className="min-w-0 px-4 py-6 sm:px-8 lg:py-8">
        {!process.env.DATABASE_URL && (
          // only on a computer running the local test copy – the live site always has DATABASE_URL
          <div role="note" className="mb-5 rounded-xl border-2 border-amber-400 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            <b>⚠ TEST COPY on this computer.</b> Changes here do <b>not</b> go to the live website. To update the real shop, use{" "}
            <a href="https://aparna-collections.netlify.app/admin" className="font-semibold underline">aparna-collections.netlify.app/admin</a>.
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

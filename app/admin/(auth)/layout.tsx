import type { Metadata } from "next";
import Logo from "@/components/layout/Logo";

export const metadata: Metadata = { title: { default: "Admin Login", template: "%s · Admin | APARNA COLLECTIONS" }, robots: { index: false, follow: false } };

/** Layout for the admin sign-in pages (login, forgot password, reset password). */
export default function AdminAuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-plum-950 via-plum-900 to-plum-700 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Logo light small href="/" />
        </div>
        <div className="rounded-3xl bg-white p-6 shadow-2xl sm:p-8">{children}</div>
        <p className="mt-6 text-center text-xs text-lilac-200/80">Admin portal · for the store owner and authorised staff only</p>
      </div>
    </main>
  );
}

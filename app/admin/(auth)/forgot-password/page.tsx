import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/admin/AdminAuthForms";

export const metadata: Metadata = { title: "Forgot Password" };

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}

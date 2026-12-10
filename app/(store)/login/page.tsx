import type { Metadata } from "next";
import { Suspense } from "react";
import AuthForm from "@/components/account/AuthForm";

export const metadata: Metadata = { title: "Login", robots: { index: false } };

export default function LoginPage() {
  return <Suspense><AuthForm mode="login" /></Suspense>;
}

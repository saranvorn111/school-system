import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { getT } from "@/lib/i18n/server";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = { title: "Forgot password" };

export default async function ForgotPasswordPage() {
  const t = await getT();
  return (
    <AuthShell title={t("forgot.title")} subtitle={t("forgot.subtitle")}>
      <ForgotPasswordForm />
    </AuthShell>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { homePathFor } from "@/lib/auth/authz";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getT } from "@/lib/i18n/server";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const user = await getCurrentUser();
  if (user) redirect(homePathFor(user));
  const { next } = await searchParams;
  const t = await getT();

  return (
    <AuthShell title={t("login.title")} subtitle={t("login.subtitle")}>
      <LoginForm next={typeof next === "string" ? next : undefined} />
    </AuthShell>
  );
}

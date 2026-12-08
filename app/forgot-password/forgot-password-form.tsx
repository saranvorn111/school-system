"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircleIcon, ArrowLeftIcon, MailCheckIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type * as z from "zod";
import { TextField } from "@/components/form-fields";
import { useT } from "@/components/i18n-provider";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { api, ApiClientError } from "@/lib/api/client";
import { forgotPasswordSchema } from "@/lib/validation/auth";

type Values = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordForm() {
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const form = useForm<Values>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { identifier: "" } });

  async function onSubmit(values: Values) {
    setError(null);
    try {
      await api("/api/auth/forgot-password", { method: "POST", body: values });
      setSent(true);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : t("login.networkError"));
    }
  }

  const back = (
    <Link href="/login" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
      <ArrowLeftIcon className="size-4" />
      {t("forgot.backToLogin")}
    </Link>
  );

  if (sent) {
    return (
      <div className="space-y-6">
        <Alert>
          <MailCheckIcon />
          <AlertTitle>{t("forgot.sentTitle")}</AlertTitle>
          <AlertDescription>{t("forgot.sentText")}</AlertDescription>
        </Alert>
        {back}
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <TextField form={form} name="identifier" label={t("login.identifier")} autoComplete="username" autoFocus />
        {error && (
          <Alert variant="destructive">
            <AlertCircleIcon />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? t("forgot.sending") : t("forgot.submit")}
        </Button>
        {back}
      </FieldGroup>
    </form>
  );
}

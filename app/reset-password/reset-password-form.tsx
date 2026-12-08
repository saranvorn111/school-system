"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircleIcon, CircleCheckIcon } from "lucide-react";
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
import { resetPasswordSchema } from "@/lib/validation/auth";

type Values = z.infer<typeof resetPasswordSchema>;

export function ResetPasswordForm({ token }: { token: string }) {
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token, newPassword: "", confirmPassword: "" },
  });

  async function onSubmit(values: Values) {
    setError(null);
    try {
      await api("/api/auth/reset-password", { method: "POST", body: values });
      setDone(true);
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : t("login.networkError"));
    }
  }

  if (!token) {
    return (
      <div className="space-y-6">
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertDescription>{t("reset.missingToken")}</AlertDescription>
        </Alert>
        <Button asChild className="w-full">
          <Link href="/forgot-password">{t("reset.requestNew")}</Link>
        </Button>
      </div>
    );
  }

  if (done) {
    return (
      <div className="space-y-6">
        <Alert>
          <CircleCheckIcon />
          <AlertTitle>{t("reset.doneTitle")}</AlertTitle>
          <AlertDescription>{t("reset.doneText")}</AlertDescription>
        </Alert>
        <Button asChild className="w-full">
          <Link href="/login">{t("login.submit")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <TextField
          form={form}
          name="newPassword"
          label={t("reset.newPassword")}
          description={t("reset.rules")}
          type="password"
          autoComplete="new-password"
          autoFocus
        />
        <TextField form={form} name="confirmPassword" label={t("reset.confirmPassword")} type="password" autoComplete="new-password" />
        {error && (
          <Alert variant="destructive">
            <AlertCircleIcon />
            <AlertDescription>
              {error}{" "}
              <Link href="/forgot-password" className="font-medium underline">
                {t("reset.requestNew")}
              </Link>
            </AlertDescription>
          </Alert>
        )}
        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? t("reset.saving") : t("reset.submit")}
        </Button>
      </FieldGroup>
    </form>
  );
}

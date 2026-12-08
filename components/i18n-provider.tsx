"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { api } from "@/lib/api/client";
import { translate, type Locale, type TranslationKey } from "@/lib/i18n/dictionaries";

type I18n = { locale: Locale; setLocale: (locale: Locale) => Promise<void>; t: (key: TranslationKey) => string };

const I18nContext = createContext<I18n | null>(null);

/**
 * Holds the current language. The first value comes from the server (read from
 * the cookie), so the page is already in the right language when it loads.
 */
export function I18nProvider({ initialLocale, children }: { initialLocale: Locale; children: ReactNode }) {
  const [locale, setLocaleState] = useState(initialLocale);
  const router = useRouter();

  const setLocale = useCallback(
    async (next: Locale) => {
      // Switch the text immediately, then let the server save the choice as an
      // httpOnly cookie (page JavaScript can't write that cookie itself).
      document.documentElement.lang = next;
      setLocaleState(next);
      await api("/api/preferences", { method: "POST", body: { locale: next } }).catch(() => {});
      router.refresh(); // re-render server components (e.g. the login page) in the new language
    },
    [router],
  );

  const value = useMemo(() => ({ locale, setLocale, t: (key: TranslationKey) => translate(locale, key) }), [locale, setLocale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}

/** Translator for client components: `const t = useT()`. */
export const useT = () => useI18n().t;

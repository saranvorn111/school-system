import { cookies } from "next/headers";
import * as z from "zod";
import { publicRoute, readBody } from "@/lib/api/handler";
import { LOCALE_COOKIE, preferenceCookieOptions, SIDEBAR_COOKIE } from "@/lib/cookies";
import { locales } from "@/lib/i18n/dictionaries";

const body = z
  .object({
    locale: z.enum(locales).optional(),
    sidebar: z.boolean().optional(),
  })
  .refine((b) => b.locale !== undefined || b.sidebar !== undefined, "Nothing to save.");

/**
 * POST /api/preferences — { locale?: "en" | "km", sidebar?: boolean }
 *
 * Saves interface preferences as httpOnly cookies. The browser can't write these
 * cookies itself any more, so this is the only way they change. Public, because
 * the language can be switched on the login page before signing in.
 */
export const POST = publicRoute(async ({ req }) => {
  const { locale, sidebar } = await readBody(req, body);
  const store = await cookies();
  if (locale) store.set(LOCALE_COOKIE, locale, preferenceCookieOptions);
  if (sidebar !== undefined) store.set(SIDEBAR_COOKIE, String(sidebar), preferenceCookieOptions);
});

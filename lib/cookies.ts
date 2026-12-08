/**
 * Every cookie this app uses, in one place. All of them are set by the server
 * with `httpOnly`, so JavaScript in the page (including an injected script) can
 * never read or change them.
 *
 * This file has no imports so `proxy.ts` can use it without pulling in the database.
 */

const isProduction = process.env.NODE_ENV === "production";

/**
 * The login session. In production the `__Host-` prefix makes the browser
 * refuse the cookie unless it is Secure, has path "/" and no Domain, so a
 * sub-domain can never set or overwrite it. (Browsers reject that prefix on
 * plain http://localhost, so development uses the plain name.)
 */
export const SESSION_COOKIE = isProduction ? "__Host-sid" : "sid";

/** Interface language, "en" or "km". */
export const LOCALE_COOKIE = "locale";

/** Whether the portal sidebar is expanded ("true") or collapsed ("false"). */
export const SIDEBAR_COOKIE = "sidebar_state";

const ONE_YEAR = 60 * 60 * 24 * 365;

/** Options shared by every cookie the server sets. */
export const baseCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax" as const,
  path: "/",
};

/** Options for long-lived preference cookies (language, sidebar). */
export const preferenceCookieOptions = { ...baseCookieOptions, maxAge: ONE_YEAR };

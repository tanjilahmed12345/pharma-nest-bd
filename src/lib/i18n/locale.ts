import type { Locale } from './translations';

/** Cookie that carries the visitor's language to the server, so SSR can set <html lang>. */
export const LOCALE_COOKIE = 'pn_locale';
/** Pre-cookie storage key; read once to migrate existing visitors, never written. */
export const LEGACY_LOCALE_KEY = 'pharma_locale';
export const DEFAULT_LOCALE: Locale = 'en';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'bn';
}

/** Anything that is not exactly "en" or "bn" (missing, tampered) falls back to English. */
export function parseLocale(value: string | null | undefined): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

/** Value for `document.cookie = ...`. Not HttpOnly on purpose: the toggle writes it client-side. */
export function serializeLocaleCookie(locale: Locale): string {
  return `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
}

/** Read the locale out of a `document.cookie` style string. Returns null when the cookie is absent. */
export function readLocaleFromCookieString(cookieString: string): Locale | null {
  for (const part of cookieString.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === LOCALE_COOKIE) {
      const value = rest.join('=');
      return isLocale(value) ? value : null;
    }
  }
  return null;
}

export function writeLocaleCookie(locale: Locale): void {
  if (typeof document === 'undefined') return;
  document.cookie = serializeLocaleCookie(locale);
}

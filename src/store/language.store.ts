import { create } from 'zustand';
import { type Locale } from '@/lib/i18n/translations';
import {
  LEGACY_LOCALE_KEY,
  isLocale,
  readLocaleFromCookieString,
  writeLocaleCookie,
} from '@/lib/i18n/locale';

interface LanguageState {
  /**
   * The visitor's explicit choice. `null` means "follow the locale the server
   * rendered with" (the pn_locale cookie, delivered through LocaleProvider), so the
   * first client render always matches the server HTML. Read it with useLocale().
   */
  locale: Locale | null;
  setLocale: (locale: Locale) => void;
  /** Client-only: reconcile cookie, legacy localStorage and <html lang> after hydration. */
  initLocale: () => void;
}

export const useLanguageStore = create<LanguageState>((set) => ({
  locale: null,

  setLocale: (locale) => {
    if (typeof window !== 'undefined') {
      writeLocaleCookie(locale);
      document.documentElement.lang = locale;
    }
    set({ locale });
  },

  initLocale: () => {
    if (typeof window === 'undefined') return;
    let locale = readLocaleFromCookieString(document.cookie);
    if (!locale) {
      // Visitors from before the cookie existed: migrate their saved choice once.
      try {
        const legacy = localStorage.getItem(LEGACY_LOCALE_KEY);
        if (isLocale(legacy)) {
          locale = legacy;
          writeLocaleCookie(legacy);
        }
        localStorage.removeItem(LEGACY_LOCALE_KEY);
      } catch {
        // Storage can be blocked; the cookie path still works.
      }
    }
    if (locale) {
      document.documentElement.lang = locale;
      set({ locale });
    }
  },
}));

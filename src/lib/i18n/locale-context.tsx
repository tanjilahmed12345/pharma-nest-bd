'use client';

import { createContext, useContext } from 'react';
import { useLanguageStore } from '@/store/language.store';
import { DEFAULT_LOCALE } from './locale';
import type { Locale } from './translations';

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/** Carries the server-resolved locale (from the pn_locale cookie) to every client component. */
export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

/** The active locale: the visitor's explicit choice, else what the server rendered with. */
export function useLocale(): Locale {
  const initial = useContext(LocaleContext);
  const chosen = useLanguageStore((s) => s.locale);
  return chosen ?? initial;
}

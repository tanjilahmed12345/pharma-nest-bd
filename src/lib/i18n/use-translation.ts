'use client';

import { formatDate, formatDateTime, formatPrice } from '@/lib/utils';
import { localizeDigits, interpolate } from './format';
import { t, type TranslationKey } from './translations';
import { useLocale } from './locale-context';

export function useTranslation() {
  const locale = useLocale();

  return {
    t: (key: TranslationKey) => t(key, locale),
    locale,
    /** Translate and fill `{name}` placeholders. Numeric values get Bangla digits in bn. */
    tf: (key: TranslationKey, vars: Record<string, string | number>) =>
      interpolate(
        t(key, locale),
        Object.fromEntries(
          Object.entries(vars).map(([k, v]) => [k, typeof v === 'number' ? localizeDigits(v, locale) : v]),
        ),
      ),
    /** Western digits to Bangla digits when the locale is bn (counts, quantities, phone numbers). */
    n: (value: string | number) => localizeDigits(value, locale),
    /** ৳ amount with two decimals, Bangla digits in bn. */
    price: (amount: number) => formatPrice(amount, locale),
    date: (iso: string) => formatDate(iso, locale),
    dateTime: (iso: string) => formatDateTime(iso, locale),
  };
}

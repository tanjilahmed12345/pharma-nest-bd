'use client';

import translations, { t, type Locale, type TranslationKey } from './translations';
import { useLocale } from './locale-context';

function isTranslationKey(value: string): value is TranslationKey {
  return Object.prototype.hasOwnProperty.call(translations, value);
}

/**
 * Resolve a zod/react-hook-form message in `locale`. Schemas carry `validation.*` keys
 * as their messages; anything that is not a known key (admin prose, a server message)
 * is returned unchanged so nothing is ever swallowed.
 */
export function translateValidationMessage(message: string | undefined, locale: Locale): string | undefined {
  if (!message) return undefined;
  return isTranslationKey(message) ? t(message, locale) : message;
}

/**
 * Hook form of translateValidationMessage:
 *   const tv = useValidationMessage();
 *   <Input error={tv(errors.email?.message)} />
 */
export function useValidationMessage() {
  const locale = useLocale();
  return (message: string | undefined) => translateValidationMessage(message, locale);
}

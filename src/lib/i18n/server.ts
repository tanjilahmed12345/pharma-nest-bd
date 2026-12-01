import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { LOCALE_COOKIE, parseLocale } from './locale';
import { t, type Locale, type TranslationKey } from './translations';

/** The visitor's language on the server (route handlers, layouts, generateMetadata). Server-only: reads request cookies. */
export async function getRequestLocale(): Promise<Locale> {
  return parseLocale((await cookies()).get(LOCALE_COOKIE)?.value);
}

/**
 * Title (and optional description) for a page in the visitor's language. The root layout's
 * `%s | PharmaNest BD` title template still wraps the title. Use as:
 *   export const generateMetadata = () => pageMetadata('nav.aboutUs', 'meta.aboutDesc');
 */
export async function pageMetadata(
  titleKey: TranslationKey,
  descriptionKey?: TranslationKey,
  extra: Metadata = {},
): Promise<Metadata> {
  const locale = await getRequestLocale();
  return {
    title: t(titleKey, locale),
    ...(descriptionKey ? { description: t(descriptionKey, locale) } : {}),
    ...extra,
  };
}

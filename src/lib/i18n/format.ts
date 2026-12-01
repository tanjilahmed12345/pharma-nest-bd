import type { Locale } from './translations';

/** Fill `{name}` placeholders in a translated string. Unknown placeholders are left as-is. */
export function interpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? String(vars[key]) : match));
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

/** Show Western digits as Bangla digits when the locale is Bangla. */
export function localizeDigits(value: string | number, locale: Locale): string {
  const text = String(value);
  if (locale !== 'bn') return text;
  return text.replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

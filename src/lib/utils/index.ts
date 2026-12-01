import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { CURRENCY } from '@/lib/constants';
import { localizeDigits } from '@/lib/i18n/format';
import type { Locale } from '@/lib/i18n/translations';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

export function generateOrderNumber(): string {
  const prefix = 'PN';
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
}

/** "napa-extend-665mg" -> "Napa Extend 665mg" (page titles before the catalog is server-side). */
export function titleFromSlug(slug: string): string {
  let decoded = slug;
  try {
    decoded = decodeURIComponent(slug);
  } catch {
    // Malformed escape sequence: fall back to the raw slug.
  }
  return decoded
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/** Taka amount with two decimals. Bangla locale shows Bangla digits (৳১২৩.০০); the sign stays ৳. */
export function formatPrice(amount: number, locale: Locale = 'en'): string {
  return `${CURRENCY}${localizeDigits(amount.toFixed(2), locale)}`;
}

const INTL_LOCALE: Record<Locale, string> = { en: 'en-BD', bn: 'bn-BD' };

/** Short date, e.g. "1 Dec 2026" or "১ ডিসেম্বর, ২০২৬" (Intl bn-BD supplies Bangla month names and digits). */
export function formatDate(dateString: string, locale: Locale = 'en'): string {
  return new Date(dateString).toLocaleDateString(INTL_LOCALE[locale], {
    year: 'numeric',
    month: locale === 'bn' ? 'long' : 'short', // bn-BD short months are cryptic (ডিসে); the full name reads naturally
    day: 'numeric',
  });
}

export function formatDateTime(dateString: string, locale: Locale = 'en'): string {
  return new Date(dateString).toLocaleString(INTL_LOCALE[locale], {
    year: 'numeric',
    month: locale === 'bn' ? 'long' : 'short', // bn-BD short months are cryptic (ডিসে); the full name reads naturally
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getDiscountPercentage(price: number, discountPrice: number): number {
  if (!discountPrice || discountPrice >= price) return 0;
  return Math.round(((price - discountPrice) / price) * 100);
}

export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.substring(0, maxLength) + '...';
}

/**
 * Extract a user-presentable message from an unknown thrown value.
 * Falls back to `fallback` when the value is not an Error or has an empty message.
 */
export function getErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

export function nowISO(): string {
  return new Date().toISOString();
}

import { describe, expect, it } from 'vitest';
import {
  LOCALE_COOKIE,
  parseLocale,
  readLocaleFromCookieString,
  serializeLocaleCookie,
} from '@/lib/i18n/locale';
import { localizeDigits, interpolate } from '@/lib/i18n/format';
import { statusLabel } from '@/lib/i18n/labels';
import { translateError } from '@/lib/i18n/errors';
import { formatDate, formatPrice } from '@/lib/utils';
import {
  DOSAGE_FORM_LABEL_KEYS,
  ORDER_STATUS_LABEL_KEYS,
  PAYMENT_METHOD_LABEL_KEYS,
  PAYMENT_STATUS_LABEL_KEYS,
  PRESCRIPTION_STATUS_LABEL_KEYS,
} from '@/lib/constants';
import translations from '@/lib/i18n/translations';
import { DosageForm, OrderStatus, PaymentMethod, PaymentStatus, PrescriptionStatus } from '@/types';

describe('locale cookie', () => {
  it('uses the pn_locale cookie name', () => {
    expect(LOCALE_COOKIE).toBe('pn_locale');
  });

  it('parses only en and bn, anything else is English', () => {
    expect(parseLocale('bn')).toBe('bn');
    expect(parseLocale('en')).toBe('en');
    expect(parseLocale('fr')).toBe('en');
    expect(parseLocale('')).toBe('en');
    expect(parseLocale(undefined)).toBe('en');
    expect(parseLocale('BN')).toBe('en');
  });

  it('serializes a year-long, site-wide, lax cookie', () => {
    const cookie = serializeLocaleCookie('bn');
    expect(cookie).toContain('pn_locale=bn');
    expect(cookie).toContain('Path=/');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).toContain('Max-Age=31536000');
  });

  it('reads the locale back from a document.cookie string', () => {
    expect(readLocaleFromCookieString('a=1; pn_locale=bn; b=2')).toBe('bn');
    expect(readLocaleFromCookieString('pn_locale=en')).toBe('en');
    expect(readLocaleFromCookieString('a=1')).toBeNull();
    expect(readLocaleFromCookieString('pn_locale=xx')).toBeNull();
    expect(readLocaleFromCookieString('')).toBeNull();
  });
});

describe('digit localisation', () => {
  it('leaves English digits alone', () => {
    expect(localizeDigits('0123456789', 'en')).toBe('0123456789');
  });

  it('converts to Bangla digits and keeps other characters', () => {
    expect(localizeDigits('0123456789', 'bn')).toBe('০১২৩৪৫৬৭৮৯');
    expect(localizeDigits(1250.5, 'bn')).toBe('১২৫০.৫');
    expect(localizeDigits('01712-345678', 'bn')).toBe('০১৭১২-৩৪৫৬৭৮');
  });

  it('formats prices with the taka sign and Bangla digits', () => {
    expect(formatPrice(1234.5, 'en')).toBe('৳1234.50');
    expect(formatPrice(1234.5, 'bn')).toBe('৳১২৩৪.৫০');
    expect(formatPrice(9)).toBe('৳9.00');
  });

  it('formats dates with Intl bn-BD (Bangla month names and digits)', () => {
    const en = formatDate('2026-12-01T10:00:00Z', 'en');
    const bn = formatDate('2026-12-01T10:00:00Z', 'bn');
    expect(en).toMatch(/2026/);
    expect(bn).toMatch(/[০-৯]/);
    expect(bn).not.toMatch(/[0-9]/);
    expect(bn).toContain('ডিসেম্বর');
  });

  it('interpolates placeholders', () => {
    expect(interpolate('{n} items', { n: '৩' })).toBe('৩ items');
  });
});

describe('label map coverage', () => {
  const cases: [string, Record<string, string>, string[]][] = [
    ['order status', ORDER_STATUS_LABEL_KEYS, Object.values(OrderStatus)],
    ['payment status', PAYMENT_STATUS_LABEL_KEYS, Object.values(PaymentStatus)],
    ['prescription status', PRESCRIPTION_STATUS_LABEL_KEYS, Object.values(PrescriptionStatus)],
    ['payment method', PAYMENT_METHOD_LABEL_KEYS, Object.values(PaymentMethod)],
    ['dosage form', DOSAGE_FORM_LABEL_KEYS, Object.values(DosageForm)],
  ];

  it.each(cases)('%s: every enum value has a key with en and bn text, and no extras', (_name, map, values) => {
    expect(Object.keys(map).sort()).toEqual([...values].sort());
    for (const key of Object.values(map)) {
      const entry = (translations as Record<string, { en: string; bn: string }>)[key];
      expect(entry, key).toBeDefined();
      expect(entry.en.trim(), key).not.toBe('');
      expect(entry.bn.trim(), key).not.toBe('');
    }
  });

  it('resolves labels per locale and passes unknown values through', () => {
    expect(statusLabel.order('out_for_delivery', 'en')).toBe('Out for Delivery');
    expect(statusLabel.order('out_for_delivery', 'bn')).toBe('ডেলিভারির পথে');
    expect(statusLabel.payment('cod_pending', 'bn')).toBe('ডেলিভারির সময় পরিশোধ');
    expect(statusLabel.prescription('needs_clarification', 'bn')).toBe('আরও তথ্য প্রয়োজন');
    expect(statusLabel.dosageForm('syrup', 'bn')).toBe('সিরাপ');
    expect(statusLabel.order('brand_new_status', 'bn')).toBe('brand_new_status');
    expect(statusLabel.order('constructor', 'bn')).toBe('constructor');
  });
});

describe('translateError', () => {
  it('maps known service messages', () => {
    expect(translateError(new Error('Cart is empty'), 'error.generic', 'bn')).toBe('আপনার কার্ট খালি');
    expect(translateError(new Error('Cart is empty'), 'error.generic', 'en')).toBe('Your cart is empty');
  });

  it('handles parameterised messages', () => {
    expect(translateError('Minimum order amount is ৳500', 'error.generic', 'bn')).toBe('ন্যূনতম অর্ডারের পরিমাণ ৳৫০০');
    expect(translateError(new Error('Napa is out of stock'), 'error.generic', 'bn')).toBe('Napa স্টকে নেই');
  });

  it('falls back to the generic key in bn and keeps the original in en', () => {
    expect(translateError(new Error('weird server text'), 'error.generic', 'en')).toBe('weird server text');
    expect(translateError(new Error('weird server text'), 'error.generic', 'bn')).toBe(
      'কিছু একটা ভুল হয়েছে। আবার চেষ্টা করুন।',
    );
    expect(translateError(undefined, 'error.generic', 'bn')).toBe('কিছু একটা ভুল হয়েছে। আবার চেষ্টা করুন।');
  });
});

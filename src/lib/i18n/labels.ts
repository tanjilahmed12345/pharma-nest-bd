'use client';

import {
  DOSAGE_FORM_LABEL_KEYS,
  ORDER_STATUS_LABEL_KEYS,
  PAYMENT_METHOD_LABEL_KEYS,
  PAYMENT_STATUS_LABEL_KEYS,
  PRESCRIPTION_STATUS_LABEL_KEYS,
} from '@/lib/constants';
import { t, type Locale, type TranslationKey } from './translations';
import { useLocale } from './locale-context';
import { categoryText } from './category-text';

export { categoryText };

type KeyMap = Readonly<Record<string, TranslationKey>>;

/** Label for `value` in `locale`; unknown values (new enum member, bad data) are shown as-is. */
function labelFor(map: KeyMap, value: string, locale: Locale): string {
  const key = Object.prototype.hasOwnProperty.call(map, value) ? map[value] : undefined;
  return key ? t(key, locale) : value;
}

/** Pure, locale-explicit versions (usable outside React and in tests). */
export const statusLabel = {
  order: (status: string, locale: Locale) => labelFor(ORDER_STATUS_LABEL_KEYS, status, locale),
  payment: (status: string, locale: Locale) => labelFor(PAYMENT_STATUS_LABEL_KEYS, status, locale),
  prescription: (status: string, locale: Locale) => labelFor(PRESCRIPTION_STATUS_LABEL_KEYS, status, locale),
  method: (method: string, locale: Locale) => labelFor(PAYMENT_METHOD_LABEL_KEYS, method, locale),
  dosageForm: (form: string, locale: Locale) => labelFor(DOSAGE_FORM_LABEL_KEYS, form, locale),
};

/** `const cat = useCategoryText(); cat.name(category)`. */
export function useCategoryText() {
  const locale = useLocale();
  return {
    name: (c: { slug: string; name: string }) => categoryText(c, 'name', locale),
    description: (c: { slug: string; name: string; description?: string }) => categoryText(c, 'description', locale),
  };
}

/**
 * Locale-aware status/enum labels for the active language:
 *   const labels = useStatusLabels();
 *   labels.order(order.status)   // "Out for Delivery" / "ডেলিভারির পথে"
 */
export function useStatusLabels() {
  const locale = useLocale();
  return {
    order: (status: string) => statusLabel.order(status, locale),
    payment: (status: string) => statusLabel.payment(status, locale),
    prescription: (status: string) => statusLabel.prescription(status, locale),
    method: (method: string) => statusLabel.method(method, locale),
    dosageForm: (form: string) => statusLabel.dosageForm(form, locale),
  };
}

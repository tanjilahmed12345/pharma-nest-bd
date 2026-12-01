'use client';

import { useTranslation } from '@/lib/i18n/use-translation';
import {
  ORDER_STATUS_KEYS,
  PAYMENT_BRAND_NAMES,
  PAYMENT_METHOD_KEYS,
  PAYMENT_STATUS_KEYS,
  formatOrderDate,
  formatOrderDateTime,
} from '@/lib/orders/format';

/** Translated labels and locale-aware dates for order screens. Unknown values fall back to the raw string. */
export function useOrderLabels() {
  const { t, locale } = useTranslation();

  return {
    t,
    locale,
    orderStatus: (status: string) => (ORDER_STATUS_KEYS[status] ? t(ORDER_STATUS_KEYS[status]) : status),
    paymentStatus: (status: string) => (PAYMENT_STATUS_KEYS[status] ? t(PAYMENT_STATUS_KEYS[status]) : status),
    paymentMethod: (method: string) =>
      PAYMENT_BRAND_NAMES[method] ?? (PAYMENT_METHOD_KEYS[method] ? t(PAYMENT_METHOD_KEYS[method]) : method),
    date: (value: string) => formatOrderDate(value, locale),
    dateTime: (value: string) => formatOrderDateTime(value, locale),
  };
}

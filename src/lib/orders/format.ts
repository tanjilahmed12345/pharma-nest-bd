import type { TranslationKey, Locale } from '@/lib/i18n/translations';

const INTL_LOCALE: Record<Locale, string> = { en: 'en-BD', bn: 'bn-BD' };

function parse(value: string): Date | null {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "3 Mar 2025" / Bangla equivalent. Returns an empty string for an unparseable date. */
export function formatOrderDate(value: string, locale: Locale): string {
  const d = parse(value);
  return d ? d.toLocaleDateString(INTL_LOCALE[locale], { year: 'numeric', month: 'short', day: 'numeric' }) : '';
}

export function formatOrderDateTime(value: string, locale: Locale): string {
  const d = parse(value);
  return d
    ? d.toLocaleString(INTL_LOCALE[locale], {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';
}

/** Translation keys for the order, payment and payment-method labels. */
export const ORDER_STATUS_KEYS: Record<string, TranslationKey> = {
  pending: 'status.pending',
  prescription_review_pending: 'status.prescriptionReview',
  approved: 'status.approved',
  processing: 'status.processing',
  packed: 'status.packed',
  shipped: 'status.shipped',
  out_for_delivery: 'status.outForDelivery',
  delivered: 'status.delivered',
  cancelled: 'status.cancelled',
  rejected: 'status.rejected',
};

export const PAYMENT_STATUS_KEYS: Record<string, TranslationKey> = {
  pending: 'payment.pending',
  cod_pending: 'payment.codPending',
  submitted: 'payment.submitted',
  verified: 'payment.verified',
  rejected: 'payment.rejected',
};

/** bKash, Nagad and Rocket are brand names and stay as they are; only COD is translated. */
export const PAYMENT_METHOD_KEYS: Record<string, TranslationKey> = {
  cod: 'orderDetail.methodCod',
};

export const PAYMENT_BRAND_NAMES: Record<string, string> = { bkash: 'bKash', nagad: 'Nagad', rocket: 'Rocket' };

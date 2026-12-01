import { t, type TranslationKey } from '@/lib/i18n/translations';

export const APP_NAME = 'PharmaNest BD';
export const APP_DESCRIPTION = 'Your Trusted Online Pharmacy in Bangladesh';
export const APP_TAGLINE = 'Genuine Medicines, Delivered to Your Door';

export const CURRENCY = '৳';
export const CURRENCY_CODE = 'BDT';

export const DEFAULT_PAGE_SIZE = 12;
export const ADMIN_PAGE_SIZE = 20;

export const DELIVERY_CHARGE = 60; // BDT
export const FREE_DELIVERY_THRESHOLD = 500; // BDT

/** Max quantity of one product per order line. Mirrors MAX_ITEM_QUANTITY in the server order schema. */
export const MAX_CART_LINE_QUANTITY = 100;

export const SEED_VERSION = '2.1.0';

export const MERCHANT_INFO = {
  bkash: {
    merchantNumber: '01963812345',
    merchantName: 'PharmaNest BD',
    instructions: [
      'Open bKash app or dial *247#',
      'Select "Payment"',
      'Enter Merchant Number: 01963812345',
      'Enter the total amount',
      'Enter your bKash PIN',
      'Note the Transaction ID',
      'Enter the Transaction ID below',
    ],
  },
  nagad: {
    merchantNumber: '01863812345',
    merchantName: 'PharmaNest BD',
    instructions: [
      'Open Nagad app or dial *167#',
      'Select "Payment"',
      'Enter Merchant Number: 01863812345',
      'Enter the total amount',
      'Confirm with your PIN',
      'Note the Transaction ID',
      'Enter the Transaction ID below',
    ],
  },
  rocket: {
    merchantNumber: '019638123451',
    merchantName: 'PharmaNest BD',
    instructions: [
      'Dial *322#',
      'Select "Payment"',
      'Enter Merchant Number: 019638123451',
      'Enter the total amount',
      'Enter your Rocket PIN',
      'Note the Transaction ID',
      'Enter the Transaction ID below',
    ],
  },
};

/**
 * Label maps. The source of truth is the translation table: each enum value maps to
 * a `label.*` key (resolved per locale with useStatusLabels()), and the English
 * *_LABELS records below are derived from it for code that has no locale (the admin
 * panel, invoices, logs).
 */
export const ORDER_STATUS_LABEL_KEYS = {
  pending: 'label.order.pending',
  prescription_review_pending: 'label.order.prescriptionReviewPending',
  approved: 'label.order.approved',
  processing: 'label.order.processing',
  packed: 'label.order.packed',
  shipped: 'label.order.shipped',
  out_for_delivery: 'label.order.outForDelivery',
  delivered: 'label.order.delivered',
  cancelled: 'label.order.cancelled',
  rejected: 'label.order.rejected',
} as const satisfies Record<string, TranslationKey>;

export const PAYMENT_STATUS_LABEL_KEYS = {
  pending: 'label.payment.pending',
  cod_pending: 'label.payment.codPending',
  submitted: 'label.payment.submitted',
  verified: 'label.payment.verified',
  rejected: 'label.payment.rejected',
} as const satisfies Record<string, TranslationKey>;

export const PRESCRIPTION_STATUS_LABEL_KEYS = {
  pending: 'label.rx.pending',
  approved: 'label.rx.approved',
  rejected: 'label.rx.rejected',
  needs_clarification: 'label.rx.needsClarification',
} as const satisfies Record<string, TranslationKey>;

export const PAYMENT_METHOD_LABEL_KEYS = {
  bkash: 'label.method.bkash',
  nagad: 'label.method.nagad',
  rocket: 'label.method.rocket',
  cod: 'label.method.cod',
} as const satisfies Record<string, TranslationKey>;

export const DOSAGE_FORM_LABEL_KEYS = {
  tablet: 'label.dosage.tablet',
  capsule: 'label.dosage.capsule',
  syrup: 'label.dosage.syrup',
  suspension: 'label.dosage.suspension',
  injection: 'label.dosage.injection',
  cream: 'label.dosage.cream',
  ointment: 'label.dosage.ointment',
  gel: 'label.dosage.gel',
  drops: 'label.dosage.drops',
  inhaler: 'label.dosage.inhaler',
  suppository: 'label.dosage.suppository',
  powder: 'label.dosage.powder',
  solution: 'label.dosage.solution',
  spray: 'label.dosage.spray',
  device: 'label.dosage.device',
  other: 'label.dosage.other',
} as const satisfies Record<string, TranslationKey>;

function englishLabels(keys: Record<string, TranslationKey>): Record<string, string> {
  return Object.fromEntries(Object.entries(keys).map(([value, key]) => [value, t(key, 'en')]));
}

export const ORDER_STATUS_LABELS: Record<string, string> = englishLabels(ORDER_STATUS_LABEL_KEYS);
export const PAYMENT_STATUS_LABELS: Record<string, string> = englishLabels(PAYMENT_STATUS_LABEL_KEYS);
export const PRESCRIPTION_STATUS_LABELS: Record<string, string> = englishLabels(PRESCRIPTION_STATUS_LABEL_KEYS);

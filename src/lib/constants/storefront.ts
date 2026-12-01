/**
 * Owner-editable storefront facts used by the home page and header.
 * Edit the values here; no component needs to change.
 */
import type { TranslationKey } from '@/lib/i18n/translations';

export const STORE_CONTACT = {
  /** Digits only, used for tel: links. The admin settings phone overrides this when set. */
  phone: '09638123456',
  /** Shown to people. */
  phoneDisplay: '09638-123456',
  /** International format without "+", used for wa.me links. */
  whatsapp: '8809638123456',
} as const;

/**
 * Delivery claims shown in the hero. These are promises the owner has to be
 * able to keep: edit them to match real operations. Set a line to an empty
 * string to hide it.
 */
export const DELIVERY_PROMISE = {
  nationwide: { en: 'Delivery across Bangladesh', bn: 'সারা বাংলাদেশে ডেলিভারি' },
  dhaka: { en: 'Dhaka same day on orders before 4 PM', bn: 'বিকাল ৪টার আগের অর্ডারে ঢাকায় একই দিনে' },
};

/** Leave empty until the DGDA licence number is confirmed; the badge only shows when set. */
export const STORE_LICENSE = {
  dgdaLicenseNo: '',
};

/** Shown in the search box when it is empty and there is no search history. */
export const POPULAR_SEARCHES: readonly string[] = ['Napa', 'Paracetamol', 'Seclo', 'Vitamin C', 'ORS', 'Glucometer'];

export interface HealthConcern {
  id: string;
  labelKey: TranslationKey;
  /** Free-text search that returns seed products. */
  query: string;
  /** Preferred: filter by this category slug when it exists (falls back to `query`). */
  categorySlug?: string;
}

/**
 * "Shop by health concern" chips. Each one must return products from the
 * catalog (a test checks this against the seed).
 */
export const HEALTH_CONCERNS: readonly HealthConcern[] = [
  { id: 'fever', labelKey: 'concern.fever', query: 'fever' },
  { id: 'diabetes', labelKey: 'concern.diabetes', query: 'diabetes' },
  { id: 'heart', labelKey: 'concern.heart', query: 'hypertension' },
  { id: 'gastric', labelKey: 'concern.gastric', query: 'gastric' },
  { id: 'cold', labelKey: 'concern.cold', query: 'allergy' },
  { id: 'vitamins', labelKey: 'concern.vitamins', query: 'vitamin', categorySlug: 'vitamins-supplements' },
  { id: 'baby', labelKey: 'concern.baby', query: 'baby', categorySlug: 'baby-care' },
  { id: 'skin', labelKey: 'concern.skin', query: 'skin' },
];

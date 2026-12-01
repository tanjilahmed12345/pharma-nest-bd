'use client';

import { t, type Locale, type TranslationKey } from './translations';
import { useLocale } from './locale-context';
import { localizeDigits } from './format';

/**
 * Services and the API throw AppErrors with English messages (also used by tests, logs
 * and API clients). This table maps the known, user-facing ones to translation keys so
 * the UI can show them in the active language. Unknown messages fall back to the
 * caller's generic key in Bangla (and are shown as-is in English).
 */
const ERROR_MESSAGE_KEYS: Readonly<Record<string, TranslationKey>> = {
  'Cart is empty': 'error.cartEmpty',
  'Shipping address is required': 'error.addressRequired',
  'Prescription is required for Rx medicines': 'error.prescriptionRequired',
  'Sender number and transaction ID are required for wallet payment': 'error.walletDetailsRequired',
  'Only approved prescriptions can be refilled': 'error.refillApprovedOnly',
  'Invalid email or password': 'error.invalidCredentials',
  'Account is deactivated': 'error.accountDeactivated',
  'Email already registered': 'error.emailRegistered',
  'You must be logged in': 'error.loginRequired',
  'You do not have permission': 'error.forbidden',
  'Browser storage is full': 'error.storageFull',
  'Order not found': 'error.orderNotFound',
  'Address not found': 'error.addressNotFound',
  'Prescription not found': 'error.prescriptionNotFound',
  'Invalid coupon code': 'error.couponInvalid',
  'Request failed': 'error.requestFailed',
  'An approved prescription is required for prescription medicines': 'error.prescriptionApprovedRequired',
  'One or more products are unavailable': 'error.productsUnavailable',
  'Invalid shipping address': 'error.addressInvalid',
  'Invalid prescription': 'error.prescriptionInvalid',
};

const OUT_OF_STOCK = /^(.+) is out of stock$/;
const MIN_ORDER = /^Minimum order amount is ৳(\d+)$/;
const COUPON_APPLIED = /^Coupon applied! ৳(\d+) discount$/;

function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);
}

/**
 * Message to show for a thrown value or a server message. `fallbackKey` is the generic
 * sentence used when the message is unknown (and the locale is not English).
 */
export function translateError(err: unknown, fallbackKey: TranslationKey, locale: Locale): string {
  const message = typeof err === 'string' ? err : err instanceof Error ? err.message : '';
  if (!message) return t(fallbackKey, locale);

  const key = Object.prototype.hasOwnProperty.call(ERROR_MESSAGE_KEYS, message) ? ERROR_MESSAGE_KEYS[message] : undefined;
  if (key) return t(key, locale);

  const stock = OUT_OF_STOCK.exec(message);
  if (stock) return fill(t('error.outOfStock', locale), { name: stock[1] });
  const min = MIN_ORDER.exec(message);
  if (min) return fill(t('error.couponMinOrder', locale), { amount: localizeDigits(min[1], locale) });
  const applied = COUPON_APPLIED.exec(message);
  if (applied) return fill(t('error.couponApplied', locale), { amount: localizeDigits(applied[1], locale) });

  // Unknown message: English visitors keep the original text, others get the generic sentence.
  return locale === 'en' ? message : t(fallbackKey, locale);
}

/** Hook form: `const te = useErrorMessage(); setError(te(err, 'auth.loginFailed'))`. */
export function useErrorMessage() {
  const locale = useLocale();
  return (err: unknown, fallbackKey: TranslationKey) => translateError(err, fallbackKey, locale);
}

/**
 * Pure pricing and coupon rules shared by the client checkout service and the
 * server order route. No I/O and no framework imports so it can be unit tested
 * and imported from both sides.
 *
 * Money is carried as integer paisa internally and converted back to taka with
 * exactly two decimals, so sums never accumulate float error.
 */
import { DELIVERY_CHARGE, FREE_DELIVERY_THRESHOLD } from '@/lib/constants';
import { getDeliveryQuote, type DeliveryQuote } from '@/lib/delivery';

export interface CouponRule {
  /** Flat discount in BDT. */
  discount: number;
  /** Minimum subtotal in BDT for the coupon to apply. */
  minOrder: number;
}

export const COUPONS: Readonly<Record<string, CouponRule>> = {
  PHARMA10: { discount: 10, minOrder: 200 },
  WELCOME50: { discount: 50, minOrder: 500 },
  HEALTH20: { discount: 20, minOrder: 300 },
};

export function toPaisa(amount: number): number {
  // toPrecision(15) strips binary noise (1.005 * 100 = 100.49999999999999) before rounding.
  return Math.round(Number((amount * 100).toPrecision(15)));
}

export function fromPaisa(paisa: number): number {
  return paisa / 100;
}

/** Round a taka amount to 2 decimals. */
export function roundMoney(amount: number): number {
  return fromPaisa(toPaisa(amount));
}

export function normalizeCouponCode(code: string): string {
  return code.trim().toUpperCase();
}

export interface CouponEvaluation {
  valid: boolean;
  discountAmount: number;
  message: string;
}

export function evaluateCoupon(code: string, subtotal: number): CouponEvaluation {
  const key = normalizeCouponCode(code);
  const coupon = Object.prototype.hasOwnProperty.call(COUPONS, key) ? COUPONS[key] : undefined;

  if (!coupon) {
    return { valid: false, discountAmount: 0, message: 'Invalid coupon code' };
  }

  if (subtotal < coupon.minOrder) {
    return {
      valid: false,
      discountAmount: 0,
      message: `Minimum order amount is ৳${coupon.minOrder}`,
    };
  }

  return {
    valid: true,
    discountAmount: coupon.discount,
    message: `Coupon applied! ৳${coupon.discount} discount`,
  };
}

/** The price a customer actually pays per unit. A discount price only counts when it is a real reduction. */
export function effectiveUnitPrice(price: number, discountPrice?: number | null): number {
  if (discountPrice != null && discountPrice > 0 && discountPrice < price) {
    return discountPrice;
  }
  return price;
}

export interface PricingLine {
  price: number;
  discountPrice?: number | null;
  quantity: number;
}

export interface ComputeTotalsInput {
  lines: PricingLine[];
  couponCode?: string | null;
  /** Falls back to the app constants when missing or not a finite non-negative number. */
  deliveryCharge?: number | null;
  freeDeliveryThreshold?: number | null;
  /**
   * Optional delivery district. When it is a recognised district the zone fee
   * from `src/lib/delivery.ts` replaces `deliveryCharge`; when absent or unknown
   * the behaviour is exactly as before (flat configured charge).
   */
  district?: string | null;
}

export interface ComputedTotals {
  /** Sum of effective (already product-discounted) line totals. */
  subtotal: number;
  /** Informational: how much product discounts saved versus list price. */
  productSavings: number;
  /** Coupon discount actually applied (0 when no or invalid coupon). */
  discount: number;
  deliveryCharge: number;
  /** Zone fee and ETA for the district, or null when no recognised district was given. */
  delivery: DeliveryQuote | null;
  /** subtotal - discount + deliveryCharge. */
  total: number;
  coupon: (CouponEvaluation & { code: string }) | null;
}

function validMoneySetting(value: number | null | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
}

/**
 * Totals rules:
 * - subtotal uses discountPrice when it is lower than price.
 * - the free-delivery threshold is checked against the subtotal before the coupon,
 *   so a coupon can never push an order back into paying delivery.
 * - the coupon is a flat amount, capped at the subtotal.
 * - with a recognised `district` the charge comes from the delivery zone table;
 *   the free-delivery threshold still applies on top of it.
 */
export function computeTotals(input: ComputeTotalsInput): ComputedTotals {
  let subtotalPaisa = 0;
  let listPaisa = 0;

  for (const line of input.lines) {
    const unit = toPaisa(effectiveUnitPrice(line.price, line.discountPrice));
    subtotalPaisa += unit * line.quantity;
    listPaisa += toPaisa(line.price) * line.quantity;
  }

  const delivery = getDeliveryQuote(input.district);
  const chargePaisa = delivery
    ? toPaisa(delivery.fee)
    : toPaisa(validMoneySetting(input.deliveryCharge, DELIVERY_CHARGE));
  const thresholdPaisa = toPaisa(
    validMoneySetting(input.freeDeliveryThreshold, FREE_DELIVERY_THRESHOLD),
  );
  const deliveryPaisa = subtotalPaisa >= thresholdPaisa ? 0 : chargePaisa;

  let coupon: ComputedTotals['coupon'] = null;
  let discountPaisa = 0;
  if (input.couponCode && input.couponCode.trim()) {
    const evaluation = evaluateCoupon(input.couponCode, fromPaisa(subtotalPaisa));
    coupon = { ...evaluation, code: normalizeCouponCode(input.couponCode) };
    if (evaluation.valid) {
      discountPaisa = Math.min(toPaisa(evaluation.discountAmount), subtotalPaisa);
    }
  }

  return {
    subtotal: fromPaisa(subtotalPaisa),
    productSavings: fromPaisa(listPaisa - subtotalPaisa),
    discount: fromPaisa(discountPaisa),
    deliveryCharge: fromPaisa(deliveryPaisa),
    delivery,
    total: fromPaisa(subtotalPaisa - discountPaisa + deliveryPaisa),
    coupon,
  };
}

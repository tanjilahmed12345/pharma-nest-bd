/**
 * Pure helpers that turn order items into the totals shown in the cart and
 * checkout. Everything goes through `computeTotals`, the same function the
 * server uses, so the UI cannot drift from what is stored.
 */
import { computeTotals, type ComputedTotals } from '@/lib/pricing';
import type { OrderItem, OrderPreview } from '@/types';

export interface PreviewTotalsOptions {
  couponCode?: string | null;
  /** Delivery district name; unknown or missing falls back to the configured flat charge. */
  district?: string | null;
}

export function totalsForItems(
  items: ReadonlyArray<Pick<OrderItem, 'price' | 'discountPrice' | 'quantity'>>,
  options: PreviewTotalsOptions = {},
): ComputedTotals {
  return computeTotals({
    lines: items.map((i) => ({ price: i.price, discountPrice: i.discountPrice, quantity: i.quantity })),
    couponCode: options.couponCode,
    district: options.district,
  });
}

/** The money fields of an OrderPreview for these items. */
export function previewTotalFields(
  items: ReadonlyArray<Pick<OrderItem, 'price' | 'discountPrice' | 'quantity'>>,
  options: PreviewTotalsOptions = {},
): Pick<OrderPreview, 'subtotal' | 'discount' | 'productSavings' | 'deliveryCharge' | 'delivery' | 'coupon' | 'total'> {
  const t = totalsForItems(items, options);
  return {
    subtotal: t.subtotal,
    discount: t.discount,
    productSavings: t.productSavings,
    deliveryCharge: t.deliveryCharge,
    delivery: t.delivery,
    coupon: t.coupon
      ? { code: t.coupon.code, valid: t.coupon.valid, discountAmount: t.coupon.discountAmount, message: t.coupon.message }
      : null,
    total: t.total,
  };
}

/** Recompute the money fields of an existing preview, e.g. after the coupon or address changed. */
export function withTotals(preview: OrderPreview, options: PreviewTotalsOptions = {}): OrderPreview {
  return { ...preview, ...previewTotalFields(preview.items, options) };
}

import { describe, expect, it } from 'vitest';
import { totalsForItems, withTotals } from '@/lib/order-preview';
import { computeTotals } from '@/lib/pricing';
import type { OrderPreview } from '@/types';

const items = [
  { price: 400, discountPrice: 350, quantity: 2 }, // 700 net, 100 saved
  { price: 50, quantity: 1 },
];

describe('order preview totals', () => {
  it('delegates to computeTotals', () => {
    expect(totalsForItems(items, { couponCode: 'WELCOME50', district: 'Sylhet' })).toEqual(
      computeTotals({ lines: items, couponCode: 'WELCOME50', district: 'Sylhet' }),
    );
  });

  it('withTotals recomputes money fields only, so a coupon reduces the total', () => {
    const base = { items, itemCount: 3, hasPrescriptionItems: true, warnings: ['w'] } as unknown as OrderPreview;
    expect(withTotals(base, {})).toMatchObject({
      subtotal: 750,
      discount: 0,
      productSavings: 100,
      deliveryCharge: 0,
      total: 750,
      coupon: null,
    });

    const withCoupon = withTotals(base, { couponCode: 'welcome50' });
    expect(withCoupon).toMatchObject({ discount: 50, total: 700, coupon: { code: 'WELCOME50', valid: true } });
    expect(withCoupon.items).toBe(base.items);
    expect(withCoupon.warnings).toEqual(['w']);
  });

  it('keeps an invalid coupon visible but does not reduce the total', () => {
    const base = { items: [{ price: 100, quantity: 1 }] } as unknown as OrderPreview;
    const p = withTotals(base, { couponCode: 'WELCOME50', district: 'Gazipur' });
    expect(p.coupon).toMatchObject({ valid: false, message: 'Minimum order amount is ৳500' });
    expect(p).toMatchObject({ discount: 0, deliveryCharge: 80, total: 180 });
  });
});

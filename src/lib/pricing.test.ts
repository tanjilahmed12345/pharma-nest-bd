import { describe, expect, it } from 'vitest';
import { checkoutService } from '@/services/checkout';
import { COUPONS, computeTotals, effectiveUnitPrice, evaluateCoupon, roundMoney } from '@/lib/pricing';

describe('roundMoney', () => {
  it('rounds to 2 decimals without float drift', () => {
    expect(roundMoney(0.1 + 0.2)).toBe(0.3);
    expect(roundMoney(1.005)).toBe(1.01);
    expect(roundMoney(19.999)).toBe(20);
  });
});

describe('effectiveUnitPrice', () => {
  it('uses the discount only when it is a real reduction', () => {
    expect(effectiveUnitPrice(100, 80)).toBe(80);
    expect(effectiveUnitPrice(100, 100)).toBe(100);
    expect(effectiveUnitPrice(100, 150)).toBe(100);
    expect(effectiveUnitPrice(100, 0)).toBe(100);
    expect(effectiveUnitPrice(100, null)).toBe(100);
  });
});

describe('evaluateCoupon', () => {
  it('is case and whitespace insensitive', () => {
    expect(evaluateCoupon(' pharma10 ', 200)).toMatchObject({ valid: true, discountAmount: 10 });
  });

  it('rejects unknown codes, including prototype keys', () => {
    expect(evaluateCoupon('NOPE', 1000).valid).toBe(false);
    expect(evaluateCoupon('constructor', 1000).valid).toBe(false);
    expect(evaluateCoupon('__proto__', 1000).valid).toBe(false);
  });

  it('enforces the minimum order', () => {
    const result = evaluateCoupon('WELCOME50', COUPONS.WELCOME50.minOrder - 0.01);
    expect(result.valid).toBe(false);
    expect(result.discountAmount).toBe(0);
    expect(result.message).toContain('500');
  });

  it('is the exact rule set the client checkout service uses', () => {
    for (const code of ['PHARMA10', 'welcome50', 'HEALTH20', 'BAD']) {
      for (const subtotal of [0, 199, 200, 300, 500, 5000]) {
        expect(checkoutService.validateCoupon(code, subtotal)).toEqual(evaluateCoupon(code, subtotal));
      }
    }
  });
});

describe('computeTotals', () => {
  it('sums effective prices and adds the delivery charge below the threshold', () => {
    const totals = computeTotals({
      lines: [
        { price: 100, discountPrice: 90, quantity: 2 },
        { price: 50, quantity: 1 },
      ],
    });
    expect(totals).toMatchObject({
      subtotal: 230,
      productSavings: 20,
      discount: 0,
      deliveryCharge: 60,
      total: 290,
      coupon: null,
    });
  });

  it('is free delivery at exactly the threshold', () => {
    const totals = computeTotals({ lines: [{ price: 250, quantity: 2 }] });
    expect(totals.deliveryCharge).toBe(0);
    expect(totals.total).toBe(500);
  });

  it('reads delivery charge and threshold from settings when valid', () => {
    const totals = computeTotals({
      lines: [{ price: 100, quantity: 1 }],
      deliveryCharge: 99,
      freeDeliveryThreshold: 101,
    });
    expect(totals.deliveryCharge).toBe(99);
    expect(computeTotals({ lines: [{ price: 100, quantity: 1 }], freeDeliveryThreshold: 100 }).deliveryCharge).toBe(0);
  });

  it('falls back to constants for nonsense settings', () => {
    const totals = computeTotals({
      lines: [{ price: 100, quantity: 1 }],
      deliveryCharge: -5,
      freeDeliveryThreshold: Number.NaN,
    });
    expect(totals.deliveryCharge).toBe(60);
  });

  it('applies a valid coupon after the delivery decision', () => {
    const totals = computeTotals({ lines: [{ price: 250, quantity: 2 }], couponCode: 'welcome50' });
    expect(totals).toMatchObject({ subtotal: 500, discount: 50, deliveryCharge: 0, total: 450 });
    expect(totals.coupon).toMatchObject({ valid: true, code: 'WELCOME50' });
  });

  it('reports an invalid coupon without discounting', () => {
    const totals = computeTotals({ lines: [{ price: 100, quantity: 1 }], couponCode: 'PHARMA10' });
    expect(totals.discount).toBe(0);
    expect(totals.coupon).toMatchObject({ valid: false });
    expect(totals.total).toBe(160);
  });

  it('never lets the coupon exceed the subtotal', () => {
    const totals = computeTotals({
      lines: [{ price: 0.5, quantity: 1 }],
      couponCode: 'PHARMA10',
    });
    expect(totals.discount).toBe(0);
  });

  it('keeps every figure at 2 decimals', () => {
    const totals = computeTotals({ lines: [{ price: 33.333, quantity: 3 }] });
    for (const value of [totals.subtotal, totals.total, totals.deliveryCharge, totals.discount]) {
      expect(Math.round(value * 100)).toBeCloseTo(value * 100, 8);
    }
  });
});

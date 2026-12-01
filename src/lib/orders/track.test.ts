import { describe, expect, it } from 'vitest';
import type { Address, Order } from '@/types';
import { OrderStatus } from '@/types';
import { normalizeBdPhone, isValidBdMobile } from '@/lib/server/phone';
import { findOrderForTracking, normalizeOrderNumber, toTrackedOrder, validateTrackInput } from './track';

function order(over: Partial<Order> = {}): Order {
  return {
    id: 'order-1',
    orderNumber: 'PN-20250301-A1B',
    userId: 'u1',
    items: [
      { productId: 'p1', productName: 'Napa', quantity: 2, price: 10, genericName: '', manufacturer: '', strength: '', packSize: '', isPrescriptionRequired: false, image: '' },
    ],
    shippingAddress: { phone: '01712345678', fullName: 'Secret Name', addressLine: 'Secret Road' } as Address,
    orderStatus: OrderStatus.SHIPPED,
    statusTimeline: [
      { status: OrderStatus.SHIPPED, timestamp: '2025-03-02T15:00:00.000Z', note: 'internal' },
      { status: OrderStatus.PENDING, timestamp: '2025-03-01T10:00:00.000Z' },
    ],
    subtotal: 20,
    total: 80,
    createdAt: '2025-03-01T10:00:00.000Z',
    ...over,
  } as Order;
}

describe('BD phone normalisation', () => {
  it.each(['01712345678', '+8801712345678', '8801712345678', '+880 1712-345678', '1712345678'])(
    '%s normalises to 01712345678',
    (input) => expect(normalizeBdPhone(input)).toBe('01712345678'),
  );

  it('validates BD mobiles in every accepted form and rejects the rest', () => {
    expect(isValidBdMobile('+8801712345678')).toBe(true);
    expect(isValidBdMobile('01212345678')).toBe(false); // 012 is not a mobile prefix
    expect(isValidBdMobile('0171234567')).toBe(false); // too short
    expect(isValidBdMobile('abc')).toBe(false);
  });
});

describe('validateTrackInput', () => {
  it('requires both fields and a valid BD phone', () => {
    expect(validateTrackInput('', '01712345678')).toBe('orderNumberRequired');
    expect(validateTrackInput('  ', '01712345678')).toBe('orderNumberRequired');
    expect(validateTrackInput('PN-1', '')).toBe('phoneRequired');
    expect(validateTrackInput('PN-1', '12345')).toBe('phoneInvalid');
    expect(validateTrackInput('PN-1', '+8801712345678')).toBeNull();
  });
});

describe('findOrderForTracking', () => {
  const orders = [order(), order({ id: 'order-2', orderNumber: 'PN-OTHER', shippingAddress: { phone: '01999999999' } as Address })];

  it('matches the order number and the shipping phone in any BD format', () => {
    for (const phone of ['01712345678', '+8801712345678', '8801712345678', '01712 345678']) {
      expect(findOrderForTracking(orders, 'PN-20250301-A1B', phone)?.id).toBe('order-1');
    }
  });

  it('ignores case and stray spaces in the order number', () => {
    expect(normalizeOrderNumber(' pn-20250301-a1b ')).toBe('PN-20250301-A1B');
    expect(findOrderForTracking(orders, ' pn-20250301-a1b ', '01712345678')?.id).toBe('order-1');
  });

  it('answers identically (null) for a wrong phone and an unknown order', () => {
    const wrongPhone = findOrderForTracking(orders, 'PN-20250301-A1B', '01711111111');
    const unknownOrder = findOrderForTracking(orders, 'PN-DOESNOTEXIST', '01712345678');
    expect(wrongPhone).toBeNull();
    expect(unknownOrder).toBeNull();
  });

  it('does not match another order phone against this order', () => {
    expect(findOrderForTracking(orders, 'PN-20250301-A1B', '01999999999')).toBeNull();
  });

  it('never matches an empty phone', () => {
    expect(findOrderForTracking([order({ shippingAddress: { phone: '' } as Address })], 'PN-20250301-A1B', '')).toBeNull();
  });
});

describe('toTrackedOrder', () => {
  it('exposes only the public view, oldest status first', () => {
    const tracked = toTrackedOrder(order());
    expect(tracked).toEqual({
      orderNumber: 'PN-20250301-A1B',
      status: OrderStatus.SHIPPED,
      placedAt: '2025-03-01T10:00:00.000Z',
      timeline: [
        { status: OrderStatus.PENDING, timestamp: '2025-03-01T10:00:00.000Z' },
        { status: OrderStatus.SHIPPED, timestamp: '2025-03-02T15:00:00.000Z' },
      ],
      items: [{ productName: 'Napa', quantity: 2 }],
    });
    expect(JSON.stringify(tracked)).not.toMatch(/Secret|internal|price|total/i);
  });
});

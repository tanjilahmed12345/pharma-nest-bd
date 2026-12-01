import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Address, CheckoutPayload, Order, OrderItem } from '@/types';
import { OrderStatus, PaymentMethod, PaymentStatus } from '@/types';

// The service talks to localStorage-backed repositories and the cart service;
// both are replaced so these tests pin only the checkout rules themselves.
const { orderCreate, paymentCreate, clearCart, computeOrderPreview } = vi.hoisted(() => ({
  orderCreate: vi.fn(),
  paymentCreate: vi.fn(),
  clearCart: vi.fn(),
  computeOrderPreview: vi.fn(),
}));

vi.mock('@/repositories', () => ({
  orderRepository: { create: orderCreate },
  paymentRepository: { create: paymentCreate },
}));

vi.mock('@/services/cart', () => ({
  cartService: { clearCart, computeOrderPreview },
}));

import { checkoutService } from '@/services/checkout';
import { AppError } from '@/lib/utils/app-error';
import { DELIVERY_CHARGE, FREE_DELIVERY_THRESHOLD } from '@/lib/constants';
import { COUPONS, computeTotals, evaluateCoupon } from '@/lib/pricing';

function item(overrides: Partial<OrderItem> = {}): OrderItem {
  return {
    productId: 'p1',
    productName: 'Napa',
    genericName: 'Paracetamol',
    manufacturer: 'Beximco',
    strength: '500mg',
    packSize: '10 tablets',
    price: 100,
    quantity: 1,
    isPrescriptionRequired: false,
    image: '/x.jpg',
    ...overrides,
  };
}

function payload(overrides: Partial<CheckoutPayload> = {}): CheckoutPayload {
  return {
    userId: 'u1',
    items: [item()],
    shippingAddress: { id: 'a1' } as Address,
    paymentMethod: PaymentMethod.COD,
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  // Echo what the repository is asked to create, like the real one does (plus an id).
  orderCreate.mockImplementation(async (data: Omit<Order, 'id'>) => ({ id: 'order-1', ...data }));
  paymentCreate.mockResolvedValue({ id: 'pay-1' });
});

describe('checkoutService.validateCoupon', () => {
  it('accepts a known coupon when the subtotal meets the minimum', () => {
    expect(checkoutService.validateCoupon('PHARMA10', 200)).toEqual({
      valid: true,
      discountAmount: 10,
      message: 'Coupon applied! ৳10 discount',
    });
  });

  it('is case-insensitive', () => {
    expect(checkoutService.validateCoupon('welcome50', 500)).toMatchObject({ valid: true, discountAmount: 50 });
  });

  it.each([
    ['PHARMA10', 10, 200],
    ['HEALTH20', 20, 300],
    ['WELCOME50', 50, 500],
  ])('%s gives %i off at its exact minimum of %i', (code, discount, minOrder) => {
    expect(checkoutService.validateCoupon(code, minOrder)).toMatchObject({ valid: true, discountAmount: discount });
  });

  it('rejects a subtotal one taka below the minimum', () => {
    expect(checkoutService.validateCoupon('HEALTH20', 299)).toEqual({
      valid: false,
      discountAmount: 0,
      message: 'Minimum order amount is ৳300',
    });
  });

  it('rejects an unknown coupon', () => {
    expect(checkoutService.validateCoupon('NOPE', 10_000)).toEqual({
      valid: false,
      discountAmount: 0,
      message: 'Invalid coupon code',
    });
  });

  it('rejects the empty string', () => {
    expect(checkoutService.validateCoupon('', 10_000).valid).toBe(false);
  });

  it('does not treat inherited object keys such as "constructor" as coupons', () => {
    expect(checkoutService.validateCoupon('constructor', 1000)).toMatchObject({ valid: false, message: 'Invalid coupon code' });
  });

  it('tolerates surrounding whitespace, like the server route does', () => {
    expect(checkoutService.validateCoupon('  pharma10 ', 200)).toMatchObject({ valid: true, discountAmount: 10 });
  });

  it('delegates to the shared pricing module (the same rules POST /api/orders enforces)', () => {
    for (const code of [...Object.keys(COUPONS), 'nope', '']) {
      for (const subtotal of [0, 199, 200, 299, 300, 499, 500, 10_000]) {
        expect(checkoutService.validateCoupon(code, subtotal)).toEqual(evaluateCoupon(code, subtotal));
      }
    }
  });
});

describe('checkoutService.getOrderPreview', () => {
  it('returns the cart preview', async () => {
    const preview = { items: [item()], itemCount: 1, subtotal: 100 };
    computeOrderPreview.mockResolvedValue(preview);
    await expect(checkoutService.getOrderPreview()).resolves.toBe(preview);
  });

  it('rejects an empty cart with a bad-request AppError', async () => {
    computeOrderPreview.mockResolvedValue({ items: [], itemCount: 0, subtotal: 0 });
    await expect(checkoutService.getOrderPreview()).rejects.toMatchObject({
      name: 'AppError',
      code: 'BAD_REQUEST',
      message: 'Cart is empty',
    });
  });
});

describe('checkoutService.placeOrder validation', () => {
  it('rejects an empty item list', async () => {
    await expect(checkoutService.placeOrder(payload({ items: [] }))).rejects.toMatchObject({
      code: 'BAD_REQUEST',
      message: 'Cart is empty',
    });
    expect(orderCreate).not.toHaveBeenCalled();
  });

  it('rejects a missing shipping address', async () => {
    const bad = payload({ shippingAddress: undefined as unknown as Address });
    await expect(checkoutService.placeOrder(bad)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Shipping address is required',
    });
  });

  it('requires a prescription id when any item is Rx', async () => {
    const bad = payload({ items: [item(), item({ productId: 'p2', isPrescriptionRequired: true })] });
    const err = await checkoutService.placeOrder(bad).catch((e) => e);
    expect(err).toBeInstanceOf(AppError);
    expect(err.message).toBe('Prescription is required for Rx medicines');
    expect(orderCreate).not.toHaveBeenCalled();
  });

  it.each([PaymentMethod.BKASH, PaymentMethod.NAGAD, PaymentMethod.ROCKET])(
    'requires sender number and transaction id for %s',
    async (method) => {
      const noTrx = payload({ paymentMethod: method, senderNumber: '01712345678' });
      const noSender = payload({ paymentMethod: method, transactionId: 'TRX1234' });
      for (const bad of [noTrx, noSender, payload({ paymentMethod: method })]) {
        await expect(checkoutService.placeOrder(bad)).rejects.toMatchObject({
          code: 'VALIDATION_ERROR',
          message: 'Sender number and transaction ID are required for wallet payment',
        });
      }
      expect(orderCreate).not.toHaveBeenCalled();
    }
  );
});

describe('checkoutService.placeOrder totals (current behaviour)', () => {
  it('charges the flat delivery fee below the free-delivery threshold', async () => {
    const order = await checkoutService.placeOrder(payload({ items: [item({ price: 100, quantity: 2 })] }));
    expect(order).toMatchObject({ subtotal: 200, discount: 0, deliveryCharge: DELIVERY_CHARGE, total: 200 + DELIVERY_CHARGE });
  });

  it('makes delivery free at exactly the threshold', async () => {
    const order = await checkoutService.placeOrder(payload({ items: [item({ price: FREE_DELIVERY_THRESHOLD })] }));
    expect(order).toMatchObject({ subtotal: FREE_DELIVERY_THRESHOLD, deliveryCharge: 0, total: FREE_DELIVERY_THRESHOLD });
  });

  it('charges delivery one taka below the threshold', async () => {
    const order = await checkoutService.placeOrder(payload({ items: [item({ price: FREE_DELIVERY_THRESHOLD - 1 })] }));
    expect(order.deliveryCharge).toBe(DELIVERY_CHARGE);
  });

  it('bills the sale price and reports the list-vs-sale difference as discount', async () => {
    const order = await checkoutService.placeOrder(
      payload({ items: [item({ price: 150, discountPrice: 120, quantity: 3 })] })
    );
    expect(order).toMatchObject({ subtotal: 360, discount: 90, deliveryCharge: DELIVERY_CHARGE, total: 360 + DELIVERY_CHARGE });
  });

  it('sums mixed discounted and full-price lines', async () => {
    const order = await checkoutService.placeOrder(
      payload({
        items: [
          item({ productId: 'a', price: 100, discountPrice: 80, quantity: 1 }),
          item({ productId: 'b', price: 50, quantity: 2 }),
        ],
      })
    );
    expect(order).toMatchObject({ subtotal: 180, discount: 20, deliveryCharge: DELIVERY_CHARGE, total: 180 + DELIVERY_CHARGE });
  });

  it('stores the coupon code but does not apply it (pinned: the client mock lags the server, which does apply coupons; P14 moves placeOrder onto computeTotals)', async () => {
    const order = await checkoutService.placeOrder(
      payload({ items: [item({ price: 600 })], couponCode: 'WELCOME50' })
    );
    expect(order.couponCode).toBe('WELCOME50');
    expect(order.total).toBe(600);
    expect(order.discount).toBe(0);
    // The server rule for the same cart, for contrast:
    const server = computeTotals({ lines: [{ price: 600, quantity: 1 }], couponCode: 'WELCOME50' });
    expect(server).toMatchObject({ discount: 50, total: 550 });
  });

  it('trusts the client-supplied item prices (pinned: the localStorage mock cannot reprice; POST /api/orders recomputes from the DB)', async () => {
    const order = await checkoutService.placeOrder(payload({ items: [item({ price: 1 })] }));
    expect(order.subtotal).toBe(1);
  });

  it.each([
    ['one full-price line', [item({ price: 100, quantity: 2 })]],
    ['sale price', [item({ price: 150, discountPrice: 120, quantity: 3 })]],
    ['mixed lines', [item({ productId: 'a', price: 100, discountPrice: 80 }), item({ productId: 'b', price: 50, quantity: 2 })]],
    ['exactly at the free-delivery threshold', [item({ price: FREE_DELIVERY_THRESHOLD })]],
    ['just below the threshold', [item({ price: FREE_DELIVERY_THRESHOLD - 1 })]],
  ])('agrees with the shared computeTotals without a coupon: %s', async (_name, items) => {
    const order = await checkoutService.placeOrder(payload({ items }));
    const shared = computeTotals({ lines: items.map((i) => ({ price: i.price, discountPrice: i.discountPrice, quantity: i.quantity })) });
    expect(order.subtotal).toBe(shared.subtotal);
    expect(order.deliveryCharge).toBe(shared.deliveryCharge);
    expect(order.total).toBe(shared.total);
    // Known difference: the mock stores product savings in `discount`; the server stores the coupon discount only.
    expect(order.discount).toBe(shared.productSavings);
  });
});

describe('checkoutService.placeOrder lifecycle', () => {
  it('starts a non-Rx COD order as pending with COD_PENDING payment and no payment record', async () => {
    const order = await checkoutService.placeOrder(payload());
    expect(order.orderStatus).toBe(OrderStatus.PENDING);
    expect(order.paymentStatus).toBe(PaymentStatus.COD_PENDING);
    expect(order.statusTimeline).toHaveLength(1);
    expect(order.statusTimeline[0].status).toBe(OrderStatus.PENDING);
    expect(order.orderNumber).toMatch(/^PN-\d{8}-[A-Z0-9]{1,3}$/);
    expect(paymentCreate).not.toHaveBeenCalled();
    expect(clearCart).toHaveBeenCalledTimes(1);
  });

  it('starts an Rx order in prescription review', async () => {
    const order = await checkoutService.placeOrder(
      payload({ items: [item({ isPrescriptionRequired: true })], prescriptionId: 'rx-1' })
    );
    expect(order.orderStatus).toBe(OrderStatus.PRESCRIPTION_REVIEW_PENDING);
    expect(order.statusTimeline[0].status).toBe(OrderStatus.PRESCRIPTION_REVIEW_PENDING);
    expect(order.prescriptionId).toBe('rx-1');
  });

  it('records a submitted payment for a wallet order, for the order total', async () => {
    const order = await checkoutService.placeOrder(
      payload({
        items: [item({ price: 100 })],
        paymentMethod: PaymentMethod.BKASH,
        senderNumber: '01712345678',
        transactionId: 'TRX1234',
      })
    );
    expect(order.paymentStatus).toBe(PaymentStatus.SUBMITTED);
    expect(paymentCreate).toHaveBeenCalledWith({
      orderId: 'order-1',
      userId: 'u1',
      method: PaymentMethod.BKASH,
      senderNumber: '01712345678',
      transactionId: 'TRX1234',
      amount: 100 + DELIVERY_CHARGE,
      status: PaymentStatus.SUBMITTED,
    });
    expect(clearCart).toHaveBeenCalledTimes(1);
  });

  it('does not clear the cart when order creation fails', async () => {
    orderCreate.mockRejectedValueOnce(new Error('storage full'));
    await expect(checkoutService.placeOrder(payload())).rejects.toThrow('storage full');
    expect(clearCart).not.toHaveBeenCalled();
  });
});

import { describe, expect, it } from 'vitest';
import { base32, generateOrderNumber, ORDER_NUMBER_PATTERN } from '@/lib/server/order-number';
import { isValidBdMobile, normalizeBdPhone, phonesMatch } from '@/lib/server/phone';
import { createRateLimiter } from '@/lib/server/rate-limit';
import { handleRouteError } from '@/lib/server/http';
import { AppError } from '@/lib/utils/app-error';
import {
  addressUpdateSchema,
  cartAddSchema,
  createOrderSchema,
  productUpdateSchema,
  safeUrlSchema,
  transactionIdSchema,
} from '@/lib/server/schemas';

describe('order numbers', () => {
  it('encodes known bytes as Crockford base32', () => {
    expect(base32(new Uint8Array([0, 0, 0, 0, 0]))).toBe('00000000');
    expect(base32(new Uint8Array([255, 255, 255, 255, 255]))).toBe('ZZZZZZZZ');
    expect(base32(new Uint8Array(8))).toHaveLength(13);
  });

  it('is random, well formed and unique across many draws', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 2000; i++) {
      const n = generateOrderNumber();
      expect(n).toMatch(/^PN-[0-9A-HJKMNP-TV-Z]{13}$/);
      expect(ORDER_NUMBER_PATTERN.test(n)).toBe(true);
      seen.add(n);
    }
    expect(seen.size).toBe(2000);
  });

  it('also accepts legacy sequential numbers for tracking', () => {
    expect(ORDER_NUMBER_PATTERN.test('PN-000123')).toBe(true);
    expect(ORDER_NUMBER_PATTERN.test('pn-1')).toBe(false);
    expect(ORDER_NUMBER_PATTERN.test("PN-1' OR 1=1")).toBe(false);
  });
});

describe('phone normalisation', () => {
  it('maps every common form to 01XXXXXXXXX', () => {
    for (const input of ['01712345678', '+8801712345678', '8801712345678', '+880 1712-345678', '1712345678']) {
      expect(normalizeBdPhone(input)).toBe('01712345678');
    }
  });

  it('matches across formats and never matches empty or different numbers', () => {
    expect(phonesMatch('+8801712345678', '01712345678')).toBe(true);
    expect(phonesMatch('01712345679', '01712345678')).toBe(false);
    expect(phonesMatch('', '')).toBe(false);
    expect(phonesMatch('abc', 'def')).toBe(false);
  });

  it('validates mobile numbers', () => {
    expect(isValidBdMobile('01712345678')).toBe(true);
    expect(isValidBdMobile('01212345678')).toBe(false);
    expect(isValidBdMobile('0171234')).toBe(false);
  });
});

describe('rate limiter', () => {
  it('blocks after the limit and resets after the window', () => {
    let now = 1_000;
    const limiter = createRateLimiter({ limit: 2, windowMs: 1_000, now: () => now });
    expect(limiter.hit('a').allowed).toBe(true);
    expect(limiter.hit('a').allowed).toBe(true);
    const blocked = limiter.hit('a');
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
    expect(limiter.hit('b').allowed).toBe(true);
    now += 1_001;
    expect(limiter.hit('a').allowed).toBe(true);
  });

  it('bounds memory when many distinct keys arrive', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, maxKeys: 5 });
    for (let i = 0; i < 50; i++) limiter.hit(`ip-${i}`);
    // oldest keys were evicted, so the first one gets a fresh window
    expect(limiter.hit('ip-0').allowed).toBe(true);
  });
});

describe('handleRouteError', () => {
  const body = async (res: Response) => (await res.json()) as { success: boolean; error: string };

  it('maps Prisma P2025 to 404, P2002 to 409 and P2003 to 409', async () => {
    const make = (code: string) => Object.assign(new Error('secret sql details'), { name: 'PrismaClientKnownRequestError', code });
    const notFound = handleRouteError(make('P2025'), 't');
    expect(notFound.status).toBe(404);
    expect(handleRouteError(make('P2002'), 't').status).toBe(409);
    expect(handleRouteError(make('P2003'), 't').status).toBe(409);
    expect(JSON.stringify(await body(notFound))).not.toContain('secret');
  });

  it('maps auth errors and AppError, and hides unknown error details', async () => {
    expect(handleRouteError(new Error('Unauthorized'), 't').status).toBe(401);
    expect(handleRouteError(new Error('Forbidden'), 't').status).toBe(403);
    expect(handleRouteError(AppError.conflict('x'), 't').status).toBe(409);
    const res = handleRouteError(new Error('password=hunter2 in query'), 't', 'Failed to do it');
    expect(res.status).toBe(500);
    expect(await body(res)).toEqual({ success: false, error: 'Failed to do it' });
  });
});

describe('request schemas', () => {
  it('rejects unknown keys (mass assignment) on strict schemas', () => {
    expect(addressUpdateSchema.safeParse({ fullName: 'Rahim Uddin', userId: 'x' }).success).toBe(false);
    expect(addressUpdateSchema.safeParse({ orders: { connect: [{ id: 'victim' }] } }).success).toBe(false);
    expect(addressUpdateSchema.safeParse({}).success).toBe(false);
    expect(productUpdateSchema.safeParse({ price: 10, createdAt: '2020-01-01' }).success).toBe(false);
    expect(cartAddSchema.safeParse({ productId: 'p1', userId: 'u2' }).success).toBe(false);
  });

  it('normalises phones and accepts a valid address patch', () => {
    const parsed = addressUpdateSchema.parse({ phone: '+8801712345678', alternatePhone: '' });
    expect(parsed).toMatchObject({ phone: '01712345678', alternatePhone: null });
  });

  it('bounds order quantities and line counts', () => {
    const base = { shippingAddressId: 'a', paymentMethod: 'cod' };
    const ok = (quantity: unknown) =>
      createOrderSchema.safeParse({ ...base, items: [{ productId: 'p', quantity }] }).success;
    expect(ok(1)).toBe(true);
    expect(ok(100)).toBe(true);
    for (const bad of [0, -5, 101, 1.5, '3', null, Number.NaN]) expect(ok(bad)).toBe(false);
    expect(createOrderSchema.safeParse({ ...base, items: [] }).success).toBe(false);
  });

  it('ignores client-sent prices on orders', () => {
    const parsed = createOrderSchema.parse({
      shippingAddressId: 'a',
      paymentMethod: 'cod',
      total: 1,
      items: [{ productId: 'p', quantity: 1, price: 1, isPrescriptionRequired: false }],
    });
    expect(parsed.items[0]).toEqual({ productId: 'p', quantity: 1 });
    expect('total' in parsed).toBe(false);
  });

  it('only allows https or site-relative URLs', () => {
    expect(safeUrlSchema.safeParse('https://cdn.example.com/a.jpg').success).toBe(true);
    expect(safeUrlSchema.safeParse('/products/a.jpg').success).toBe(true);
    for (const bad of ['javascript:alert(1)', 'http://example.com/a.jpg', '//evil.com/a.jpg', 'data:image/png;base64,AA', 'https://u:p@example.com/']) {
      expect(safeUrlSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('uppercases and restricts transaction ids', () => {
    expect(transactionIdSchema.parse(' 8n7a6b5c ')).toBe('8N7A6B5C');
    expect(transactionIdSchema.safeParse('ab').success).toBe(false);
    expect(transactionIdSchema.safeParse("x'; DROP").success).toBe(false);
  });
});

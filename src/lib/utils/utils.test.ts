import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  cn,
  formatDate,
  formatPrice,
  generateId,
  generateOrderNumber,
  getDiscountPercentage,
  getErrorMessage,
  nowISO,
  slugify,
  truncate,
} from '@/lib/utils';
import { AppError } from '@/lib/utils/app-error';
import {
  CURRENCY,
  DELIVERY_CHARGE,
  FREE_DELIVERY_THRESHOLD,
  MERCHANT_INFO,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  PRESCRIPTION_STATUS_LABELS,
} from '@/lib/constants';
import { OrderStatus, PaymentStatus, PrescriptionStatus } from '@/types';

afterEach(() => {
  vi.useRealTimers();
});

describe('cn', () => {
  it('joins truthy classes and drops falsy ones', () => {
    expect(cn('a', false && 'b', undefined, 'c')).toBe('a c');
  });

  it('lets the later Tailwind class win a conflict', () => {
    expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4');
  });
});

describe('formatPrice', () => {
  it('prefixes the taka sign and always shows two decimals', () => {
    expect(formatPrice(100)).toBe('৳100.00');
    expect(formatPrice(99.5)).toBe('৳99.50');
    expect(formatPrice(0)).toBe('৳0.00');
  });

  it('rounds to two decimals', () => {
    expect(formatPrice(1.005)).toBe('৳1.00'); // float representation of 1.005 is below the midpoint
    expect(formatPrice(2.349)).toBe('৳2.35');
  });
});

describe('formatDate', () => {
  it('returns a non-empty localized string containing the year', () => {
    expect(formatDate('2026-11-05T10:00:00.000Z')).toMatch(/2026/);
  });
});

describe('slugify', () => {
  it.each([
    ['Napa Extra 500mg', 'napa-extra-500mg'],
    ['  Trim  me  ', 'trim-me'],
    ['Under_score and-dash', 'under-score-and-dash'],
    ['Symbols! & (parens)', 'symbols-parens'],
    ['--leading and trailing--', 'leading-and-trailing'],
    ['', ''],
  ])('%j -> %j', (input, expected) => {
    expect(slugify(input)).toBe(expected);
  });

  it('drops non-ASCII letters (pinned: Bangla names slugify to an empty string)', () => {
    expect(slugify('প্যারাসিটামল')).toBe('');
  });
});

describe('getDiscountPercentage', () => {
  it('rounds the percentage off', () => {
    expect(getDiscountPercentage(100, 80)).toBe(20);
    expect(getDiscountPercentage(150, 100)).toBe(33);
  });

  it.each([
    [100, 0],
    [100, 100],
    [100, 120],
  ])('returns 0 for price %i and discountPrice %i', (price, discountPrice) => {
    expect(getDiscountPercentage(price, discountPrice)).toBe(0);
  });
});

describe('truncate', () => {
  it('leaves short strings alone, including exactly maxLength', () => {
    expect(truncate('hello', 5)).toBe('hello');
    expect(truncate('hi', 5)).toBe('hi');
  });

  it('cuts and appends an ellipsis', () => {
    expect(truncate('hello world', 5)).toBe('hello...');
  });
});

describe('generators', () => {
  it('generateOrderNumber follows PN-<8 digits>-<3 chars>', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
    expect(generateOrderNumber()).toMatch(/^PN-\d{8}-[A-Z0-9]{3}$/);
  });

  it('generateId returns distinct ids', () => {
    const ids = new Set(Array.from({ length: 50 }, () => generateId()));
    expect(ids.size).toBe(50);
  });

  it('nowISO returns the current time as an ISO string', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-04T05:06:07.000Z'));
    expect(nowISO()).toBe('2026-03-04T05:06:07.000Z');
  });
});

describe('getErrorMessage', () => {
  it('uses the message of an Error', () => {
    expect(getErrorMessage(new Error('boom'), 'fallback')).toBe('boom');
    expect(getErrorMessage(AppError.notFound('Order'), 'fallback')).toBe('Order not found');
  });

  it.each([[undefined], [null], ['a string'], [{ message: 'plain object' }], [42]])(
    'falls back for the non-Error value %j',
    (value) => {
      expect(getErrorMessage(value, 'fallback')).toBe('fallback');
    }
  );

  it('falls back for an Error with an empty message', () => {
    expect(getErrorMessage(new Error(''), 'fallback')).toBe('fallback');
  });
});

describe('AppError', () => {
  it.each([
    ['unauthorized', AppError.unauthorized(), 'UNAUTHORIZED', 401],
    ['forbidden', AppError.forbidden(), 'FORBIDDEN', 403],
    ['notFound', AppError.notFound('Order'), 'NOT_FOUND', 404],
    ['validation', AppError.validation('bad'), 'VALIDATION_ERROR', 422],
    ['conflict', AppError.conflict('dup'), 'CONFLICT', 409],
    ['badRequest', AppError.badRequest('bad'), 'BAD_REQUEST', 400],
  ])('%s carries its code and status', (_name, err, code, status) => {
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe('AppError');
    expect(err.code).toBe(code);
    expect(err.statusCode).toBe(status);
  });
});

describe('constants', () => {
  it('pins the delivery rules', () => {
    expect(CURRENCY).toBe('৳');
    expect(DELIVERY_CHARGE).toBe(60);
    expect(FREE_DELIVERY_THRESHOLD).toBe(500);
  });

  it('has a label for every order, payment and prescription status', () => {
    for (const s of Object.values(OrderStatus)) expect(ORDER_STATUS_LABELS[s], `order ${s}`).toBeTruthy();
    for (const s of Object.values(PaymentStatus)) expect(PAYMENT_STATUS_LABELS[s], `payment ${s}`).toBeTruthy();
    for (const s of Object.values(PrescriptionStatus)) expect(PRESCRIPTION_STATUS_LABELS[s], `rx ${s}`).toBeTruthy();
  });

  it('has no label keys that are not real statuses', () => {
    expect(Object.keys(ORDER_STATUS_LABELS).sort()).toEqual(Object.values(OrderStatus).sort());
    expect(Object.keys(PAYMENT_STATUS_LABELS).sort()).toEqual(Object.values(PaymentStatus).sort());
    expect(Object.keys(PRESCRIPTION_STATUS_LABELS).sort()).toEqual(Object.values(PrescriptionStatus).sort());
  });

  it('merchant instructions mention the merchant number they advertise', () => {
    for (const [name, info] of Object.entries(MERCHANT_INFO)) {
      expect(info.instructions.join(' '), name).toContain(info.merchantNumber);
    }
  });
});

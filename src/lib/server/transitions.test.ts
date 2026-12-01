import { describe, expect, it } from 'vitest';
import {
  ORDER_PAYMENT_STATUS_TRANSITIONS,
  ORDER_STATUS_TRANSITIONS,
  PAYMENT_SUBMISSION_TRANSITIONS,
  PRESCRIPTION_STATUS_TRANSITIONS,
  canTransition,
} from '@/lib/server/transitions';
import { orderStatusSchema, paymentStatusSchema, prescriptionStatusSchema } from '@/lib/server/schemas';

describe('transition tables are complete', () => {
  it('cover every enum value as a source and only reference valid targets', () => {
    const cases = [
      [ORDER_STATUS_TRANSITIONS, orderStatusSchema.options],
      [PRESCRIPTION_STATUS_TRANSITIONS, prescriptionStatusSchema.options],
      [PAYMENT_SUBMISSION_TRANSITIONS, paymentStatusSchema.options],
    ] as const;
    for (const [table, options] of cases) {
      expect(Object.keys(table).sort()).toEqual([...options].sort());
      for (const targets of Object.values(table)) {
        for (const target of targets as readonly string[]) {
          expect(options as readonly string[]).toContain(target);
        }
      }
    }
  });
});

describe('order status', () => {
  it('allows the happy path', () => {
    const path = ['pending', 'approved', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered'] as const;
    for (let i = 0; i < path.length - 1; i++) {
      expect(canTransition(ORDER_STATUS_TRANSITIONS, path[i], path[i + 1])).toBe(true);
    }
  });

  it('allows the Rx review path', () => {
    expect(canTransition(ORDER_STATUS_TRANSITIONS, 'prescription_review_pending', 'approved')).toBe(true);
    expect(canTransition(ORDER_STATUS_TRANSITIONS, 'prescription_review_pending', 'shipped')).toBe(false);
  });

  it('forbids skipping and going backwards', () => {
    expect(canTransition(ORDER_STATUS_TRANSITIONS, 'pending', 'delivered')).toBe(false);
    expect(canTransition(ORDER_STATUS_TRANSITIONS, 'shipped', 'processing')).toBe(false);
    expect(canTransition(ORDER_STATUS_TRANSITIONS, 'processing', 'pending')).toBe(false);
  });

  it('treats delivered, cancelled and rejected as terminal, and forbids self transitions', () => {
    for (const status of ['delivered', 'cancelled', 'rejected'] as const) {
      for (const target of orderStatusSchema.options) {
        expect(canTransition(ORDER_STATUS_TRANSITIONS, status, target)).toBe(false);
      }
    }
    expect(canTransition(ORDER_STATUS_TRANSITIONS, 'pending', 'pending')).toBe(false);
  });

  it('can cancel until delivery', () => {
    for (const status of ['pending', 'approved', 'processing', 'packed', 'shipped', 'out_for_delivery'] as const) {
      expect(canTransition(ORDER_STATUS_TRANSITIONS, status, 'cancelled')).toBe(true);
    }
  });

  it('returns false for unknown statuses instead of throwing', () => {
    expect(canTransition(ORDER_STATUS_TRANSITIONS, 'bogus' as never, 'pending')).toBe(false);
  });
});

describe('prescription status', () => {
  it('lets a pending prescription be decided', () => {
    for (const target of ['approved', 'rejected', 'needs_clarification'] as const) {
      expect(canTransition(PRESCRIPTION_STATUS_TRANSITIONS, 'pending', target)).toBe(true);
    }
  });

  it('keeps approved final and does not approve a rejected one directly', () => {
    for (const target of prescriptionStatusSchema.options) {
      expect(canTransition(PRESCRIPTION_STATUS_TRANSITIONS, 'approved', target)).toBe(false);
    }
    expect(canTransition(PRESCRIPTION_STATUS_TRANSITIONS, 'rejected', 'approved')).toBe(false);
    expect(canTransition(PRESCRIPTION_STATUS_TRANSITIONS, 'rejected', 'pending')).toBe(true);
  });
});

describe('payment status', () => {
  it('never regresses a verified payment', () => {
    for (const table of [PAYMENT_SUBMISSION_TRANSITIONS, ORDER_PAYMENT_STATUS_TRANSITIONS]) {
      for (const target of paymentStatusSchema.options) {
        expect(canTransition(table, 'verified', target)).toBe(false);
      }
    }
  });

  it('lets a submission be verified or rejected, and a rejected one re-verified', () => {
    expect(canTransition(PAYMENT_SUBMISSION_TRANSITIONS, 'submitted', 'verified')).toBe(true);
    expect(canTransition(PAYMENT_SUBMISSION_TRANSITIONS, 'submitted', 'rejected')).toBe(true);
    expect(canTransition(PAYMENT_SUBMISSION_TRANSITIONS, 'rejected', 'verified')).toBe(true);
    expect(canTransition(PAYMENT_SUBMISSION_TRANSITIONS, 'submitted', 'pending')).toBe(false);
  });

  it('lets COD be marked collected', () => {
    expect(canTransition(ORDER_PAYMENT_STATUS_TRANSITIONS, 'cod_pending', 'verified')).toBe(true);
    expect(canTransition(ORDER_PAYMENT_STATUS_TRANSITIONS, 'cod_pending', 'submitted')).toBe(false);
  });
});

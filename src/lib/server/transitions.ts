/**
 * Status transition tables for admin-driven changes. Pure, no I/O.
 * A status that is missing from a table, or maps to an empty list, is terminal.
 */
import type { OrderStatus, PaymentStatus, PrescriptionStatus } from '@prisma/client';

export type TransitionTable<S extends string> = Readonly<Record<S, readonly S[]>>;

export const ORDER_STATUS_TRANSITIONS: TransitionTable<OrderStatus> = {
  pending: ['approved', 'processing', 'cancelled', 'rejected'],
  prescription_review_pending: ['approved', 'cancelled', 'rejected'],
  approved: ['processing', 'cancelled'],
  processing: ['packed', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['out_for_delivery', 'delivered', 'cancelled'],
  out_for_delivery: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
  rejected: [],
};

export const PRESCRIPTION_STATUS_TRANSITIONS: TransitionTable<PrescriptionStatus> = {
  pending: ['approved', 'rejected', 'needs_clarification'],
  needs_clarification: ['pending', 'approved', 'rejected'],
  // An approved prescription may already back live orders, so it is final.
  approved: [],
  // A mis-click can be reopened for review, but never approved directly.
  rejected: ['pending'],
};

/** Transitions for a payment submission reviewed by an admin. Verified is final: it never regresses. */
export const PAYMENT_SUBMISSION_TRANSITIONS: TransitionTable<PaymentStatus> = {
  pending: ['verified', 'rejected'],
  submitted: ['verified', 'rejected'],
  rejected: ['verified'],
  verified: [],
  cod_pending: [],
};

/** Transitions for Order.paymentStatus when an admin edits it on the order. */
export const ORDER_PAYMENT_STATUS_TRANSITIONS: TransitionTable<PaymentStatus> = {
  pending: ['submitted', 'verified', 'rejected'],
  cod_pending: ['verified', 'rejected'],
  submitted: ['verified', 'rejected'],
  rejected: ['submitted', 'verified'],
  verified: [],
};

export function canTransition<S extends string>(
  table: TransitionTable<S>,
  from: S,
  to: S,
): boolean {
  const allowed = table[from];
  return Array.isArray(allowed) && (allowed as readonly S[]).includes(to);
}

/** Order statuses after which stock goes back on the shelf. */
export const STOCK_RELEASING_ORDER_STATUSES: readonly OrderStatus[] = ['cancelled', 'rejected'];

/** Order statuses that do not need an approved prescription for an Rx order. */
export const RX_EXEMPT_ORDER_STATUSES: readonly OrderStatus[] = ['cancelled', 'rejected'];

/**
 * Admin order status helpers. The allowed moves come straight from the server's
 * transition table (pure, type-only Prisma import), so the buttons the admin
 * sees can never offer a status the API would reject.
 */
import type { OrderStatus as ServerOrderStatus } from '@prisma/client';
import { ORDER_STATUS_TRANSITIONS } from '@/lib/server/transitions';
import { OrderStatus } from '@/types';

/** The statuses an order may move to from `from`. Empty for a terminal order. */
export function getNextOrderStatuses(from: OrderStatus): OrderStatus[] {
  const next = ORDER_STATUS_TRANSITIONS[from as ServerOrderStatus] ?? [];
  return next.map((s) => s as OrderStatus);
}

export function isTerminalOrderStatus(status: OrderStatus): boolean {
  return getNextOrderStatuses(status).length === 0;
}

/** Moves that end the order for good: confirm first. */
export function isDestructiveOrderStatus(status: OrderStatus): boolean {
  return status === OrderStatus.CANCELLED || status === OrderStatus.REJECTED;
}

/** The normal forward route of an order, used to show what is still to come. */
const MAIN_FLOW: readonly OrderStatus[] = [
  OrderStatus.PENDING,
  OrderStatus.APPROVED,
  OrderStatus.PROCESSING,
  OrderStatus.PACKED,
  OrderStatus.SHIPPED,
  OrderStatus.OUT_FOR_DELIVERY,
  OrderStatus.DELIVERED,
];

/** Steps still ahead of an order on the normal route. Empty once it is terminal. */
export function getUpcomingOrderStatuses(current: OrderStatus): OrderStatus[] {
  if (isTerminalOrderStatus(current)) return [];
  // An Rx review order joins the main route at "approved".
  const from = current === OrderStatus.PRESCRIPTION_REVIEW_PENDING ? OrderStatus.PENDING : current;
  const idx = MAIN_FLOW.indexOf(from);
  return idx === -1 ? [] : MAIN_FLOW.slice(idx + 1);
}

/** The single "advance" action to highlight: the first valid move that is not a cancel/reject. */
export function getPrimaryNextStatus(from: OrderStatus): OrderStatus | null {
  return getNextOrderStatuses(from).find((s) => !isDestructiveOrderStatus(s)) ?? null;
}

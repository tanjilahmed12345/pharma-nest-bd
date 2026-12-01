import type { Order } from '@/types';
import { OrderStatus } from '@/types';
import { effectiveUnitPrice, roundMoney } from '@/lib/pricing';

/**
 * How much the customer saved on an order: product discounts (list price minus the price
 * actually charged) plus the coupon. Order.subtotal is already net of product discounts.
 */
export function getOrderSavings(order: Pick<Order, 'items' | 'discount'>): number {
  const productSavings = order.items.reduce(
    (sum, i) => sum + (i.price - effectiveUnitPrice(i.price, i.discountPrice)) * i.quantity,
    0,
  );
  return roundMoney(productSavings + Math.max(0, order.discount || 0));
}

/** Cancelled and rejected orders end the flow and are drawn differently. */
export function isTerminalFailure(status: OrderStatus | string): boolean {
  return status === OrderStatus.CANCELLED || status === OrderStatus.REJECTED;
}

/** Timeline entries oldest first, whatever order the repository returned them in. */
export function sortTimeline<T extends { timestamp: string }>(timeline: T[]): T[] {
  return [...timeline].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

import type { Order, OrderStatus } from '@/types';
import { isValidBdMobile, phonesMatch } from '@/lib/server/phone';
import { sortTimeline } from './order-view';

/**
 * What public order tracking may reveal. Mirrors GET /api/orders/track (order number,
 * status, placed date, timeline, item names and quantities): no prices, address or notes.
 */
export interface TrackedOrder {
  orderNumber: string;
  status: OrderStatus;
  placedAt: string;
  timeline: { status: OrderStatus; timestamp: string }[];
  items: { productName: string; quantity: number }[];
}

export type TrackInputError = 'orderNumberRequired' | 'phoneRequired' | 'phoneInvalid';

export function normalizeOrderNumber(input: string): string {
  return input.replace(/\s+/g, '').toUpperCase();
}

/** Client-side form checks only; the server re-validates and answers a uniform "not found". */
export function validateTrackInput(orderNumber: string, phone: string): TrackInputError | null {
  if (!normalizeOrderNumber(orderNumber)) return 'orderNumberRequired';
  if (!phone.trim()) return 'phoneRequired';
  if (!isValidBdMobile(phone)) return 'phoneInvalid';
  return null;
}

/**
 * Find the order for a number + phone pair. An unknown number and a wrong phone both
 * return null, so a caller can not tell them apart (order numbers can not be probed).
 */
export function findOrderForTracking(orders: Order[], orderNumber: string, phone: string): Order | null {
  const wanted = normalizeOrderNumber(orderNumber);
  if (!wanted || !phone.trim()) return null;
  const order = orders.find((o) => o.orderNumber.toUpperCase() === wanted);
  if (!order || !order.shippingAddress || !phonesMatch(phone, order.shippingAddress.phone)) return null;
  return order;
}

export function toTrackedOrder(order: Order): TrackedOrder {
  return {
    orderNumber: order.orderNumber,
    status: order.orderStatus,
    placedAt: order.createdAt,
    timeline: sortTimeline(order.statusTimeline).map(({ status, timestamp }) => ({ status, timestamp })),
    items: order.items.map(({ productName, quantity }) => ({ productName, quantity })),
  };
}

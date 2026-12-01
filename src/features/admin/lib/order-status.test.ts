import { describe, expect, it } from 'vitest';
import { ORDER_STATUS_TRANSITIONS } from '@/lib/server/transitions';
import { orderStatusSchema } from '@/lib/server/schemas';
import { OrderStatus } from '@/types';
import {
  getNextOrderStatuses,
  getPrimaryNextStatus,
  getUpcomingOrderStatuses,
  isDestructiveOrderStatus,
  isTerminalOrderStatus,
} from './order-status';

describe('order status options come from the server transition table', () => {
  it('the client enum and the server table cover exactly the same statuses', () => {
    expect(Object.values(OrderStatus).sort()).toEqual(Object.keys(ORDER_STATUS_TRANSITIONS).sort());
    expect(Object.values(OrderStatus).sort()).toEqual([...orderStatusSchema.options].sort());
  });

  it('offers exactly the transitions the table allows for every status', () => {
    for (const status of Object.values(OrderStatus)) {
      const expected = [...(ORDER_STATUS_TRANSITIONS as Record<string, readonly string[]>)[status]];
      expect(getNextOrderStatuses(status)).toEqual(expected);
    }
  });

  it('never offers the current status or a status the table forbids', () => {
    for (const status of Object.values(OrderStatus)) {
      const next = getNextOrderStatuses(status);
      expect(next).not.toContain(status);
    }
    expect(getNextOrderStatuses(OrderStatus.PENDING)).not.toContain(OrderStatus.DELIVERED);
    expect(getNextOrderStatuses(OrderStatus.PACKED)).not.toContain(OrderStatus.PENDING);
    expect(getNextOrderStatuses(OrderStatus.PRESCRIPTION_REVIEW_PENDING)).not.toContain(OrderStatus.PROCESSING);
  });

  it('offers nothing from a terminal status', () => {
    for (const status of [OrderStatus.DELIVERED, OrderStatus.CANCELLED, OrderStatus.REJECTED]) {
      expect(getNextOrderStatuses(status)).toEqual([]);
      expect(isTerminalOrderStatus(status)).toBe(true);
    }
    expect(isTerminalOrderStatus(OrderStatus.SHIPPED)).toBe(false);
  });

  it('flags cancel and reject as the moves that need confirmation', () => {
    expect(isDestructiveOrderStatus(OrderStatus.CANCELLED)).toBe(true);
    expect(isDestructiveOrderStatus(OrderStatus.REJECTED)).toBe(true);
    expect(isDestructiveOrderStatus(OrderStatus.APPROVED)).toBe(false);
  });

  it('highlights the first forward move as primary', () => {
    expect(getPrimaryNextStatus(OrderStatus.PENDING)).toBe(OrderStatus.APPROVED);
    expect(getPrimaryNextStatus(OrderStatus.PROCESSING)).toBe(OrderStatus.PACKED);
    expect(getPrimaryNextStatus(OrderStatus.DELIVERED)).toBeNull();
  });
});

describe('upcoming steps on the timeline', () => {
  it('lists the rest of the normal route', () => {
    expect(getUpcomingOrderStatuses(OrderStatus.PACKED)).toEqual([
      OrderStatus.SHIPPED,
      OrderStatus.OUT_FOR_DELIVERY,
      OrderStatus.DELIVERED,
    ]);
  });

  it('joins an Rx-review order at approved', () => {
    expect(getUpcomingOrderStatuses(OrderStatus.PRESCRIPTION_REVIEW_PENDING)[0]).toBe(OrderStatus.APPROVED);
  });

  it('is empty once the order is finished', () => {
    expect(getUpcomingOrderStatuses(OrderStatus.DELIVERED)).toEqual([]);
    expect(getUpcomingOrderStatuses(OrderStatus.CANCELLED)).toEqual([]);
    expect(getUpcomingOrderStatuses(OrderStatus.REJECTED)).toEqual([]);
  });
});

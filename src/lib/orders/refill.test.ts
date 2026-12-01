import { describe, expect, it } from 'vitest';
import type { Order, OrderItem, Product } from '@/types';
import { DosageForm, OrderStatus } from '@/types';
import {
  canSetRefillReminder,
  createRefillReminder,
  getRefillItems,
  isChronicUseItem,
  isReminderDue,
  partitionDueReminders,
} from './refill';
import { getOrderSavings, isTerminalFailure, sortTimeline } from './order-view';

function item(productId: string, over: Partial<OrderItem> = {}): OrderItem {
  return {
    productId,
    productName: `Name ${productId}`,
    genericName: '',
    manufacturer: '',
    strength: '',
    packSize: '10 tablets/strip',
    price: 100,
    quantity: 1,
    isPrescriptionRequired: false,
    image: '',
    ...over,
  };
}

const products = (...list: Partial<Product>[]) => new Map(list.map((p) => [p.id!, p as Product] as const));

describe('isChronicUseItem', () => {
  it('uses the catalogue dosage form first: tablets and capsules, OTC or Rx', () => {
    expect(isChronicUseItem(item('a'), DosageForm.TABLET)).toBe(true);
    expect(isChronicUseItem(item('a', { isPrescriptionRequired: true }), DosageForm.CAPSULE)).toBe(true);
    expect(isChronicUseItem(item('a'), DosageForm.SYRUP)).toBe(false);
    expect(isChronicUseItem(item('a'), DosageForm.INJECTION)).toBe(false);
  });

  it('trusts the catalogue over the pack text', () => {
    expect(isChronicUseItem(item('a', { packSize: '10 tablets/strip' }), DosageForm.CREAM)).toBe(false);
  });

  it('falls back to the pack size text when the product left the catalogue', () => {
    expect(isChronicUseItem(item('a', { packSize: '10 tablets/strip' }), undefined)).toBe(true);
    expect(isChronicUseItem(item('a', { packSize: '30 capsules' }), null)).toBe(true);
    expect(isChronicUseItem(item('a', { packSize: '200ml bottle' }), undefined)).toBe(false);
  });
});

describe('canSetRefillReminder', () => {
  const catalogue = products({ id: 'tab', dosageForm: DosageForm.TABLET }, { id: 'syr', dosageForm: DosageForm.SYRUP });
  const order = (status: OrderStatus, ...ids: string[]) =>
    ({ orderStatus: status, items: ids.map((id) => item(id, { packSize: id })) }) as Pick<Order, 'orderStatus' | 'items'>;

  it('is true only for delivered orders with a chronic-use item', () => {
    expect(canSetRefillReminder(order(OrderStatus.DELIVERED, 'tab', 'syr'), catalogue)).toBe(true);
    expect(canSetRefillReminder(order(OrderStatus.DELIVERED, 'syr'), catalogue)).toBe(false);
    expect(canSetRefillReminder(order(OrderStatus.SHIPPED, 'tab'), catalogue)).toBe(false);
    expect(canSetRefillReminder(order(OrderStatus.CANCELLED, 'tab'), catalogue)).toBe(false);
  });

  it('lists just the chronic-use items', () => {
    const o = order(OrderStatus.DELIVERED, 'tab', 'syr');
    expect(getRefillItems(o, catalogue).map((i) => i.productId)).toEqual(['tab']);
  });
});

describe('refill reminder due logic', () => {
  const now = new Date('2026-01-10T12:00:00.000Z');
  const make = (days: number, orderId = 'o1', at = now) =>
    createRefillReminder({ id: orderId, orderNumber: `PN-${orderId}` }, [item('a'), item('a'), item('b')], days, at);

  it('is due N days after it was set', () => {
    const r = make(7);
    expect(r.dueAt).toBe('2026-01-17T12:00:00.000Z');
    expect(r.productNames).toEqual(['Name a', 'Name b']);
    expect(isReminderDue(r, new Date('2026-01-17T11:59:59.999Z'))).toBe(false);
    expect(isReminderDue(r, new Date('2026-01-17T12:00:00.000Z'))).toBe(true);
    expect(isReminderDue(r, new Date('2026-02-01T00:00:00.000Z'))).toBe(true);
  });

  it('supports the 15 and 30 day options', () => {
    expect(make(15).dueAt).toBe('2026-01-25T12:00:00.000Z');
    expect(make(30).dueAt).toBe('2026-02-09T12:00:00.000Z');
  });

  it('splits due from pending on app load', () => {
    const early = make(7, 'early', new Date('2026-01-01T00:00:00.000Z')); // due 8 Jan
    const later = make(30, 'later'); // due 9 Feb
    const { due, pending } = partitionDueReminders([early, later], now);
    expect(due.map((r) => r.orderId)).toEqual(['early']);
    expect(pending.map((r) => r.orderId)).toEqual(['later']);
  });

  it('treats a corrupt due date as not due', () => {
    expect(isReminderDue({ dueAt: 'nonsense' }, now)).toBe(false);
  });
});

describe('order view helpers', () => {
  it('adds product savings and the coupon into "You saved"', () => {
    const items = [item('a', { price: 100, discountPrice: 80, quantity: 2 }), item('b', { price: 50 })];
    expect(getOrderSavings({ items, discount: 10 })).toBe(50); // 2 x 20 + 10
    expect(getOrderSavings({ items: [item('b', { price: 50 })], discount: 0 })).toBe(0);
  });

  it('ignores a discount price that is not a real reduction', () => {
    expect(getOrderSavings({ items: [item('a', { price: 50, discountPrice: 60 })], discount: 0 })).toBe(0);
  });

  it('flags cancelled and rejected as terminal failures', () => {
    expect(isTerminalFailure(OrderStatus.CANCELLED)).toBe(true);
    expect(isTerminalFailure(OrderStatus.REJECTED)).toBe(true);
    expect(isTerminalFailure(OrderStatus.DELIVERED)).toBe(false);
  });

  it('sorts a timeline oldest first without mutating the input', () => {
    const input = [{ timestamp: '2025-03-02T00:00:00Z' }, { timestamp: '2025-03-01T00:00:00Z' }];
    expect(sortTimeline(input).map((e) => e.timestamp)).toEqual(['2025-03-01T00:00:00Z', '2025-03-02T00:00:00Z']);
    expect(input[0].timestamp).toBe('2025-03-02T00:00:00Z');
  });
});

describe('refill reminder ids', () => {
  it('gives a re-scheduled reminder for the same order a new id', () => {
    const order = { id: 'o1', orderNumber: 'PN-O1' };
    const a = createRefillReminder(order, [], 7, new Date('2026-12-01T00:00:00Z'));
    const b = createRefillReminder(order, [], 7, new Date('2026-12-09T00:00:00Z'));
    expect(a.id).not.toBe(b.id);
    expect(a.orderId).toBe(b.orderId);
  });
});

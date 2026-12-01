import type { Order, OrderItem, Product } from '@/types';
import { DosageForm, OrderStatus } from '@/types';

/** "Remind me to reorder in N days" choices. */
export const REFILL_DAY_OPTIONS = [7, 15, 30] as const;
export type RefillDays = (typeof REFILL_DAY_OPTIONS)[number];

export interface RefillReminder {
  id: string;
  orderId: string;
  orderNumber: string;
  /** Names of the chronic-use items, shown in the reminder text. */
  productNames: string[];
  days: number;
  dueAt: string;
  createdAt: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const SOLID_FORMS = new Set<string>([DosageForm.TABLET, DosageForm.CAPSULE]);
const SOLID_PACK_PATTERN = /\b(tablets?|tabs?|capsules?|caps?)\b/i;

export function isRefillDays(value: number): value is RefillDays {
  return (REFILL_DAY_OPTIONS as readonly number[]).includes(value);
}

/**
 * Chronic-use medicines are the ones taken on a schedule: tablets and capsules, whether
 * over the counter or prescription. The catalogue dosage form wins; when the product is no
 * longer in the catalogue the order's pack size text ("10 tablets/strip") is used instead.
 */
export function isChronicUseItem(item: OrderItem, dosageForm?: string | null): boolean {
  if (dosageForm) return SOLID_FORMS.has(dosageForm);
  return SOLID_PACK_PATTERN.test(item.packSize);
}

export function getRefillItems(order: Pick<Order, 'items'>, productsById: ReadonlyMap<string, Product | null>): OrderItem[] {
  return order.items.filter((item) => isChronicUseItem(item, productsById.get(item.productId)?.dosageForm));
}

/** A reminder makes sense once the order arrived and holds at least one chronic-use item. */
export function canSetRefillReminder(order: Pick<Order, 'orderStatus' | 'items'>, productsById: ReadonlyMap<string, Product | null>): boolean {
  return order.orderStatus === OrderStatus.DELIVERED && getRefillItems(order, productsById).length > 0;
}

export function createRefillReminder(
  order: Pick<Order, 'id' | 'orderNumber'>,
  items: OrderItem[],
  days: number,
  now: Date = new Date(),
  id: string = `refill-${order.id}-${now.getTime()}`,
): RefillReminder {
  return {
    id,
    orderId: order.id,
    orderNumber: order.orderNumber,
    productNames: [...new Set(items.map((i) => i.productName))],
    days,
    dueAt: new Date(now.getTime() + days * DAY_MS).toISOString(),
    createdAt: now.toISOString(),
  };
}

export function isReminderDue(reminder: Pick<RefillReminder, 'dueAt'>, now: Date = new Date()): boolean {
  const due = new Date(reminder.dueAt).getTime();
  return Number.isFinite(due) && due <= now.getTime();
}

/** Split reminders into those that should fire now and those still waiting. */
export function partitionDueReminders(reminders: RefillReminder[], now: Date = new Date()) {
  const due: RefillReminder[] = [];
  const pending: RefillReminder[] = [];
  for (const reminder of reminders) (isReminderDue(reminder, now) ? due : pending).push(reminder);
  return { due, pending };
}

/** Summarise names for a one-line notification: "A, B and 2 more". */
export function summarizeNames(names: string[], max = 2): { shown: string[]; more: number } {
  return { shown: names.slice(0, max), more: Math.max(0, names.length - max) };
}

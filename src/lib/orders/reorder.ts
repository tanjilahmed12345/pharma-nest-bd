import type { OrderItem, Product } from '@/types';

export interface ReorderLine {
  productId: string;
  quantity: number;
}

export interface ReorderPlan {
  /** Lines worth sending to the cart store (product still sold and in stock). */
  toAdd: ReorderLine[];
  /** Order lines that can not be reordered (product gone, inactive or out of stock). */
  unavailable: OrderItem[];
}

export interface ReorderResult {
  /** Order lines that put at least one unit into the cart. */
  added: number;
  /** Order lines that could not be added (planned as unavailable, or the cart refused them). */
  unavailable: number;
}

/** A product can be reordered while it is active and has stock left. */
export function isReorderable(product: Product | null | undefined): product is Product {
  return !!product && product.isActive && Number.isFinite(product.stockQty) && product.stockQty > 0;
}

/**
 * Decide which lines of a past order can go back into the cart. Duplicate lines for the
 * same product are merged so the stock clamp is applied once. The cart store still clamps
 * quantities to stock; this only filters out products that can not be bought at all.
 */
export function planReorder(items: OrderItem[], productsById: ReadonlyMap<string, Product | null>): ReorderPlan {
  const toAdd = new Map<string, number>();
  const unavailable: OrderItem[] = [];

  for (const item of items) {
    if (!isReorderable(productsById.get(item.productId))) {
      unavailable.push(item);
      continue;
    }
    toAdd.set(item.productId, (toAdd.get(item.productId) ?? 0) + Math.max(1, Math.floor(item.quantity)));
  }

  return {
    toAdd: [...toAdd].map(([productId, quantity]) => ({ productId, quantity })),
    unavailable,
  };
}

/**
 * Apply a plan through the cart store's addItem (which returns how many units it really
 * added after clamping to stock and the line cap).
 */
export function applyReorder(plan: ReorderPlan, addItem: (productId: string, quantity: number) => number): ReorderResult {
  let added = 0;
  let refused = 0;
  for (const line of plan.toAdd) {
    if (addItem(line.productId, line.quantity) > 0) added += 1;
    else refused += 1;
  }
  return { added, unavailable: plan.unavailable.length + refused };
}

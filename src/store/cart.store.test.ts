import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '@/lib/storage/storage-keys';

// The store persists through the localStorage wrapper, which needs a window and a storage.
const mem = new Map<string, string>();
vi.stubGlobal('window', {});
vi.stubGlobal('localStorage', {
  getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
  setItem: (k: string, v: string) => void mem.set(k, String(v)),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
});

import { getLineLimit, useCartStore } from '@/store/cart.store';

function seedProducts(products: { id: string; stockQty: number }[]) {
  mem.set(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
}

const qty = (id: string) => useCartStore.getState().cart.items.find((i) => i.productId === id)?.quantity;

beforeEach(() => {
  mem.clear();
  useCartStore.getState().clearCart();
});

describe('cart line quantity is clamped to min(stockQty, 100)', () => {
  it('computes the limit from stock and the 100 line cap', () => {
    seedProducts([{ id: 'a', stockQty: 25 }, { id: 'b', stockQty: 500 }, { id: 'c', stockQty: 0 }]);
    expect(getLineLimit('a')).toBe(25);
    expect(getLineLimit('b')).toBe(100);
    expect(getLineLimit('c')).toBe(0);
    expect(getLineLimit('unknown')).toBe(100);
  });

  it('strips plus a box cannot exceed stock: 5 in cart + 10 requested with 12 in stock gives 12', () => {
    seedProducts([{ id: 'a', stockQty: 12 }]);
    expect(useCartStore.getState().addItem('a', 5)).toBe(5);
    expect(useCartStore.getState().addItem('a', 10)).toBe(7); // only 7 more fit
    expect(qty('a')).toBe(12);
    expect(useCartStore.getState().addItem('a', 1)).toBe(0); // already at the limit
    expect(qty('a')).toBe(12);
  });

  it('never adds more than 100 of one product even with ample stock', () => {
    seedProducts([{ id: 'a', stockQty: 1000 }]);
    expect(useCartStore.getState().addItem('a', 80)).toBe(80);
    expect(useCartStore.getState().addItem('a', 80)).toBe(20);
    expect(qty('a')).toBe(100);
  });

  it('does not add an out-of-stock product', () => {
    seedProducts([{ id: 'a', stockQty: 0 }]);
    expect(useCartStore.getState().addItem('a', 1)).toBe(0);
    expect(qty('a')).toBeUndefined();
  });

  it('updateQuantity clamps to the limit and removes the line when stock is gone', () => {
    seedProducts([{ id: 'a', stockQty: 8 }, { id: 'b', stockQty: 0 }]);
    useCartStore.getState().addItem('a', 2);
    useCartStore.getState().updateQuantity('a', 50);
    expect(qty('a')).toBe(8);
    useCartStore.getState().updateQuantity('a', 0);
    expect(qty('a')).toBeUndefined();

    useCartStore.setState({ cart: { items: [{ productId: 'b', quantity: 1, addedAt: 'x' }], updatedAt: 'x' } });
    useCartStore.getState().updateQuantity('b', 3);
    expect(qty('b')).toBeUndefined();
  });

  it('persists the clamped quantity', () => {
    seedProducts([{ id: 'a', stockQty: 3 }]);
    useCartStore.getState().addItem('a', 9);
    const saved = JSON.parse(mem.get(STORAGE_KEYS.CART)!);
    expect(saved.items[0].quantity).toBe(3);
  });
});

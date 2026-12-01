import { describe, expect, it, vi } from 'vitest';
import type { OrderItem, Product } from '@/types';
import { DosageForm } from '@/types';
import { applyReorder, isReorderable, planReorder } from './reorder';

function item(productId: string, quantity = 1): OrderItem {
  return {
    productId,
    productName: `Product ${productId}`,
    genericName: 'g',
    manufacturer: 'm',
    strength: '500mg',
    packSize: '10 tablets/strip',
    price: 10,
    quantity,
    isPrescriptionRequired: false,
    image: '',
  };
}

function product(id: string, over: Partial<Product> = {}): Product {
  return { id, isActive: true, stockQty: 50, dosageForm: DosageForm.TABLET, ...over } as Product;
}

const catalogue = (...products: (Product | null)[]) =>
  new Map(products.map((p, i) => [p?.id ?? `gone-${i}`, p] as const));

describe('isReorderable', () => {
  it('needs an active product with stock', () => {
    expect(isReorderable(product('a'))).toBe(true);
    expect(isReorderable(product('a', { isActive: false }))).toBe(false);
    expect(isReorderable(product('a', { stockQty: 0 }))).toBe(false);
    expect(isReorderable(product('a', { stockQty: -3 }))).toBe(false);
    expect(isReorderable(null)).toBe(false);
    expect(isReorderable(undefined)).toBe(false);
  });
});

describe('planReorder', () => {
  it('skips inactive, out-of-stock and deleted products', () => {
    const plan = planReorder(
      [item('ok', 2), item('inactive'), item('empty'), item('deleted')],
      catalogue(product('ok'), product('inactive', { isActive: false }), product('empty', { stockQty: 0 })),
    );
    expect(plan.toAdd).toEqual([{ productId: 'ok', quantity: 2 }]);
    expect(plan.unavailable.map((i) => i.productId)).toEqual(['inactive', 'empty', 'deleted']);
  });

  it('merges duplicate lines for one product', () => {
    const plan = planReorder([item('a', 1), item('a', 3)], catalogue(product('a')));
    expect(plan.toAdd).toEqual([{ productId: 'a', quantity: 4 }]);
  });

  it('plans nothing for an empty order', () => {
    expect(planReorder([], catalogue())).toEqual({ toAdd: [], unavailable: [] });
  });
});

describe('applyReorder', () => {
  it('counts lines the cart accepted and lines it refused', () => {
    const plan = planReorder([item('a', 2), item('b', 1), item('gone')], catalogue(product('a'), product('b')));
    // The cart store clamps to stock and returns the units it really added; 0 means refused.
    const addItem = vi.fn((id: string) => (id === 'a' ? 1 : 0));
    expect(applyReorder(plan, addItem)).toEqual({ added: 1, unavailable: 2 });
    expect(addItem).toHaveBeenCalledWith('a', 2);
    expect(addItem).toHaveBeenCalledWith('b', 1);
    expect(addItem).not.toHaveBeenCalledWith('gone', expect.anything());
  });

  it('reports all lines unavailable when nothing can be added', () => {
    const plan = planReorder([item('x'), item('y')], catalogue(product('x', { stockQty: 0 }), product('y', { isActive: false })));
    const addItem = vi.fn(() => 5);
    expect(applyReorder(plan, addItem)).toEqual({ added: 0, unavailable: 2 });
    expect(addItem).not.toHaveBeenCalled();
  });
});

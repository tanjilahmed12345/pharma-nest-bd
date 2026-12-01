import { describe, expect, it } from 'vitest';
import { dosageFamily, selectGenericAlternatives } from '@/lib/alternatives';
import { DosageForm, type Product } from '@/types';

function product(overrides: Partial<Product>): Product {
  return {
    id: 'p',
    name: 'P',
    genericName: 'Paracetamol',
    price: 100,
    dosageForm: DosageForm.TABLET,
    isActive: true,
    stockQty: 10,
    ...overrides,
  } as Product;
}

const current = product({ id: 'cur', name: 'Current', price: 100 });

describe('selectGenericAlternatives', () => {
  it('keeps only other active products with the same generic, case-insensitively', () => {
    const catalog = [
      current,
      product({ id: 'a', name: 'A', genericName: ' paracetamol ', price: 80 }),
      product({ id: 'b', name: 'B', genericName: 'PARACETAMOL', price: 90 }),
      product({ id: 'c', name: 'C', genericName: 'Ibuprofen', price: 10 }),
      product({ id: 'd', name: 'D', genericName: 'Paracetamol + Caffeine', price: 10 }),
      product({ id: 'e', name: 'E', price: 50, isActive: false }),
    ];
    expect(selectGenericAlternatives(current, catalog).map((a) => a.product.id)).toEqual(['a', 'b']);
  });

  it('keeps tablets and capsules together but excludes other dosage-form families', () => {
    const catalog = [
      product({ id: 'cap', name: 'Cap', dosageForm: DosageForm.CAPSULE, price: 70 }),
      product({ id: 'syr', name: 'Syrup', dosageForm: DosageForm.SYRUP, price: 40 }),
      product({ id: 'inj', name: 'Inj', dosageForm: DosageForm.INJECTION, price: 30 }),
      product({ id: 'tab', name: 'Tab', dosageForm: DosageForm.TABLET, price: 80 }),
    ];
    expect(selectGenericAlternatives(current, catalog).map((a) => a.product.id)).toEqual(['cap', 'tab']);
    const syrup = product({ id: 'cur2', dosageForm: DosageForm.SYRUP });
    const liquids = [product({ id: 's2', dosageForm: DosageForm.SUSPENSION }), product({ id: 's3', dosageForm: DosageForm.TABLET })];
    expect(selectGenericAlternatives(syrup, liquids).map((a) => a.product.id)).toEqual(['s2']);
  });

  it('dosageFamily groups by pack shape; unknown forms only match themselves', () => {
    expect(dosageFamily('Tablet')).toBe(dosageFamily('capsule'));
    expect(dosageFamily('syrup')).toBe(dosageFamily('solution'));
    expect(dosageFamily('syrup')).not.toBe(dosageFamily('drops'));
    expect(dosageFamily('suppository')).not.toBe(dosageFamily('other'));
    expect(dosageFamily(undefined)).toBe('generic:');
  });

  it('sorts by the price actually paid, cheapest first, with a stable name tiebreak', () => {
    const catalog = [
      product({ id: 'a', name: 'Zeta', price: 90 }),
      product({ id: 'b', name: 'Beta', price: 120, discountPrice: 70 }),
      product({ id: 'c', name: 'Alpha', price: 90 }),
    ];
    expect(selectGenericAlternatives(current, catalog).map((a) => a.product.id)).toEqual(['b', 'c', 'a']);
  });

  it('reports savings versus the current effective price, never negative', () => {
    const cur = product({ id: 'cur', price: 100, discountPrice: 90 });
    const catalog = [
      product({ id: 'a', price: 75.5 }),
      product({ id: 'b', price: 90 }),
      product({ id: 'c', price: 150 }),
    ];
    const result = selectGenericAlternatives(cur, catalog);
    expect(result.map((r) => [r.product.id, r.price, r.savings])).toEqual([
      ['a', 75.5, 14.5],
      ['b', 90, 0],
      ['c', 150, 0],
    ]);
  });

  it('returns nothing without a generic name or without matches, and honours the limit', () => {
    expect(selectGenericAlternatives(product({ genericName: '  ' }), [product({ id: 'a', genericName: '' })])).toEqual([]);
    expect(selectGenericAlternatives(current, [current])).toEqual([]);
    const many = Array.from({ length: 10 }, (_, i) => product({ id: `x${i}`, name: `N${i}`, price: 10 + i }));
    expect(selectGenericAlternatives(current, many, 3)).toHaveLength(3);
  });
});

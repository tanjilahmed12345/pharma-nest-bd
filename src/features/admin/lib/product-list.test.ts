import { describe, expect, it } from 'vitest';
import { DosageForm, type Product } from '@/types';
import { LOW_STOCK_THRESHOLD } from '@/lib/constants/admin';
import {
  DEFAULT_PRODUCT_QUERY,
  effectivePrice,
  filterAndSortProducts,
  getStockLevel,
  paginate,
  type ProductListQuery,
} from './product-list';

function product(over: Partial<Product> & Pick<Product, 'id' | 'name'>): Product {
  return {
    slug: over.id,
    genericName: 'Generic',
    brand: 'Brand',
    manufacturer: 'Maker',
    categoryId: 'cat-a',
    dosageForm: DosageForm.TABLET,
    strength: '500mg',
    packSize: '10',
    price: 100,
    image: '',
    gallery: [],
    shortDescription: '',
    description: '',
    indications: '',
    dosageInstructions: '',
    sideEffects: '',
    warnings: '',
    storageInfo: '',
    stockQty: 100,
    isPrescriptionRequired: false,
    isFeatured: false,
    isActive: true,
    tags: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '',
    ...over,
  };
}

const napa = product({ id: 'napa', name: 'Napa', genericName: 'Paracetamol', price: 20, stockQty: 500, createdAt: '2026-03-01T00:00:00.000Z' });
const seclo = product({ id: 'seclo', name: 'Seclo', genericName: 'Omeprazole', brand: 'Square', categoryId: 'cat-b', price: 60, discountPrice: 45, stockQty: LOW_STOCK_THRESHOLD, createdAt: '2026-02-01T00:00:00.000Z' });
const ace = product({ id: 'ace', name: 'Ace', genericName: 'Paracetamol', price: 10, stockQty: 0, createdAt: '2026-04-01T00:00:00.000Z' });
const zimax = product({ id: 'zimax', name: 'Zimax', categoryId: 'cat-b', price: 200, stockQty: LOW_STOCK_THRESHOLD + 1, createdAt: '2026-01-15T00:00:00.000Z' });
const all = [napa, seclo, ace, zimax];

const q = (over: Partial<ProductListQuery>): ProductListQuery => ({ ...DEFAULT_PRODUCT_QUERY, ...over });
const ids = (list: Product[]) => list.map((p) => p.id);

describe('stock level', () => {
  it('splits out / low / ok at the threshold', () => {
    expect(getStockLevel({ stockQty: 0 })).toBe('out');
    expect(getStockLevel({ stockQty: 1 })).toBe('low');
    expect(getStockLevel({ stockQty: LOW_STOCK_THRESHOLD })).toBe('low');
    expect(getStockLevel({ stockQty: LOW_STOCK_THRESHOLD + 1 })).toBe('ok');
  });
});

describe('filterAndSortProducts', () => {
  it('searches name, generic name and brand, ignoring case and padding', () => {
    expect(ids(filterAndSortProducts(all, q({ search: ' napa ' })))).toEqual(['napa']);
    expect(ids(filterAndSortProducts(all, q({ search: 'PARACETAMOL', sort: 'name_asc' })))).toEqual(['ace', 'napa']);
    expect(ids(filterAndSortProducts(all, q({ search: 'square' })))).toEqual(['seclo']);
    expect(filterAndSortProducts(all, q({ search: 'nothing here' }))).toEqual([]);
  });

  it('filters by category', () => {
    expect(ids(filterAndSortProducts(all, q({ categoryId: 'cat-b', sort: 'name_asc' })))).toEqual(['seclo', 'zimax']);
  });

  it('filters by stock level', () => {
    expect(ids(filterAndSortProducts(all, q({ stock: 'out' })))).toEqual(['ace']);
    expect(ids(filterAndSortProducts(all, q({ stock: 'low' })))).toEqual(['seclo']);
    expect(ids(filterAndSortProducts(all, q({ stock: 'in_stock', sort: 'name_asc' })))).toEqual(['napa', 'seclo', 'zimax']);
  });

  it('combines filters', () => {
    expect(ids(filterAndSortProducts(all, q({ categoryId: 'cat-b', stock: 'low', search: 'se' })))).toEqual(['seclo']);
    expect(filterAndSortProducts(all, q({ categoryId: 'cat-a', stock: 'low' }))).toEqual([]);
  });

  it('sorts by name, price (discount aware), stock and newest', () => {
    expect(ids(filterAndSortProducts(all, q({ sort: 'name_asc' })))).toEqual(['ace', 'napa', 'seclo', 'zimax']);
    expect(ids(filterAndSortProducts(all, q({ sort: 'name_desc' })))).toEqual(['zimax', 'seclo', 'napa', 'ace']);
    expect(effectivePrice(seclo)).toBe(45);
    expect(ids(filterAndSortProducts(all, q({ sort: 'price_asc' })))).toEqual(['ace', 'napa', 'seclo', 'zimax']);
    expect(ids(filterAndSortProducts(all, q({ sort: 'price_desc' })))).toEqual(['zimax', 'seclo', 'napa', 'ace']);
    expect(ids(filterAndSortProducts(all, q({ sort: 'stock_asc' })))).toEqual(['ace', 'seclo', 'zimax', 'napa']);
    expect(ids(filterAndSortProducts(all, q({ sort: 'stock_desc' })))).toEqual(['napa', 'zimax', 'seclo', 'ace']);
    expect(ids(filterAndSortProducts(all, q({ sort: 'newest' })))).toEqual(['ace', 'napa', 'seclo', 'zimax']);
  });

  it('does not mutate its input', () => {
    const copy = [...all];
    filterAndSortProducts(all, q({ sort: 'name_desc' }));
    expect(all).toEqual(copy);
  });
});

describe('paginate', () => {
  const items = Array.from({ length: 25 }, (_, i) => i + 1);

  it('slices a page and reports the range', () => {
    const p = paginate(items, 2, 10);
    expect(p.items).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
    expect(p).toMatchObject({ page: 2, totalPages: 3, total: 25, from: 11, to: 20 });
  });

  it('shows the short last page', () => {
    const p = paginate(items, 3, 10);
    expect(p.items).toEqual([21, 22, 23, 24, 25]);
    expect(p).toMatchObject({ from: 21, to: 25 });
  });

  it('clamps an out-of-range page (for example after deleting the last row)', () => {
    expect(paginate(items, 9, 10).page).toBe(3);
    expect(paginate(items, 0, 10).page).toBe(1);
  });

  it('handles an empty list', () => {
    expect(paginate([], 1, 10)).toMatchObject({ items: [], page: 1, totalPages: 1, total: 0, from: 0, to: 0 });
  });
});

import { describe, expect, it } from 'vitest';
import type { Category, Product } from '@/types';
import { getSuggestions, normalizeQuery, splitByMatch, type SuggestCatalog } from './search-suggestions';

function product(overrides: Partial<Product>): Product {
  return {
    id: 'p',
    name: 'Item',
    slug: 'item',
    genericName: 'Generic',
    brand: 'Brand',
    manufacturer: 'Maker',
    categoryId: 'c1',
    stockQty: 10,
    isActive: true,
    tags: [],
    price: 100,
    ...overrides,
  } as Product;
}

const category = (id: string, name: string) => ({ id, name, isActive: true }) as Category;

function catalog(products: Product[], categories: Category[] = []): SuggestCatalog {
  const match = (p: Product, q: string) =>
    [p.name, p.genericName, p.brand, p.manufacturer, ...p.tags].some((s) => s.toLowerCase().includes(q));
  return {
    searchProducts: async (q) => products.filter((p) => match(p, q.toLowerCase())),
    getActiveCategories: async () => categories,
    getProductsByCategory: async (id) => ({ data: products.filter((p) => p.categoryId === id) }),
  };
}

describe('splitByMatch', () => {
  it('marks the matched part case-insensitively and keeps the original casing', () => {
    expect(splitByMatch('Napa Extra', 'nap')).toEqual([
      { text: 'Nap', match: true },
      { text: 'a Extra', match: false },
    ]);
  });

  it('marks every word of a multi-word query', () => {
    const marked = splitByMatch('Vitamin C 250mg', 'c vitamin').filter((s) => s.match).map((s) => s.text);
    expect(marked).toEqual(['Vitamin', 'C']);
  });

  it('returns the text untouched when nothing matches or the query is empty', () => {
    expect(splitByMatch('Napa', 'zzz')).toEqual([{ text: 'Napa', match: false }]);
    expect(splitByMatch('Napa', '   ')).toEqual([{ text: 'Napa', match: false }]);
  });

  it('treats regex characters in the query literally', () => {
    expect(() => splitByMatch('A+B (x)', '+(')).not.toThrow();
    expect(splitByMatch('A+B', '+').filter((s) => s.match).map((s) => s.text)).toEqual(['+']);
  });
});

describe('normalizeQuery', () => {
  it('trims, lower-cases and collapses whitespace', () => {
    expect(normalizeQuery('  Vitamin   C ')).toBe('vitamin c');
  });
});

describe('getSuggestions', () => {
  it('returns nothing under two characters', async () => {
    const res = await getSuggestions('n', catalog([product({ name: 'Napa' })]));
    expect(res).toEqual({ products: [], categories: [] });
  });

  it('ranks a name that starts with the query above a generic-name match', async () => {
    const items = [
      product({ id: 'a', name: 'Ace', genericName: 'Paracetamol', brand: 'Ace' }),
      product({ id: 'b', name: 'Paracet Forte', genericName: 'Other', brand: 'Paracet' }),
    ];
    const res = await getSuggestions('parace', catalog(items));
    expect(res.products.map((s) => s.product.id)).toEqual(['b', 'a']);
  });

  it('flags generic-only matches as "generic" and name or brand matches as "brand"', async () => {
    const items = [
      product({ id: 'a', name: 'Ace 500', genericName: 'Paracetamol', brand: 'Ace' }),
      product({ id: 'b', name: 'Paracetamol Syrup (Ace)', genericName: 'Paracetamol', brand: 'Ace' }),
    ];
    const res = await getSuggestions('paracetamol', catalog(items));
    const byId = Object.fromEntries(res.products.map((s) => [s.product.id, s.matchedBy]));
    expect(byId).toEqual({ a: 'generic', b: 'brand' });
  });

  it('adds products from a category whose name matches, plus the category itself', async () => {
    const items = [
      product({ id: 'a', name: 'Zinc Syrup', categoryId: 'baby' }),
      product({ id: 'b', name: 'Diaper', categoryId: 'baby' }),
      product({ id: 'c', name: 'Napa', categoryId: 'otc' }),
    ];
    const res = await getSuggestions('baby', catalog(items, [category('baby', 'Baby Care'), category('otc', 'OTC')]));
    expect(res.categories.map((c) => c.id)).toEqual(['baby']);
    expect(res.products.map((s) => s.product.id).sort()).toEqual(['a', 'b']);
  });

  it('skips inactive products and caps the list', async () => {
    const items = Array.from({ length: 12 }, (_, i) => product({ id: `p${i}`, name: `Napa ${i}`, isActive: i !== 0 }));
    const res = await getSuggestions('napa', catalog(items));
    expect(res.products).toHaveLength(6);
    expect(res.products.some((s) => s.product.id === 'p0')).toBe(false);
  });
});

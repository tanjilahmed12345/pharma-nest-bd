import { describe, expect, it } from 'vitest';
import { seedCategories, seedProducts } from '@/lib/mock/seeds';
import {
  buildCatalogPlan,
  derivePackFields,
  mapCategory,
  mapProduct,
} from '@/lib/server/catalog-seed';
import type { Category, Product } from '@/types';

const base = seedProducts[0];

describe('derivePackFields', () => {
  it('reads units per strip for a blister strip and leaves stripsPerBox null when the text does not say', () => {
    expect(derivePackFields('10 tablets/strip')).toEqual({ unitsPerStrip: 10, stripsPerBox: null });
    expect(derivePackFields('14 capsules')).toEqual({ unitsPerStrip: 14, stripsPerBox: null });
  });

  it('takes stripsPerBox only from explicit text', () => {
    expect(derivePackFields('10 tablets/strip, 5 strips/box')).toEqual({ unitsPerStrip: 10, stripsPerBox: 5 });
  });

  it('is null for bottles, big packs, sachets and kits', () => {
    for (const text of ['60ml bottle', '30 tablets', '20 sachets', '1 unit + 10 strips', '', 'n/a']) {
      expect(derivePackFields(text)).toEqual({ unitsPerStrip: null, stripsPerBox: null });
    }
  });
});

describe('mapCategory', () => {
  it('fills nameBn from the translation table for known slugs', () => {
    const row = mapCategory(seedCategories.find((c) => c.slug === 'baby-care')!);
    expect(row.nameBn).toBe('শিশুর যত্ন');
    expect(row.name).toBe('Baby Care');
  });

  it('uses null nameBn for an untranslated slug and carries no id or timestamps', () => {
    const custom: Category = { ...seedCategories[0], id: 'x', slug: 'brand-new', name: 'Brand New' };
    const row = mapCategory(custom);
    expect(row.nameBn).toBeNull();
    expect(Object.keys(row).sort()).toEqual(
      ['description', 'image', 'isActive', 'name', 'nameBn', 'slug', 'sortOrder'].sort(),
    );
  });
});

describe('mapProduct', () => {
  it('maps a product by slug, drops mock id/timestamps and turns a missing discount into null', () => {
    const product: Product = { ...base, discountPrice: undefined };
    const row = mapProduct(product, 'otc-medicines');
    expect(row).toMatchObject({
      slug: base.slug,
      categorySlug: 'otc-medicines',
      price: base.price,
      discountPrice: null,
      stockQty: base.stockQty,
      nameBn: null,
    });
    expect(row).not.toHaveProperty('id');
    expect(row).not.toHaveProperty('createdAt');
    expect(row).not.toHaveProperty('categoryId');
  });

  it('copies arrays so the mock data cannot be mutated through the row', () => {
    const row = mapProduct(base, 'otc-medicines');
    expect(row.tags).toEqual(base.tags);
    expect(row.tags).not.toBe(base.tags);
  });
});

describe('buildCatalogPlan on the real mock seeds', () => {
  const plan = buildCatalogPlan(seedCategories, seedProducts);

  it('maps every category and product with unique slugs', () => {
    expect(plan.categories).toHaveLength(seedCategories.length);
    expect(plan.products).toHaveLength(seedProducts.length);
    expect(new Set(plan.products.map((p) => p.slug)).size).toBe(seedProducts.length);
  });

  it('resolves every product to an existing category slug', () => {
    const slugs = new Set(plan.categories.map((c) => c.slug));
    for (const product of plan.products) expect(slugs.has(product.categorySlug)).toBe(true);
  });

  it('gives every seeded category a Bangla name', () => {
    for (const category of plan.categories) expect(category.nameBn).toBeTruthy();
  });

  it('derives pack fields consistently with the pack text', () => {
    const napa = plan.products.find((p) => p.slug === 'napa-500mg')!;
    expect(napa.unitsPerStrip).toBe(10);
    expect(napa.stripsPerBox).toBeNull();
    for (const product of plan.products) {
      if (product.stripsPerBox !== null) expect(product.unitsPerStrip).not.toBeNull();
    }
  });

  it('is deterministic (same input, same plan), which is what makes the seed idempotent', () => {
    expect(buildCatalogPlan(seedCategories, seedProducts)).toEqual(plan);
  });
});

describe('buildCatalogPlan validation', () => {
  it('throws on a product with an unknown category', () => {
    expect(() => buildCatalogPlan(seedCategories, [{ ...base, categoryId: 'nope' }])).toThrow(/unknown category/);
  });

  it('throws on duplicate slugs', () => {
    expect(() => buildCatalogPlan(seedCategories, [base, { ...base, id: 'dup' }])).toThrow(/Duplicate product slug/);
    expect(() => buildCatalogPlan([seedCategories[0], seedCategories[0]], [])).toThrow(/Duplicate category slug/);
  });
});

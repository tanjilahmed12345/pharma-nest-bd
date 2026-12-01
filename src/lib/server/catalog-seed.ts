/**
 * Pure mapping from the mock catalog seeds (src/lib/mock/seeds) to rows for the
 * database seed (prisma/seed.ts, SEED_CATALOG=true). No I/O and no Prisma import, so it
 * can be unit tested and does not depend on the generated client's column list.
 *
 * Deliberate choices:
 *  - Mock ids ("cat-1", "prod-1") and timestamps are NOT carried over: the database
 *    generates its own ids and timestamps. Rows are matched by slug.
 *  - `unitsPerStrip` is set only for products whose pack text is a blister strip.
 *    `stripsPerBox` is set only when the pack text states it; the UI default of 10 is an
 *    assumption (see pack-size.ts) and is not written into catalogue data.
 *  - `nameBn` is filled for categories from the existing translation table and left null
 *    for products (there are no Bangla product names in the source data; none are invented).
 */
import type { Category, Product } from '@/types';
import { categoryText } from '@/lib/i18n/category-text';
import { parseExplicitStripsPerBox, parsePackSize } from '@/lib/pack-size';

export interface CategorySeedRow {
  slug: string;
  name: string;
  nameBn: string | null;
  description: string;
  image: string;
  isActive: boolean;
  sortOrder: number;
}

export interface ProductSeedRow {
  slug: string;
  /** Slug of the category this product belongs to (the seed resolves it to the database id). */
  categorySlug: string;
  name: string;
  nameBn: string | null;
  genericName: string;
  brand: string;
  manufacturer: string;
  dosageForm: string;
  strength: string;
  packSize: string;
  unitsPerStrip: number | null;
  stripsPerBox: number | null;
  price: number;
  discountPrice: number | null;
  image: string;
  gallery: string[];
  shortDescription: string;
  description: string;
  indications: string;
  dosageInstructions: string;
  sideEffects: string;
  warnings: string;
  storageInfo: string;
  stockQty: number;
  isPrescriptionRequired: boolean;
  isFeatured: boolean;
  isActive: boolean;
  tags: string[];
}

export interface CatalogPlan {
  categories: CategorySeedRow[];
  products: ProductSeedRow[];
}

/** Fields the seed may fill on an EXISTING row, and only where the column is currently NULL. */
export const FILL_IF_NULL_CATEGORY_FIELDS = ['nameBn'] as const;
export const FILL_IF_NULL_PRODUCT_FIELDS = ['nameBn', 'unitsPerStrip', 'stripsPerBox'] as const;

export function mapCategory(category: Category): CategorySeedRow {
  const bn = categoryText({ slug: category.slug, name: category.name }, 'name', 'bn');
  return {
    slug: category.slug,
    name: category.name,
    // categoryText falls back to the English name when a slug has no translation: store null then.
    nameBn: bn && bn !== category.name ? bn : null,
    description: category.description,
    image: category.image,
    isActive: category.isActive,
    sortOrder: category.sortOrder,
  };
}

export function derivePackFields(packSize: string): { unitsPerStrip: number | null; stripsPerBox: number | null } {
  const info = parsePackSize(packSize);
  if (!info || !info.isStrip) return { unitsPerStrip: null, stripsPerBox: null };
  return { unitsPerStrip: info.unitsPerPack, stripsPerBox: parseExplicitStripsPerBox(packSize) };
}

export function mapProduct(product: Product, categorySlug: string): ProductSeedRow {
  return {
    slug: product.slug,
    categorySlug,
    name: product.name,
    nameBn: null,
    genericName: product.genericName,
    brand: product.brand,
    manufacturer: product.manufacturer,
    dosageForm: product.dosageForm,
    strength: product.strength,
    packSize: product.packSize,
    ...derivePackFields(product.packSize),
    price: product.price,
    discountPrice: product.discountPrice ?? null,
    image: product.image,
    gallery: [...product.gallery],
    shortDescription: product.shortDescription,
    description: product.description,
    indications: product.indications,
    dosageInstructions: product.dosageInstructions,
    sideEffects: product.sideEffects,
    warnings: product.warnings,
    storageInfo: product.storageInfo,
    stockQty: product.stockQty,
    isPrescriptionRequired: product.isPrescriptionRequired,
    isFeatured: product.isFeatured,
    isActive: product.isActive,
    tags: [...product.tags],
  };
}

function assertUniqueSlugs(kind: string, items: { slug: string }[]) {
  const seen = new Set<string>();
  for (const { slug } of items) {
    if (seen.has(slug)) throw new Error(`Duplicate ${kind} slug in seed data: ${slug}`);
    seen.add(slug);
  }
}

/** Build the full plan. Throws on duplicate slugs or a product whose category is unknown. */
export function buildCatalogPlan(categories: readonly Category[], products: readonly Product[]): CatalogPlan {
  assertUniqueSlugs('category', [...categories]);
  assertUniqueSlugs('product', [...products]);
  const slugByMockId = new Map(categories.map((c) => [c.id, c.slug]));
  return {
    categories: categories.map(mapCategory),
    products: products.map((product) => {
      const categorySlug = slugByMockId.get(product.categoryId);
      if (!categorySlug) {
        throw new Error(`Product ${product.slug} references unknown category ${product.categoryId}`);
      }
      return mapProduct(product, categorySlug);
    }),
  };
}

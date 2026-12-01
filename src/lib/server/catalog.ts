/**
 * Shared create/update logic for products and categories. Used by both the
 * public-path admin routes (/api/products, /api/categories) and /api/admin/*.
 * Inputs here are already zod-validated allow-lists, never raw request bodies.
 */
import { randomBytes } from 'node:crypto';
import type { Prisma, PrismaClient } from '@prisma/client';
import { AppError } from '@/lib/utils/app-error';
import { slugify } from '@/lib/utils';
import type {
  categoryCreateSchema,
  categoryUpdateSchema,
  productCreateSchema,
  productUpdateSchema,
} from '@/lib/server/schemas';
import type { z } from 'zod';

type Db = Pick<PrismaClient, 'product' | 'category'>;

export type ProductCreateInput = z.infer<typeof productCreateSchema>;
export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;
export type CategoryCreateInput = z.infer<typeof categoryCreateSchema>;
export type CategoryUpdateInput = z.infer<typeof categoryUpdateSchema>;

export type ProductWhere = { id: string } | { slug: string };
export type CategoryWhere = { id: string } | { slug: string };

const PRODUCT_INCLUDE = { category: { select: { id: true, name: true, slug: true } } } as const;

function deriveSlug(name: string, slug?: string): string {
  if (slug) return slug;
  return slugify(name) || `item-${randomBytes(4).toString('hex')}`;
}

async function assertCategoryExists(db: Pick<PrismaClient, 'category'>, categoryId: string) {
  const category = await db.category.findUnique({ where: { id: categoryId }, select: { id: true } });
  if (!category) throw AppError.badRequest('Category not found');
}

export async function createProduct(db: Db, input: ProductCreateInput) {
  await assertCategoryExists(db, input.categoryId);
  return db.product.create({
    data: { ...input, slug: deriveSlug(input.name, input.slug) },
    include: PRODUCT_INCLUDE,
  });
}

export async function updateProduct(
  db: Db,
  where: ProductWhere,
  input: ProductUpdateInput,
  include: Prisma.ProductInclude = PRODUCT_INCLUDE,
) {
  if (input.categoryId) await assertCategoryExists(db, input.categoryId);

  // discountPrice must stay below price even when only one of them is sent.
  if (input.price !== undefined || input.discountPrice !== undefined) {
    const existing = await db.product.findUnique({
      where,
      select: { price: true, discountPrice: true },
    });
    if (!existing) throw AppError.notFound('Product');
    const price = input.price ?? existing.price;
    const discountPrice = input.discountPrice === undefined ? existing.discountPrice : input.discountPrice;
    if (discountPrice != null && discountPrice >= price) {
      throw AppError.badRequest('discountPrice must be lower than price');
    }
  }

  // P2025 (no such product) is mapped to 404 by handleRouteError.
  return db.product.update({ where, data: input, include });
}

/** Parent must exist, and must not be the category itself or one of its descendants. */
async function assertValidParent(
  db: Pick<PrismaClient, 'category'>,
  parentId: string,
  selfId?: string,
) {
  let currentId: string | null = parentId;
  for (let depth = 0; currentId && depth < 20; depth++) {
    if (selfId && currentId === selfId) {
      throw AppError.badRequest('A category cannot be its own ancestor');
    }
    const node: { parentId: string | null } | null = await db.category.findUnique({
      where: { id: currentId },
      select: { parentId: true },
    });
    if (!node) throw AppError.badRequest('Parent category not found');
    currentId = node.parentId;
  }
}

export async function createCategory(db: Db, input: CategoryCreateInput) {
  if (input.parentId) await assertValidParent(db, input.parentId);
  return db.category.create({
    data: { ...input, slug: deriveSlug(input.name, input.slug) },
  });
}

export async function updateCategory(db: Db, where: CategoryWhere, input: CategoryUpdateInput) {
  if (input.parentId) {
    const existing = await db.category.findUnique({ where, select: { id: true } });
    if (!existing) throw AppError.notFound('Category');
    await assertValidParent(db, input.parentId, existing.id);
  }
  return db.category.update({ where, data: input });
}

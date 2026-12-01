/**
 * Same-generic alternatives for the PDP. Pure, no I/O.
 *
 * Picks other ACTIVE products with the same genericName (trimmed, case-insensitive)
 * and the same dosage-form family (tablets/capsules never list syrups, injections never
 * list creams), cheapest first by the price a customer actually pays. Savings are per sellable pack
 * versus the current product; pack size and strength are shown by the UI next to it
 * because the same generic can come in different strengths or pack sizes.
 */
import { getPackShape } from '@/components/product/pack-model';
import { effectiveUnitPrice, toPaisa, fromPaisa } from '@/lib/pricing';
import type { Product } from '@/types';

export interface GenericAlternative {
  product: Product;
  /** Price per pack after any product discount. */
  price: number;
  /** Positive when cheaper than the current product, otherwise 0. */
  savings: number;
}

function genericKey(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Dosage-form family, built on the pack shape groups of pack-model.ts: tablets and capsules
 * are one solid-oral family; syrup/suspension/solution (bottle) are one liquid family;
 * other shapes are their own family. Shape 'generic' (suppository, other, unknown) only
 * matches the identical dosage form.
 */
export function dosageFamily(dosageForm: string | null | undefined): string {
  const shape = getPackShape(dosageForm);
  if (shape === 'tablet' || shape === 'capsule') return 'solid_oral';
  if (shape === 'generic') return `generic:${(dosageForm ?? '').trim().toLowerCase()}`;
  return shape;
}

export function productPrice(p: Pick<Product, 'price' | 'discountPrice'>): number {
  return effectiveUnitPrice(p.price, p.discountPrice);
}

export function selectGenericAlternatives(
  current: Product,
  catalog: readonly Product[],
  limit = 6,
): GenericAlternative[] {
  const key = genericKey(current.genericName);
  if (!key) return [];
  const family = dosageFamily(current.dosageForm);
  const currentPaisa = toPaisa(productPrice(current));

  return catalog
    .filter((p) => p.id !== current.id && p.isActive && genericKey(p.genericName) === key && dosageFamily(p.dosageForm) === family)
    .map((product) => {
      const pricePaisa = toPaisa(productPrice(product));
      return {
        product,
        pricePaisa,
        savings: fromPaisa(Math.max(0, currentPaisa - pricePaisa)),
      };
    })
    .sort((a, b) => a.pricePaisa - b.pricePaisa || a.product.name.localeCompare(b.product.name))
    .slice(0, Math.max(0, limit))
    .map(({ product, pricePaisa, savings }) => ({ product, price: fromPaisa(pricePaisa), savings }));
}

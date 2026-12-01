'use client';

import { Product } from '@/types';
import { SectionHeader } from '@/components/ui/section-header';
import { ProductGrid } from './product-grid';
import { useTranslation } from '@/lib/i18n/use-translation';

export interface RelatedProductsProps {
  products: Product[];
  onAddToCart?: (productId: string) => void;
}

export function RelatedProducts({ products, onAddToCart }: RelatedProductsProps) {
  const { t } = useTranslation();
  if (products.length === 0) return null;

  return (
    <section>
      <SectionHeader title={t('catalog.related')} subtitle={t('catalog.relatedSub')} />
      <ProductGrid products={products} onAddToCart={onAddToCart} columns={4} />
    </section>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { Product } from '@/types';
import { catalogService } from '@/services/catalog';
import { useCartStore } from '@/store/cart.store';
import { useToastStore } from '@/store/toast.store';
import { useUIStore } from '@/store/ui.store';
import { useTranslation } from '@/lib/i18n/use-translation';

import { Breadcrumb } from '@/components/ui/breadcrumb';
import { ProductGrid } from '@/components/product/product-grid';
import { EmptyState } from '@/components/ui/empty-state';
import { ProductGridSkeleton } from '@/components/ui/loading-skeleton';
import { Tag, Percent } from 'lucide-react';

export function OffersPageContent() {
  const addItem = useCartStore((s) => s.addItem);
  const addToast = useToastStore((s) => s.addToast);
  const { t, tf } = useTranslation();
  const isDataReady = useUIStore((s) => s.isDataReady);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isDataReady) return;
    async function load() {
      try {
        // Get all products and filter those with discounts
        const result = await catalogService.getProducts({ pageSize: 100 });
        const discounted = result.data.filter(
          (p) => p.discountPrice && p.discountPrice < p.price
        );
        setProducts(discounted);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, [isDataReady]);

  return (
    <div className="container-custom py-6">
      <Breadcrumb items={[{ label: t('nav.home'), href: '/' }, { label: t('nav.offers') }]} className="mb-4" />

      {/* Promo banner */}
      <div className="bg-gradient-to-r from-danger/10 to-secondary/10 rounded-2xl p-6 md:p-8 mb-8 border border-danger/20">
        <div className="flex items-center gap-3 mb-2">
          <div className="h-10 w-10 bg-danger/10 rounded-full flex items-center justify-center">
            <Percent className="h-5 w-5 text-danger" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-foreground">{t('catalog.offersTitle')}</h1>
            <p className="text-sm text-muted-foreground">{t('catalog.offersDesc')}</p>
          </div>
        </div>
      </div>

      {isLoading ? (
        <ProductGridSkeleton />
      ) : products.length === 0 ? (
        <EmptyState
          icon={<Tag className="h-12 w-12" />}
          title={t('common.noOffersAvailable')}
          description={t('common.checkBackSoon')}
        />
      ) : (
        <>
          <p className="text-sm text-muted-foreground mb-4">
            {tf(products.length === 1 ? 'catalog.onOfferOne' : 'catalog.onOfferMany', { count: products.length })}
          </p>
          <ProductGrid
            products={products}
            onAddToCart={(id) => { addItem(id); addToast(t('toast.addedToCart')); }}
          />
        </>
      )}
    </div>
  );
}

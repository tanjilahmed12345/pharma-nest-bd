'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { useCurrentUser } from '@/hooks';
import { useLoad } from '@/hooks/use-load';
import { wishlistService } from '@/services/wishlist';
import { useCartStore } from '@/store/cart.store';
import { useToastStore } from '@/store/toast.store';
import { useTranslation } from '@/lib/i18n/use-translation';
import { ProductGrid } from '@/components/product/product-grid';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { ProductGridSkeleton } from '@/components/ui/loading-skeleton';
import { Heart } from 'lucide-react';

export function AccountWishlistContent() {
  const { userId } = useCurrentUser();
  const addToCart = useCartStore((s) => s.addItem);
  const addToast = useToastStore((s) => s.addToast);
  const { t } = useTranslation();

  const loader = useCallback(() => wishlistService.getWishlistProducts(userId!), [userId]);
  const { data: products, isLoading, error, reload } = useLoad(loader, !!userId);

  const handleAddToCart = (productId: string) => {
    addToCart(productId);
    addToast(t('toast.addedToCart'));
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('acctWish.title')}</h1>

      {isLoading ? (
        <ProductGridSkeleton count={3} />
      ) : error ? (
        <ErrorState
          title={t('acctWish.loadError')}
          description={t('orderList.loadErrorDesc')}
          retryLabel={t('common.retry')}
          onRetry={reload}
        />
      ) : !products || products.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-12 w-12" />}
          title={t('acctWish.emptyTitle')}
          description={t('acctWish.emptyDesc')}
          action={
            <Link href="/shop">
              <Button>{t('acctWish.browse')}</Button>
            </Link>
          }
        />
      ) : (
        <ProductGrid products={products} onAddToCart={handleAddToCart} columns={3} />
      )}
    </div>
  );
}

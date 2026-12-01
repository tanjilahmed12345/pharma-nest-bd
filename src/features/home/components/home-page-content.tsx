'use client';

import { useCallback, useEffect, useState } from 'react';
import { Product, Category } from '@/types';
import { catalogService } from '@/services/catalog';
import { orderService } from '@/services/orders';
import { reviewService } from '@/services/review';
import { useCartStore } from '@/store/cart.store';
import { useToastStore } from '@/store/toast.store';
import { useUIStore } from '@/store/ui.store';
import { useTranslation } from '@/lib/i18n/use-translation';

import { HeroSection } from '@/components/home/hero-section';
import { TrustBadges } from '@/components/home/trust-badges';
import { CategoryRail } from '@/components/home/category-rail';
import { OffersStrip } from '@/components/home/offers-strip';
import { HealthConcerns } from '@/components/home/health-concerns';
import { HowItWorks } from '@/components/home/how-it-works';
import { FeaturedProductsSection } from '@/components/home/featured-products-section';
import { rankBestSellers } from '@/components/home/best-sellers';
import { PrescriptionCta } from '@/components/home/prescription-cta';
import { BrandStrip } from '@/components/home/brand-strip';
import { FaqPreview } from '@/components/home/faq-preview';
import { Button } from '@/components/ui/button';
import { ProductGridSkeleton } from '@/components/ui/loading-skeleton';

/** Fewer than this and a "best sellers" row would look like a coincidence, so it is hidden. */
const MIN_BEST_SELLERS = 4;

export function HomePageContent() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [otcProducts, setOtcProducts] = useState<Product[]>([]);
  const [rxProducts, setRxProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const addItem = useCartStore((s) => s.addItem);
  const addToast = useToastStore((s) => s.addToast);
  const { t } = useTranslation();
  const isDataReady = useUIStore((s) => s.isDataReady);

  useEffect(() => {
    if (!isDataReady) return;
    let cancelled = false;
    async function load() {
      try {
        const [cats, feat, otcRes, rxRes, all, orders] = await Promise.all([
          catalogService.getActiveCategories(),
          catalogService.getFeaturedProducts(),
          catalogService.getOtcProducts({ pageSize: 8 }),
          catalogService.getRxProducts({ pageSize: 8 }),
          catalogService.getProducts({ pageSize: 500 }),
          orderService.getOrders(),
        ]);
        if (cancelled) return;
        setCategories(cats);
        setFeatured(feat);
        setOtcProducts(otcRes.data);
        setRxProducts(rxRes.data);
        const ranked = rankBestSellers(all.data, orders, (id) => reviewService.getReviewSummary(id).totalReviews);
        setBestSellers(ranked.length >= MIN_BEST_SELLERS ? ranked : []);
        setHasError(false);
      } catch {
        if (!cancelled) setHasError(true);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [isDataReady, attempt]);

  const retry = useCallback(() => {
    setIsLoading(true);
    setAttempt((n) => n + 1);
  }, []);

  const handleAddToCart = (productId: string) => {
    addItem(productId);
    addToast(t('toast.addedToCart'));
  };

  const viewAll = t('section.viewAll');

  return (
    <>
      <HeroSection showcase={featured} />

      {categories.length > 0 && <CategoryRail categories={categories} />}

      <OffersStrip />

      <HealthConcerns categories={categories} />

      {isLoading ? (
        <section className="py-6 md:py-8" aria-busy="true">
          <div className="container-custom">
            <ProductGridSkeleton />
          </div>
        </section>
      ) : hasError ? (
        <section className="py-6 md:py-8">
          <div className="container-custom">
            <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card p-6 text-center">
              <p className="text-sm text-muted-foreground">{t('common.error')}</p>
              <Button variant="outline" onClick={retry}>
                {t('common.retry')}
              </Button>
            </div>
          </div>
        </section>
      ) : (
        <>
          <FeaturedProductsSection
            products={featured.slice(0, 8)}
            title={t('section.featuredProducts')}
            subtitle={t('section.popularMedicines')}
            viewAllHref="/shop?sort=latest"
            viewAllLabel={viewAll}
            onAddToCart={handleAddToCart}
          />

          <FeaturedProductsSection
            products={bestSellers}
            title={t('home.bestSellers')}
            subtitle={t('home.bestSellersDesc')}
            viewAllHref="/shop"
            viewAllLabel={viewAll}
            onAddToCart={handleAddToCart}
          />
        </>
      )}

      <PrescriptionCta />

      <HowItWorks />

      {!isLoading && !hasError && (
        <>
          <FeaturedProductsSection
            products={otcProducts}
            title={t('section.otcMedicines')}
            subtitle={t('section.otcDesc')}
            viewAllHref="/otc"
            viewAllLabel={viewAll}
            onAddToCart={handleAddToCart}
          />

          <FeaturedProductsSection
            products={rxProducts}
            title={t('section.rxMedicines')}
            subtitle={t('section.rxDesc')}
            viewAllHref="/rx"
            viewAllLabel={viewAll}
            onAddToCart={handleAddToCart}
          />
        </>
      )}

      <TrustBadges />
      <BrandStrip />
      <FaqPreview />
    </>
  );
}

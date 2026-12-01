'use client';

import Link from 'next/link';
import { ShoppingCart } from 'lucide-react';
import { Product } from '@/types';
import { Price } from '@/components/ui/price';
import { MedicineImage } from './medicine-image';
import { StarRating } from './star-rating';
import { PrescriptionBadge } from './prescription-badge';
import { StockBadge } from './stock-badge';
import { reviewService } from '@/services/review';
import { useTranslation } from '@/lib/i18n/use-translation';
import { cn } from '@/lib/utils';

export interface ProductCardProps {
  product: Product;
  onAddToCart?: (productId: string) => void;
  className?: string;
}

export function ProductCard({ product, onAddToCart, className }: ProductCardProps) {
  const isOutOfStock = product.stockQty <= 0;
  const reviewSummary = reviewService.getReviewSummary(product.id);
  const { t, n } = useTranslation();

  return (
    <div className={cn('group bg-card rounded-xl border border-border overflow-hidden hover:shadow-raised shadow-card transition-shadow', className)}>
      {/* Image */}
      <Link href={`/product/${product.slug}`} className="block relative overflow-hidden">
        <MedicineImage
          name={product.name}
          dosageForm={product.dosageForm}
          strength={product.strength}
          manufacturer={product.manufacturer}
          genericName={product.genericName}
          image={product.image}
          isPrescriptionRequired={product.isPrescriptionRequired}
          size="sm"
        />
        {/* Badges overlay */}
        <div className="absolute top-2 left-2 flex flex-col items-start gap-1">
          {product.isPrescriptionRequired && <PrescriptionBadge />}
          {product.discountPrice && (
            <span className="inline-flex px-1.5 py-0.5 bg-danger text-danger-foreground text-xs font-bold rounded">
              {t('product.sale')}
            </span>
          )}
        </div>
      </Link>

      {/* Info */}
      <div className="p-3">
        <Link href={`/product/${product.slug}`} className="block">
          <h3 className="text-sm font-semibold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
            {product.name}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
            {product.genericName}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {product.manufacturer}
          </p>
          {reviewSummary.totalReviews > 0 && (
            <div className="flex items-center gap-1 mt-1">
              <StarRating rating={reviewSummary.averageRating} size="sm" />
              <span className="text-xs text-muted-foreground">({n(reviewSummary.totalReviews)})</span>
            </div>
          )}
        </Link>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <Price price={product.price} discountPrice={product.discountPrice} size="sm" showBadge={false} />
          <StockBadge stockQty={product.stockQty} />
        </div>

        <button
          onClick={() => onAddToCart?.(product.id)}
          disabled={isOutOfStock}
          className={cn(
            'mt-2.5 w-full h-11 flex items-center justify-center gap-1.5 text-sm font-medium rounded-lg transition-colors cursor-pointer',
            isOutOfStock
              ? 'bg-muted text-muted-foreground cursor-not-allowed'
              : 'bg-primary text-primary-foreground hover:bg-primary-dark'
          )}
        >
          <ShoppingCart className="h-4 w-4" aria-hidden="true" />
          {isOutOfStock ? t('product.outOfStock') : t('product.addToCart')}
        </button>
      </div>
    </div>
  );
}

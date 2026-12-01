import { cn } from '@/lib/utils';
import { formatPrice, getDiscountPercentage } from '@/lib/utils';

/**
 * Inline amount in taka. Always use this (or <Price>) instead of calling
 * formatPrice() in JSX so figures use tabular numerals and line up in columns.
 */
export function Money({
  amount,
  className,
  negative,
}: {
  amount: number;
  className?: string;
  /** Prefix with a minus sign (discount lines). */
  negative?: boolean;
}) {
  return (
    <span className={cn('price tabular-nums', className)}>
      {negative ? '-' : ''}
      {formatPrice(amount)}
    </span>
  );
}

export interface PriceProps {
  price: number;
  discountPrice?: number;
  size?: 'sm' | 'md' | 'lg';
  showBadge?: boolean;
  className?: string;
}

const sizeStyles = {
  sm: { price: 'text-sm', original: 'text-xs', badge: 'text-xs' },
  md: { price: 'text-base', original: 'text-xs', badge: 'text-xs' },
  lg: { price: 'text-xl', original: 'text-sm', badge: 'text-xs' },
};

export function Price({ price, discountPrice, size = 'md', showBadge = true, className }: PriceProps) {
  const s = sizeStyles[size];
  const hasDiscount = discountPrice !== undefined && discountPrice < price;
  const discountPct = hasDiscount ? getDiscountPercentage(price, discountPrice!) : 0;

  return (
    <div className={cn('flex items-center gap-x-2 gap-y-0.5 flex-wrap', className)}>
      <Money amount={hasDiscount ? discountPrice! : price} className={cn('font-bold text-primary', s.price)} />
      {hasDiscount && (
        <>
          <del className={cn('text-muted-foreground', s.original)}>
            <span className="sr-only">Original price </span>
            <Money amount={price} />
          </del>
          {showBadge && discountPct > 0 && (
            <span className={cn('price bg-danger/10 text-danger font-semibold px-1.5 py-0.5 rounded', s.badge)}>
              -{discountPct}%
            </span>
          )}
        </>
      )}
    </div>
  );
}

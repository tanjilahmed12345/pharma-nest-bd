'use client';

import { cn } from '@/lib/utils';
import { formatPrice, getDiscountPercentage } from '@/lib/utils';
import { useTranslation } from '@/lib/i18n/use-translation';
import { localizeDigits } from '@/lib/i18n/format';
import { t as translate, type Locale } from '@/lib/i18n/translations';

/**
 * Inline amount in taka. Always use this (or <Price>) instead of calling
 * formatPrice() in JSX so figures use tabular numerals and line up in columns,
 * and so Bangla visitors see Bangla digits (৳১২৩.০০).
 */
export function Money({
  amount,
  className,
  negative,
  locale,
}: {
  amount: number;
  className?: string;
  /** Force a locale (the admin panel passes 'en'); omitted means follow the visitor's language. */
  locale?: Locale;
  /** Prefix with a minus sign (discount lines). */
  negative?: boolean;
}) {
  const { locale: active } = useTranslation();
  return (
    <span className={cn('price tabular-nums', className)}>
      {negative ? '-' : ''}
      {formatPrice(amount, locale ?? active)}
    </span>
  );
}

export interface PriceProps {
  price: number;
  discountPrice?: number;
  size?: 'sm' | 'md' | 'lg';
  showBadge?: boolean;
  className?: string;
  /** Force a locale (the admin panel passes 'en'). */
  locale?: Locale;
}

const sizeStyles = {
  sm: { price: 'text-sm', original: 'text-xs', badge: 'text-xs' },
  md: { price: 'text-base', original: 'text-xs', badge: 'text-xs' },
  lg: { price: 'text-xl', original: 'text-sm', badge: 'text-xs' },
};

export function Price({ price, discountPrice, size = 'md', showBadge = true, className, locale }: PriceProps) {
  const { locale: active } = useTranslation();
  const loc = locale ?? active;
  const s = sizeStyles[size];
  const hasDiscount = discountPrice !== undefined && discountPrice < price;
  const discountPct = hasDiscount ? getDiscountPercentage(price, discountPrice!) : 0;

  return (
    <div className={cn('flex items-center gap-x-2 gap-y-0.5 flex-wrap', className)}>
      <Money amount={hasDiscount ? discountPrice! : price} locale={loc} className={cn('font-bold text-primary', s.price)} />
      {hasDiscount && (
        <>
          <del className={cn('text-muted-foreground', s.original)}>
            <span className="sr-only">{translate('price.original', loc)} </span>
            <Money amount={price} locale={loc} />
          </del>
          {showBadge && discountPct > 0 && (
            <span className={cn('price bg-danger/10 text-danger font-semibold px-1.5 py-0.5 rounded', s.badge)}>
              -{localizeDigits(discountPct, loc)}%
            </span>
          )}
        </>
      )}
    </div>
  );
}

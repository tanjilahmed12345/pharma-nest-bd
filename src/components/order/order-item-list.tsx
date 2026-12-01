'use client';

import { OrderItem } from '@/types';
import { Money } from '@/components/ui/price';
import { PrescriptionBadge } from '@/components/product/prescription-badge';
import { useTranslation } from '@/lib/i18n/use-translation';
import { effectiveUnitPrice } from '@/lib/pricing';
import { interpolate, localizeDigits } from '@/lib/i18n/format';
import { t as translate, type Locale } from '@/lib/i18n/translations';
import { Pill } from 'lucide-react';

export interface OrderItemListProps {
  items: OrderItem[];
  /** Force a locale (the admin panel passes 'en'); omitted follows the visitor's language. */
  locale?: Locale;
}

export function OrderItemList({ items, locale }: OrderItemListProps) {
  const { locale: active } = useTranslation();
  const loc = locale ?? active;

  return (
    <ul className="divide-y divide-border">
      {items.map((item, idx) => (
        <li key={`${item.productId}-${idx}`} className="flex gap-3 py-3">
          <div className="h-12 w-12 bg-muted rounded-lg flex items-center justify-center shrink-0" aria-hidden="true">
            <Pill className="h-5 w-5 text-muted-foreground/60" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium line-clamp-2 break-words">{item.productName}</p>
            <p className="text-xs text-muted-foreground">
              {[item.strength, item.packSize, interpolate(translate('orderDetail.qty', loc), { n: localizeDigits(item.quantity, loc) })].filter(Boolean).join(' · ')}
            </p>
            {item.isPrescriptionRequired && <PrescriptionBadge className="mt-1" />}
          </div>
          <span className="text-sm font-semibold shrink-0">
            <Money amount={effectiveUnitPrice(item.price, item.discountPrice) * item.quantity} locale={loc} />
          </span>
        </li>
      ))}
    </ul>
  );
}

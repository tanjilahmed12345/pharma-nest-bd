'use client';

import { OrderItem } from '@/types';
import { Money } from '@/components/ui/price';
import { PrescriptionBadge } from '@/components/product/prescription-badge';
import { useTranslation } from '@/lib/i18n/use-translation';
import { interpolate } from '@/lib/i18n/format';
import { effectiveUnitPrice } from '@/lib/pricing';
import { Pill } from 'lucide-react';

export interface OrderItemListProps {
  items: OrderItem[];
}

export function OrderItemList({ items }: OrderItemListProps) {
  const { t } = useTranslation();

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
              {[item.strength, item.packSize, interpolate(t('orderDetail.qty'), { n: item.quantity })].filter(Boolean).join(' · ')}
            </p>
            {item.isPrescriptionRequired && <PrescriptionBadge className="mt-1" />}
          </div>
          <span className="text-sm font-semibold shrink-0">
            <Money amount={effectiveUnitPrice(item.price, item.discountPrice) * item.quantity} />
          </span>
        </li>
      ))}
    </ul>
  );
}

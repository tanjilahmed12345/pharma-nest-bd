'use client';

import type { Order } from '@/types';
import { Money } from '@/components/ui/price';
import { useTranslation } from '@/lib/i18n/use-translation';
import { interpolate } from '@/lib/i18n/format';
import { getOrderSavings } from '@/lib/orders/order-view';
import { BadgePercent } from 'lucide-react';

/** Subtotal, coupon, delivery and total, plus "You saved" when product or coupon discounts applied. */
export function OrderTotals({ order }: { order: Pick<Order, 'items' | 'subtotal' | 'discount' | 'couponCode' | 'deliveryCharge' | 'total'> }) {
  const { t } = useTranslation();
  const saved = getOrderSavings(order);

  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between gap-3">
        <dt className="text-muted-foreground">{t('checkout.subtotal')}</dt>
        <dd><Money amount={order.subtotal} /></dd>
      </div>
      {order.discount > 0 && (
        <div className="flex justify-between gap-3 text-success">
          <dt>{order.couponCode ? interpolate(t('orderDetail.coupon'), { code: order.couponCode }) : t('orderDetail.couponPlain')}</dt>
          <dd><Money amount={order.discount} negative /></dd>
        </div>
      )}
      <div className="flex justify-between gap-3">
        <dt className="text-muted-foreground">{t('checkout.delivery')}</dt>
        <dd>{order.deliveryCharge === 0 ? t('checkout.free') : <Money amount={order.deliveryCharge} />}</dd>
      </div>
      <div className="flex justify-between gap-3 border-t border-border pt-2 text-base font-bold">
        <dt>{t('orderDetail.total')}</dt>
        <dd className="text-primary"><Money amount={order.total} /></dd>
      </div>
      {saved > 0 && (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-success/10 px-3 py-2 font-medium text-success">
          <dt className="flex items-center gap-1.5">
            <BadgePercent className="h-4 w-4" aria-hidden="true" />
            {t('orderDetail.saved')}
          </dt>
          <dd><Money amount={saved} /></dd>
        </div>
      )}
    </dl>
  );
}

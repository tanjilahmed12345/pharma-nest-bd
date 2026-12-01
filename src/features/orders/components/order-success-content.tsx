'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { OrderStatus, PaymentMethod, PaymentStatus } from '@/types';
import { orderService } from '@/services/orders';
import { useLoad } from '@/hooks/use-load';
import { AppError } from '@/lib/utils/app-error';
import { useTranslation } from '@/lib/i18n/use-translation';
import { interpolate } from '@/lib/i18n/format';
import { formatPrice } from '@/lib/utils';
import { OrderStatusBadge } from '@/components/order/order-status-badge';
import { OrderTimeline } from '@/components/order/order-timeline';
import { OrderItemList } from '@/components/order/order-item-list';
import { OrderTotals } from '@/components/order/order-totals';
import { OrderAddressCard, OrderPaymentCard } from '@/components/order/order-address-payment';
import { Card } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton, SkeletonGroup } from '@/components/ui/loading-skeleton';
import { CheckCircle2, ShoppingBag, Search } from 'lucide-react';

interface OrderSuccessContentProps {
  orderNumber: string;
}

export function OrderSuccessContent({ orderNumber }: OrderSuccessContentProps) {
  const { t } = useTranslation();
  const loader = useCallback(() => orderService.getOrderByNumber(orderNumber), [orderNumber]);
  const { data: order, isLoading, error, reload } = useLoad(loader);

  if (isLoading) {
    return (
      <SkeletonGroup label={t('common.loading')} className="container-custom mx-auto max-w-2xl space-y-4 py-10">
        <Skeleton className="mx-auto h-16 w-16 rounded-full" />
        <Skeleton className="mx-auto h-8 w-64" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </SkeletonGroup>
    );
  }

  if (error && !(error instanceof AppError && error.code === 'NOT_FOUND')) {
    return (
      <div className="container-custom py-12">
        <ErrorState
          title={t('orderDetail.loadError')}
          description={t('orderList.loadErrorDesc')}
          retryLabel={t('common.retry')}
          onRetry={reload}
        />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container-custom py-12">
        <EmptyState
          icon={<Search className="h-12 w-12" />}
          title={t('orderSuccess.notFoundTitle')}
          description={interpolate(t('orderSuccess.notFoundDesc'), { order: orderNumber })}
          action={
            <Link href="/shop">
              <Button>{t('orderSuccess.continue')}</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const itemCount = order.items.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="container-custom mx-auto max-w-2xl py-8">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/10" aria-hidden="true">
          <CheckCircle2 className="h-8 w-8 text-success" />
        </div>
        <h1 className="mb-1 text-2xl font-bold text-foreground">{t('orderSuccess.title')}</h1>
        <p className="text-muted-foreground">{t('orderSuccess.thanks')}</p>
      </div>

      <Card className="mb-4 text-center">
        <p className="text-sm text-muted-foreground">{t('orderSuccess.orderNumber')}</p>
        <p className="mt-1 break-all font-mono text-xl font-bold text-primary">{order.orderNumber}</p>
        <div className="mt-2">
          <OrderStatusBadge status={order.orderStatus} />
        </div>
      </Card>

      {order.orderStatus === OrderStatus.PRESCRIPTION_REVIEW_PENDING && (
        <Alert variant="warning" title={t('orderSuccess.rxTitle')} className="mb-4">
          {t('orderSuccess.rxDesc')}
        </Alert>
      )}

      {order.paymentMethod !== PaymentMethod.COD && order.paymentStatus === PaymentStatus.SUBMITTED && (
        <Alert variant="info" title={t('orderSuccess.payTitle')} className="mb-4">
          {t('orderSuccess.payDesc')}
        </Alert>
      )}

      {order.paymentMethod === PaymentMethod.COD && (
        <Alert variant="info" title={t('orderSuccess.codTitle')} className="mb-4">
          {interpolate(t('orderSuccess.codDesc'), { amount: formatPrice(order.total) })}
        </Alert>
      )}

      <div className="space-y-4">
        <Card>
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <ShoppingBag className="h-4 w-4 text-primary" aria-hidden="true" />
            {interpolate(t('orderDetail.itemsCount'), { n: itemCount })}
          </h2>
          <OrderItemList items={order.items} />
        </Card>

        <Card>
          <OrderTotals order={order} />
        </Card>

        <OrderAddressCard address={order.shippingAddress} />
        <OrderPaymentCard order={order} />

        <Card>
          <h2 className="mb-3 text-sm font-semibold">{t('orderDetail.timeline')}</h2>
          <OrderTimeline timeline={order.statusTimeline} />
        </Card>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link href="/track-order" className="flex-1">
          <Button fullWidth variant="outline">
            <Search className="h-4 w-4" aria-hidden="true" />
            {t('orderSuccess.track')}
          </Button>
        </Link>
        <Link href="/shop" className="flex-1">
          <Button fullWidth>
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            {t('orderSuccess.continue')}
          </Button>
        </Link>
      </div>
    </div>
  );
}

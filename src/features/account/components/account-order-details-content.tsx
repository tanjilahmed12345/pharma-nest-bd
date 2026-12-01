'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { orderService } from '@/services/orders';
import { useCurrentUser } from '@/hooks';
import { useLoad } from '@/hooks/use-load';
import { useReorder } from '@/hooks/use-reorder';
import { useOrderLabels } from '@/hooks/use-order-labels';
import { interpolate } from '@/lib/i18n/format';
import { AppError } from '@/lib/utils/app-error';
import { OrderStatusBadge } from '@/components/order/order-status-badge';
import { OrderTimeline } from '@/components/order/order-timeline';
import { OrderItemList } from '@/components/order/order-item-list';
import { OrderTotals } from '@/components/order/order-totals';
import { OrderAddressCard, OrderPaymentCard } from '@/components/order/order-address-payment';
import { RefillReminderCard } from '@/components/order/refill-reminder-card';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton, SkeletonGroup } from '@/components/ui/loading-skeleton';
import { ArrowLeft, FileDown, RotateCcw, Search } from 'lucide-react';
import { downloadInvoice } from '@/lib/utils/generate-invoice';

export function AccountOrderDetailsContent({ orderId }: { orderId: string }) {
  const { t, date } = useOrderLabels();
  const { userId } = useCurrentUser();
  const { reorder, pendingOrderId } = useReorder();

  const loader = useCallback(async () => {
    const order = await orderService.getOrderById(orderId);
    // Orders belong to one account; show "not found" rather than another customer's order.
    if (userId && order.userId !== userId) throw AppError.notFound('Order');
    return order;
  }, [orderId, userId]);
  const { data: order, isLoading, error, reload } = useLoad(loader, !!userId);

  const backLink = (
    <Link href="/account/orders">
      <Button variant="outline">{t('orderDetail.back')}</Button>
    </Link>
  );

  if (isLoading) {
    return (
      <SkeletonGroup label={t('common.loading')} className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-60 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
      </SkeletonGroup>
    );
  }

  if (error) {
    if (error instanceof AppError && error.code === 'NOT_FOUND') {
      return (
        <EmptyState
          icon={<Search className="h-12 w-12" />}
          title={t('orderDetail.notFound')}
          description={t('orderDetail.notFoundDesc')}
          action={backLink}
        />
      );
    }
    return (
      <ErrorState
        title={t('orderDetail.loadError')}
        description={t('orderList.loadErrorDesc')}
        retryLabel={t('common.retry')}
        onRetry={reload}
        action={backLink}
      />
    );
  }

  if (!order) return null;

  const itemCount = order.items.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href="/account/orders" className="mb-1 inline-flex items-center gap-1 text-sm text-primary hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> {t('orderDetail.back')}
          </Link>
          <h1 className="break-all font-mono text-xl font-bold">{order.orderNumber}</h1>
          <p className="text-sm text-muted-foreground">{interpolate(t('orderDetail.placedOn'), { date: date(order.createdAt) })}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.orderStatus} />
          <Button variant="outline" size="sm" onClick={() => downloadInvoice(order)}>
            <FileDown className="h-3.5 w-3.5" aria-hidden="true" /> {t('orderDetail.invoice')}
          </Button>
          <Button variant="outline" size="sm" isLoading={pendingOrderId === order.id} onClick={() => reorder(order)}>
            {pendingOrderId !== order.id && <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
            {t('reorder.button')}
          </Button>
        </div>
      </div>

      <Card>
        <h2 className="mb-2 text-sm font-semibold">{interpolate(t('orderDetail.itemsCount'), { n: itemCount })}</h2>
        <OrderItemList items={order.items} />
      </Card>

      <Card>
        <OrderTotals order={order} />
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <OrderAddressCard address={order.shippingAddress} />
        <OrderPaymentCard order={order} />
      </div>

      <RefillReminderCard order={order} />

      <Card>
        <h2 className="mb-3 text-sm font-semibold">{t('orderDetail.timeline')}</h2>
        <OrderTimeline timeline={order.statusTimeline} />
      </Card>
    </div>
  );
}

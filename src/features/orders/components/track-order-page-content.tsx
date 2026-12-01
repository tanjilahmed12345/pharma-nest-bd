'use client';

import { useOrderTracking } from '@/hooks';
import { useOrderLabels } from '@/hooks/use-order-labels';
import { interpolate } from '@/lib/i18n/format';
import { TrackingSearchForm } from '@/components/order/tracking-search-form';
import { OrderStatusBadge } from '@/components/order/order-status-badge';
import { OrderTimeline } from '@/components/order/order-timeline';
import { Breadcrumb } from '@/components/ui/breadcrumb';
import { Card } from '@/components/ui/card';
import { Search } from 'lucide-react';

export function TrackOrderPageContent() {
  const { order, isLoading, error, trackOrder } = useOrderTracking();
  const { t, date } = useOrderLabels();

  const errorMessage = error === 'notFound' ? t('trackOrder.notFound') : error ? t('trackOrder.failed') : null;

  return (
    <div className="container-custom py-6">
      <Breadcrumb items={[{ label: t('nav.home'), href: '/' }, { label: t('nav.trackOrder') }]} className="mb-4" />

      <div className="mx-auto max-w-xl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10" aria-hidden="true">
            <Search className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-2xl font-bold">{t('trackOrder.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('trackOrder.subtitle')}</p>
        </div>

        <Card padding="lg" className="mb-6">
          <TrackingSearchForm onSearch={trackOrder} isLoading={isLoading} error={errorMessage} />
        </Card>

        {order && (
          <div className="space-y-4" aria-live="polite">
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm text-muted-foreground">{t('trackOrder.order')}</p>
                  <p className="break-all font-mono text-lg font-bold">{order.orderNumber}</p>
                  <p className="text-xs text-muted-foreground">{interpolate(t('trackOrder.placed'), { date: date(order.placedAt) })}</p>
                </div>
                <OrderStatusBadge status={order.status} />
              </div>
            </Card>

            <Card>
              <h2 className="mb-2 text-sm font-semibold">{t('trackOrder.items')}</h2>
              <ul className="divide-y divide-border text-sm">
                {order.items.map((item, i) => (
                  <li key={`${item.productName}-${i}`} className="flex justify-between gap-3 py-2">
                    <span className="min-w-0 break-words">{item.productName}</span>
                    <span className="shrink-0 text-muted-foreground">× {item.quantity}</span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card>
              <h2 className="mb-3 text-sm font-semibold">{t('trackOrder.timeline')}</h2>
              <OrderTimeline timeline={order.timeline} />
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { useCurrentUser } from '@/hooks';
import { useLoad } from '@/hooks/use-load';
import { useReorder } from '@/hooks/use-reorder';
import { orderService } from '@/services/orders';
import { useTranslation } from '@/lib/i18n/use-translation';
import { OrderCard } from '@/components/order/order-card';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton, SkeletonGroup } from '@/components/ui/loading-skeleton';
import { Tabs, Tab } from '@/components/ui/tabs';
import { Package } from 'lucide-react';

export function AccountOrdersContent() {
  const { t } = useTranslation();
  const { userId } = useCurrentUser();
  const [activeTab, setActiveTab] = useState('all');
  const { reorder, pendingOrderId } = useReorder();

  const loader = useCallback(() => orderService.getOrders(userId ?? undefined), [userId]);
  const { data, isLoading, error, reload } = useLoad(loader, !!userId);
  const orders = useMemo(() => data ?? [], [data]);

  const tabs: Tab[] = [
    { id: 'all', label: t('orderList.tabAll') },
    { id: 'pending', label: t('orderList.tabPending') },
    { id: 'prescription_review_pending', label: t('orderList.tabRx') },
    { id: 'delivered', label: t('orderList.tabDelivered') },
    { id: 'cancelled', label: t('orderList.tabCancelled') },
  ];

  const filtered = activeTab === 'all' ? orders : orders.filter((o) => o.orderStatus === activeTab);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('orderList.title')}</h1>

      {isLoading ? (
        <SkeletonGroup label={t('common.loading')} className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </SkeletonGroup>
      ) : error ? (
        <ErrorState
          title={t('orderList.loadError')}
          description={t('orderList.loadErrorDesc')}
          retryLabel={t('common.retry')}
          onRetry={reload}
        />
      ) : (
        <>
          <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

          {filtered.length === 0 ? (
            <EmptyState
              icon={<Package className="h-12 w-12" />}
              title={t('orderList.emptyTitle')}
              description={activeTab === 'all' ? t('orderList.emptyAll') : t('orderList.emptyFiltered')}
              action={
                <Link href="/shop">
                  <Button>{t('orderList.shopNow')}</Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {filtered.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  href={`/account/orders/${order.id}`}
                  onReorder={reorder}
                  isReordering={pendingOrderId === order.id}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

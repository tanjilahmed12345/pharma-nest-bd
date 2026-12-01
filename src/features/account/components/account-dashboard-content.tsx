'use client';

import { useCallback } from 'react';
import Link from 'next/link';
import { useCurrentUser } from '@/hooks';
import { useLoad } from '@/hooks/use-load';
import { useReorder } from '@/hooks/use-reorder';
import { orderService } from '@/services/orders';
import { prescriptionService } from '@/services/prescription';
import { addressService } from '@/services/address';
import { wishlistService } from '@/services/wishlist';
import { useTranslation } from '@/lib/i18n/use-translation';
import { interpolate } from '@/lib/i18n/format';
import { AccountStatCard } from '@/components/account/account-stat-card';
import { OrderCard } from '@/components/order/order-card';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton, SkeletonGroup } from '@/components/ui/loading-skeleton';
import { Package, FileText, MapPin, Heart, ArrowRight } from 'lucide-react';

const PENDING_STATUSES = ['pending', 'prescription_review_pending', 'processing'];

export function AccountDashboardContent() {
  const { t } = useTranslation();
  const { userName, userId } = useCurrentUser();
  const { reorder, pendingOrderId } = useReorder();

  const loader = useCallback(async () => {
    const [orders, prescriptions, addresses, wishlist] = await Promise.all([
      orderService.getOrders(userId!),
      prescriptionService.getPrescriptions(userId!),
      addressService.getAddresses(userId!),
      wishlistService.getWishlistIds(userId!),
    ]);
    return { orders, prescriptions: prescriptions.length, addresses: addresses.length, wishlist: wishlist.length };
  }, [userId]);
  const { data, isLoading, error, reload } = useLoad(loader, !!userId);

  if (isLoading) {
    return (
      <SkeletonGroup label={t('common.loading')} className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-40 rounded-xl" />
      </SkeletonGroup>
    );
  }

  if (error || !data) {
    return (
      <ErrorState
        title={t('acctDash.loadError')}
        description={t('orderList.loadErrorDesc')}
        retryLabel={t('common.retry')}
        onRetry={reload}
      />
    );
  }

  const { orders } = data;
  const pendingOrders = orders.filter((o) => PENDING_STATUSES.includes(o.orderStatus)).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{interpolate(t('acctDash.welcome'), { name: userName ?? '' })}</h1>
        <p className="text-sm text-muted-foreground">{t('account.manageDesc')}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <AccountStatCard label={t('account.totalOrders')} value={orders.length} icon={<Package className="h-5 w-5" />} />
        <AccountStatCard label={t('account.prescriptions')} value={data.prescriptions} icon={<FileText className="h-5 w-5" />} />
        <AccountStatCard label={t('account.addresses')} value={data.addresses} icon={<MapPin className="h-5 w-5" />} />
        <AccountStatCard label={t('account.wishlist')} value={data.wishlist} icon={<Heart className="h-5 w-5" />} />
      </div>

      {pendingOrders > 0 && (
        <Card className="border-warning/20 bg-warning/10">
          <p className="text-sm font-medium">
            {interpolate(t(pendingOrders === 1 ? 'acctDash.pendingOne' : 'acctDash.pendingMany'), { n: pendingOrders })}
          </p>
          <Link href="/account/orders" className="mt-1 inline-flex items-center gap-1 text-xs text-primary hover:underline">
            {t('account.viewOrders')} <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </Card>
      )}

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t('account.recentOrders')}</h2>
          <Link href="/account/orders" className="text-sm text-primary hover:underline">
            {t('common.viewAll')}
          </Link>
        </div>
        {orders.length === 0 ? (
          <Card>
            <p className="text-sm font-medium">{t('account.noOrders')}</p>
            <p className="text-sm text-muted-foreground">{t('acctDash.noOrdersDesc')}</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {orders.slice(0, 3).map((order) => (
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
      </div>
    </div>
  );
}

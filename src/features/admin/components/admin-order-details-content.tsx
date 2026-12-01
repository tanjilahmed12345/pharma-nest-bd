'use client';

import { useCallback, useState } from 'react';
import { OrderStatus } from '@/types';
import { adminOrderService } from '@/services/admin';
import { formatDate } from '@/lib/utils';
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from '@/lib/constants';
import { AppError } from '@/lib/utils/app-error';
import { AdminPageHeader } from './admin-page-header';
import { AdminOrderTimeline } from './admin-order-timeline';
import { AdminDetailSkeleton, AdminLoadError } from '@/components/admin/admin-states';
import { AdminLinkButton } from '@/components/admin/admin-link-button';
import { OrderStatusBadge } from '@/components/order/order-status-badge';
import { OrderItemList } from '@/components/order/order-item-list';
import { StatusPill } from '@/components/common/status-pill';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Money } from '@/components/ui/price';
import { useAdminData } from '../hooks/use-admin-data';
import { useAdminAction } from '../hooks/use-admin-action';
import { getNextOrderStatuses, getPrimaryNextStatus, isDestructiveOrderStatus } from '../lib/order-status';
import { ArrowLeft, MapPin, Wallet, Search } from 'lucide-react';

const methodLabels: Record<string, string> = { bkash: 'bKash', nagad: 'Nagad', rocket: 'Rocket', cod: 'Cash on Delivery' };

function actionLabel(status: OrderStatus): string {
  if (status === OrderStatus.CANCELLED) return 'Cancel order';
  if (status === OrderStatus.REJECTED) return 'Reject order';
  return `Mark as ${ORDER_STATUS_LABELS[status] || status}`;
}

export function AdminOrderDetailsContent({ orderId }: { orderId: string }) {
  const loadOrder = useCallback(() => adminOrderService.getOrderById(orderId), [orderId]);
  const { data: order, status, error, refresh, retry } = useAdminData(loadOrder);
  const { run, isPendingKey, isPending } = useAdminAction();
  const [confirmStatus, setConfirmStatus] = useState<OrderStatus | null>(null);

  const changeStatus = async (next: OrderStatus) => {
    const ok = await run(
      `status:${next}`,
      () => adminOrderService.updateOrderStatus(orderId, next, `Status updated to ${ORDER_STATUS_LABELS[next] || next}`),
      {
        success: `Order marked as ${ORDER_STATUS_LABELS[next] || next}`,
        failure: 'Could not update the order status. Please try again.',
      },
    );
    setConfirmStatus(null);
    // Refresh even on failure: the order may have changed underneath us.
    refresh();
    return ok;
  };

  if (status === 'loading') return <AdminDetailSkeleton label="Loading order" />;

  if (status === 'error') {
    if (error instanceof AppError && error.code === 'NOT_FOUND') {
      return (
        <EmptyState
          icon={<Search className="h-10 w-10" />}
          title="Order not found"
          description="This order does not exist or was removed."
          action={<AdminLinkButton href="/admin/orders" variant="outline">Back to Orders</AdminLinkButton>}
        />
      );
    }
    return <AdminLoadError what="this order" onRetry={retry} />;
  }

  if (!order) return <AdminLoadError what="this order" onRetry={retry} />;

  const nextStatuses = getNextOrderStatuses(order.orderStatus);
  const primary = getPrimaryNextStatus(order.orderStatus);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={order.orderNumber}
        description={`Placed on ${formatDate(order.createdAt)}`}
        actions={
          <AdminLinkButton href="/admin/orders" variant="outline" size="sm">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Back
          </AdminLinkButton>
        }
      />

      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-medium">Status:</h2>
          <OrderStatusBadge status={order.orderStatus} />
        </div>
        {nextStatuses.length > 0 ? (
          <div className="mt-3">
            <p className="mb-2 text-xs text-muted-foreground">Move this order to:</p>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              {nextStatuses.map((next) => {
                const destructive = isDestructiveOrderStatus(next);
                return (
                  <Button
                    key={next}
                    variant={destructive ? 'danger' : next === primary ? 'primary' : 'outline'}
                    onClick={() => (destructive ? setConfirmStatus(next) : void changeStatus(next))}
                    isLoading={isPendingKey(`status:${next}`)}
                    disabled={isPending && !isPendingKey(`status:${next}`)}
                  >
                    {actionLabel(next)}
                  </Button>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">
            This order is {(ORDER_STATUS_LABELS[order.orderStatus] || order.orderStatus).toLowerCase()}, so its status can no longer change.
          </p>
        )}
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold">Status timeline</h2>
        <AdminOrderTimeline timeline={order.statusTimeline} current={order.orderStatus} />
      </Card>

      <Card>
        <h2 className="mb-2 text-sm font-semibold">Items ({order.items.reduce((s, i) => s + i.quantity, 0)})</h2>
        <OrderItemList items={order.items} locale="en" />
      </Card>

      <Card>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <Money locale="en" amount={order.subtotal} />
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between text-success">
              <span>Discount</span>
              <Money locale="en" amount={order.discount} negative />
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-muted-foreground">Delivery</span>
            {order.deliveryCharge === 0 ? <span>Free</span> : <Money locale="en" amount={order.deliveryCharge} />}
          </div>
          <div className="flex justify-between border-t border-border pt-2 text-base font-bold">
            <span>Total</span>
            <Money locale="en" amount={order.total} className="text-primary" />
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
            <MapPin className="h-4 w-4 text-primary" aria-hidden="true" /> Delivery Address
          </h2>
          <p className="text-sm">{order.shippingAddress.fullName}</p>
          <p className="mt-1 break-words text-xs text-muted-foreground">
            {order.shippingAddress.houseFlat}, {order.shippingAddress.addressLine}, {order.shippingAddress.area}, {order.shippingAddress.district}
          </p>
          <p className="text-xs text-muted-foreground">{order.shippingAddress.phone}</p>
        </Card>
        <Card>
          <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
            <Wallet className="h-4 w-4 text-primary" aria-hidden="true" /> Payment
          </h2>
          <Badge variant="primary">{methodLabels[order.paymentMethod] || order.paymentMethod}</Badge>
          <div className="mt-1">
            <StatusPill status={order.paymentStatus} label={PAYMENT_STATUS_LABELS[order.paymentStatus] || order.paymentStatus} />
          </div>
        </Card>
      </div>

      <ConfirmDialog
        isOpen={confirmStatus !== null}
        title={confirmStatus === OrderStatus.REJECTED ? 'Reject this order?' : 'Cancel this order?'}
        description={
          <>
            Order <span className="font-mono font-semibold text-foreground">{order.orderNumber}</span> will be marked{' '}
            {confirmStatus === OrderStatus.REJECTED ? 'rejected' : 'cancelled'} and the customer will see that status. This is final: the order cannot be
            reopened.
          </>
        }
        confirmLabel={confirmStatus === OrderStatus.REJECTED ? 'Reject order' : 'Cancel order'}
        cancelLabel="Keep order"
        isLoading={confirmStatus !== null && isPendingKey(`status:${confirmStatus}`)}
        onConfirm={() => confirmStatus && void changeStatus(confirmStatus)}
        onCancel={() => setConfirmStatus(null)}
        fallbackFocusSelector="#admin-main"
      />
    </div>
  );
}

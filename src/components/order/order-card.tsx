'use client';

import Link from 'next/link';
import { Order } from '@/types';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Money } from '@/components/ui/price';
import { StatusPill } from '@/components/common/status-pill';
import { useOrderLabels } from '@/hooks/use-order-labels';
import { interpolate } from '@/lib/i18n/format';
import { OrderStatusBadge } from './order-status-badge';
import { Package, RotateCcw } from 'lucide-react';

export interface OrderCardProps {
  order: Order;
  href?: string;
  /** Shows a Reorder button when provided. */
  onReorder?: (order: Order) => void;
  isReordering?: boolean;
}

/**
 * One order in a list. The whole card is a link (via the order number's stretched link),
 * and the Reorder button sits above it, so there is never a button nested inside a link.
 */
export function OrderCard({ order, href, onReorder, isReordering }: OrderCardProps) {
  const { t, paymentStatus, date } = useOrderLabels();
  const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);

  const number = <span className="text-sm font-bold font-mono break-all">{order.orderNumber}</span>;

  return (
    <Card hover={!!href} padding="md" className="relative">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="h-10 w-10 bg-primary/5 rounded-lg flex items-center justify-center shrink-0" aria-hidden="true">
            <Package className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            {href ? (
              <Link href={href} className="rounded-sm after:absolute after:inset-0 after:content-['']">
                {number}
              </Link>
            ) : (
              number
            )}
            <p className="text-xs text-muted-foreground">{date(order.createdAt)}</p>
          </div>
        </div>
        <OrderStatusBadge status={order.orderStatus} className="shrink-0" />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="text-muted-foreground">
            {interpolate(t(itemCount === 1 ? 'orderList.itemOne' : 'orderList.itemMany'), { n: itemCount })}
          </span>
          <StatusPill status={order.paymentStatus} label={paymentStatus(order.paymentStatus)} />
        </div>
        <span className="font-bold text-primary">
          <Money amount={order.total} />
        </span>
      </div>

      {onReorder && (
        <div className="relative z-10 mt-3 border-t border-border pt-3">
          <Button variant="outline" size="sm" isLoading={isReordering} onClick={() => onReorder(order)}>
            {!isReordering && <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
            {t('reorder.button')}
            <span className="sr-only"> {order.orderNumber}</span>
          </Button>
        </div>
      )}
    </Card>
  );
}

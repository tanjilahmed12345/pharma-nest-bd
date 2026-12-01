'use client';

import {
  Ban,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSearch,
  PackageCheck,
  Settings2,
  Truck,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { OrderStatus } from '@/types';
import type { OrderStatusEntry } from '@/types';
import { useOrderLabels } from '@/hooks/use-order-labels';
import { isTerminalFailure, sortTimeline } from '@/lib/orders/order-view';
import { cn } from '@/lib/utils';

export interface OrderTimelineProps {
  timeline: Pick<OrderStatusEntry, 'status' | 'timestamp' | 'note'>[];
  className?: string;
}

const STATUS_ICONS: Record<string, LucideIcon> = {
  [OrderStatus.PENDING]: Clock,
  [OrderStatus.PRESCRIPTION_REVIEW_PENDING]: FileSearch,
  [OrderStatus.APPROVED]: ClipboardCheck,
  [OrderStatus.PROCESSING]: Settings2,
  [OrderStatus.PACKED]: PackageCheck,
  [OrderStatus.SHIPPED]: Truck,
  [OrderStatus.OUT_FOR_DELIVERY]: Truck,
  [OrderStatus.DELIVERED]: CheckCheck,
  [OrderStatus.CANCELLED]: Ban,
  [OrderStatus.REJECTED]: XCircle,
};

/**
 * Vertical status history, oldest first. The last entry is the current status: it gets a
 * filled marker and bold text and is exposed with aria-current="step". Cancelled and
 * rejected end the flow, so they use the danger colour and a distinct icon.
 */
export function OrderTimeline({ timeline, className }: OrderTimelineProps) {
  const { orderStatus, dateTime, t } = useOrderLabels();
  const entries = sortTimeline(timeline);

  if (entries.length === 0) {
    return <p className={cn('text-sm text-muted-foreground', className)}>{t('orderTimeline.empty')}</p>;
  }

  return (
    <ol className={cn('space-y-0', className)} aria-label={t('orderTimeline.label')}>
      {entries.map((entry, idx) => {
        const isCurrent = idx === entries.length - 1;
        const failed = isTerminalFailure(entry.status);
        const Icon = isCurrent && entry.status === OrderStatus.DELIVERED ? CheckCircle2 : (STATUS_ICONS[entry.status] ?? Clock);

        return (
          <li key={`${entry.status}-${entry.timestamp}-${idx}`} className="flex gap-3" aria-current={isCurrent ? 'step' : undefined}>
            <div className="flex flex-col items-center">
              <span
                aria-hidden="true"
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                  failed
                    ? isCurrent
                      ? 'bg-danger text-danger-foreground ring-4 ring-danger/20'
                      : 'bg-danger/10 text-danger'
                    : isCurrent
                      ? 'bg-primary text-primary-foreground ring-4 ring-primary/20'
                      : 'bg-primary/10 text-primary',
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              {!isCurrent && <span aria-hidden="true" className="min-h-6 w-0.5 flex-1 bg-border" />}
            </div>

            <div className={cn('min-w-0 pb-5', isCurrent && 'pb-0')}>
              <p
                className={cn(
                  'text-sm leading-8',
                  isCurrent ? 'font-bold' : 'font-medium text-foreground',
                  failed ? 'text-danger' : isCurrent && 'text-primary',
                )}
              >
                {orderStatus(entry.status)}
                {isCurrent && <span className="sr-only"> ({t('orderTimeline.current')})</span>}
              </p>
              <p className="-mt-1 text-xs text-muted-foreground">{dateTime(entry.timestamp)}</p>
              {entry.note && <p className="mt-0.5 break-words text-xs italic text-muted-foreground">{entry.note}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

import { OrderStatus, type OrderStatusEntry } from '@/types';
import { ORDER_STATUS_LABELS } from '@/lib/constants';
import { cn, formatDateTime } from '@/lib/utils';
import { Check, Circle, X } from 'lucide-react';
import { getUpcomingOrderStatuses } from '../lib/order-status';

export interface AdminOrderTimelineProps {
  timeline: OrderStatusEntry[];
  current: OrderStatus;
  className?: string;
}

const isBad = (s: OrderStatus) => s === OrderStatus.CANCELLED || s === OrderStatus.REJECTED;

/**
 * What has happened to the order (with times and notes) and what is still ahead on
 * the normal route. The latest entry is the current step (`aria-current="step"`).
 */
export function AdminOrderTimeline({ timeline, current, className }: AdminOrderTimelineProps) {
  const upcoming = getUpcomingOrderStatuses(current);

  return (
    <ol className={cn('space-y-0', className)} aria-label="Order status timeline">
      {timeline.map((entry, idx) => {
        const isCurrent = idx === timeline.length - 1;
        const bad = isBad(entry.status);
        const hasNext = !isCurrent || upcoming.length > 0;
        return (
          <li key={`${entry.status}-${entry.timestamp}-${idx}`} aria-current={isCurrent ? 'step' : undefined} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full',
                  bad
                    ? 'bg-danger text-danger-foreground'
                    : isCurrent
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-primary/10 text-primary',
                )}
                aria-hidden="true"
              >
                {bad ? <X className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
              </div>
              {hasNext && <div className="min-h-6 w-0.5 flex-1 bg-border" aria-hidden="true" />}
            </div>
            <div className={cn('min-w-0 pb-4', !hasNext && 'pb-0')}>
              <p className="text-sm font-medium text-foreground">
                {ORDER_STATUS_LABELS[entry.status] || entry.status}
                {isCurrent && <span className="ml-2 text-xs font-normal text-muted-foreground">(current)</span>}
              </p>
              <p className="text-xs text-muted-foreground">{formatDateTime(entry.timestamp)}</p>
              {entry.note && <p className="mt-0.5 break-words text-xs italic text-muted-foreground">{entry.note}</p>}
            </div>
          </li>
        );
      })}
      {upcoming.map((status, idx) => (
        <li key={`upcoming-${status}`} className="flex gap-3">
          <div className="flex flex-col items-center">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-dashed border-border-strong text-muted-foreground" aria-hidden="true">
              <Circle className="h-2 w-2" />
            </div>
            {idx < upcoming.length - 1 && <div className="min-h-6 w-0.5 flex-1 border-l border-dashed border-border-strong" aria-hidden="true" />}
          </div>
          <div className={cn('pb-4', idx === upcoming.length - 1 && 'pb-0')}>
            <p className="text-sm text-muted-foreground">
              {ORDER_STATUS_LABELS[status] || status}
              <span className="ml-2 text-xs">(upcoming)</span>
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

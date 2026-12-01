'use client';

import { useEffect, useState } from 'react';
import type { Order, Product } from '@/types';
import { catalogService } from '@/services/catalog';
import { useNotificationStore } from '@/store/notification.store';
import { useToastStore } from '@/store/toast.store';
import { useOrderLabels } from '@/hooks/use-order-labels';
import { interpolate } from '@/lib/i18n/format';
import { REFILL_DAY_OPTIONS, canSetRefillReminder, createRefillReminder, getRefillItems } from '@/lib/orders/refill';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { BellRing } from 'lucide-react';

/**
 * "Remind me to reorder in N days" for delivered orders that hold tablets or capsules.
 * The reminder lives in the notification store and turns into a notification once due
 * (checked when the app loads). One reminder per order; it can be cancelled.
 */
export function RefillReminderCard({ order }: { order: Order }) {
  const { t, date } = useOrderLabels();
  const reminder = useNotificationStore((s) => s.refillReminders.find((r) => r.orderId === order.id));
  const schedule = useNotificationStore((s) => s.scheduleRefillReminder);
  const cancel = useNotificationStore((s) => s.cancelRefillReminder);
  const addToast = useToastStore((s) => s.addToast);
  const [catalogue, setCatalogue] = useState<Map<string, Product | null> | null>(null);

  useEffect(() => {
    let alive = true;
    const ids = [...new Set(order.items.map((i) => i.productId))];
    Promise.all(ids.map(async (id) => [id, await catalogService.getProductById(id).catch(() => null)] as const)).then((entries) => {
      if (alive) setCatalogue(new Map(entries));
    });
    return () => {
      alive = false;
    };
  }, [order.items]);

  if (!catalogue || !canSetRefillReminder(order, catalogue)) return null;

  const items = getRefillItems(order, catalogue);

  return (
    <Card>
      <h3 className="mb-1 flex items-center gap-1.5 text-sm font-semibold">
        <BellRing className="h-4 w-4 text-primary" aria-hidden="true" /> {t('refill.title')}
      </h3>
      {reminder ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground" role="status">
            {interpolate(t('refill.active'), { date: date(reminder.dueAt) })}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              cancel(order.id);
              addToast(t('refill.cancelToast'), 'info');
            }}
          >
            {t('refill.cancel')}
          </Button>
        </div>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted-foreground">{t('refill.desc')}</p>
          <div role="group" aria-label={t('refill.optionsLabel')} className="flex flex-wrap gap-2">
            {REFILL_DAY_OPTIONS.map((days) => (
              <Button
                key={days}
                variant="outline"
                size="sm"
                onClick={() => {
                  schedule(createRefillReminder(order, items, days));
                  addToast(interpolate(t('refill.setToast'), { n: days }));
                }}
              >
                {interpolate(t('refill.option'), { n: days })}
              </Button>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}

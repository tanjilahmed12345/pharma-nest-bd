'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Order, Product } from '@/types';
import { catalogService } from '@/services/catalog';
import { useCartStore } from '@/store/cart.store';
import { useToastStore } from '@/store/toast.store';
import { useTranslation } from '@/lib/i18n/use-translation';
import { interpolate } from '@/lib/i18n/format';
import { applyReorder, planReorder, type ReorderResult } from '@/lib/orders/reorder';

/**
 * Put the still-available items of a past order back into the cart and say what happened.
 * Availability comes from the catalogue; quantities are clamped to stock by the cart store.
 */
export function useReorder() {
  const addItem = useCartStore((s) => s.addItem);
  const addToast = useToastStore((s) => s.addToast);
  const router = useRouter();
  const { t } = useTranslation();
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);

  const reorder = useCallback(
    async (order: Order): Promise<ReorderResult | null> => {
      setPendingOrderId(order.id);
      try {
        const ids = [...new Set(order.items.map((i) => i.productId))];
        const found = await Promise.all(
          ids.map(async (id) => [id, await catalogService.getProductById(id).catch(() => null)] as const),
        );
        const catalogue = new Map<string, Product | null>(found);
        const result = applyReorder(planReorder(order.items, catalogue), addItem);

        const added = interpolate(t(result.added === 1 ? 'reorder.addedOne' : 'reorder.addedMany'), { n: result.added });
        if (result.added === 0) {
          addToast(t('reorder.noneAvailable'), 'error');
        } else if (result.unavailable > 0) {
          addToast(`${added}, ${interpolate(t('reorder.unavailable'), { n: result.unavailable })}`, 'info');
        } else {
          addToast(added, 'success');
        }
        if (result.added > 0) router.push('/cart');
        return result;
      } catch {
        addToast(t('reorder.failed'), 'error');
        return null;
      } finally {
        setPendingOrderId(null);
      }
    },
    [addItem, addToast, router, t],
  );

  return { reorder, pendingOrderId };
}

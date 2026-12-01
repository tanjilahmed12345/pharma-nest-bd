'use client';

import { useState, useEffect } from 'react';
import { checkoutService } from '@/services/checkout';
import { OrderPreview } from '@/types';
import { getErrorMessage } from '@/lib/utils';
import type { PreviewTotalsOptions } from '@/lib/order-preview';

interface PreviewState {
  preview: OrderPreview | null;
  isLoading: boolean;
  error: string | null;
}

/**
 * Hook that computes and returns the current order preview. Totals go through the
 * shared computeTotals; pass the coupon and district the preview should reflect.
 */
export function useCheckoutPreview(options: PreviewTotalsOptions = {}) {
  const { couponCode, district } = options;
  // The effect runs once on mount, so the initial state is the loading state.
  const [state, setState] = useState<PreviewState>({ preview: null, isLoading: true, error: null });

  useEffect(() => {
    let cancelled = false;

    checkoutService
      .getOrderPreview({ couponCode, district })
      .then((data) => {
        if (!cancelled) setState({ preview: data, isLoading: false, error: null });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setState({ preview: null, isLoading: false, error: getErrorMessage(err, 'Failed to load order preview') });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [couponCode, district]);

  return state;
}

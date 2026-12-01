'use client';

import { useState, useEffect } from 'react';
import { checkoutService } from '@/services/checkout';
import { OrderPreview } from '@/types';
import { getErrorMessage } from '@/lib/utils';

interface PreviewState {
  preview: OrderPreview | null;
  isLoading: boolean;
  error: string | null;
}

/**
 * Hook that computes and returns the current order preview.
 */
export function useCheckoutPreview() {
  // The effect runs once on mount, so the initial state is the loading state.
  const [state, setState] = useState<PreviewState>({ preview: null, isLoading: true, error: null });

  useEffect(() => {
    let cancelled = false;

    checkoutService
      .getOrderPreview()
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
  }, []);

  return state;
}

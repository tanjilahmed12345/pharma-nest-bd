'use client';

import { useState, useCallback } from 'react';
import { orderService } from '@/services/orders';
import { AppError } from '@/lib/utils/app-error';
import type { TrackedOrder } from '@/lib/orders/track';

/** `notFound` covers both an unknown order and a wrong phone, on purpose. */
export type TrackingError = 'notFound' | 'failed';

/**
 * Public order tracking by order number + phone. Returns the minimal public view of the
 * order (the same shape GET /api/orders/track returns), never the full order.
 */
export function useOrderTracking() {
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<TrackingError | null>(null);

  const trackOrder = useCallback(async (orderNumber: string, phone: string) => {
    setIsLoading(true);
    setError(null);
    setOrder(null);

    try {
      setOrder(await orderService.trackOrder(orderNumber, phone));
    } catch (err: unknown) {
      setError(err instanceof AppError && err.code === 'NOT_FOUND' ? 'notFound' : 'failed');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setOrder(null);
    setError(null);
  }, []);

  return { order, isLoading, error, trackOrder, reset };
}

'use client';

import { useEffect } from 'react';
import { useDeliveryStore } from '@/store/delivery.store';
import { getDeliveryQuote } from '@/lib/delivery';

/** The shopper's chosen delivery district (persisted in localStorage) and its fee/ETA quote. */
export function useDeliveryDistrict() {
  const district = useDeliveryStore((s) => s.district);
  const isLoaded = useDeliveryStore((s) => s.isLoaded);
  const load = useDeliveryStore((s) => s.load);
  const setDistrict = useDeliveryStore((s) => s.setDistrict);

  useEffect(() => {
    load();
  }, [load]);

  return { district, isLoaded, setDistrict, quote: getDeliveryQuote(district) };
}

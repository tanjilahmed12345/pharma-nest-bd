'use client';

import { useEffect, useState } from 'react';
import { STORE_CONTACT } from '@/lib/constants/storefront';
import { settingsService } from '@/services/settings';
import { useUIStore } from '@/store/ui.store';

export interface StorePhone {
  /** For tel: links: digits with an optional leading + */
  tel: string;
  /** For people to read */
  display: string;
}

const FALLBACK: StorePhone = { tel: STORE_CONTACT.phone, display: STORE_CONTACT.phoneDisplay };

/** The pharmacist phone number: the admin settings value when present, else the storefront constant. */
export function useStorePhone(): StorePhone {
  const [phone, setPhone] = useState<StorePhone>(FALLBACK);
  const isDataReady = useUIStore((s) => s.isDataReady);

  useEffect(() => {
    if (!isDataReady) return;
    let cancelled = false;
    settingsService
      .getSettings()
      .then((settings) => {
        const display = settings?.storePhone?.trim();
        const tel = display?.replace(/[^\d+]/g, '');
        if (!cancelled && display && tel && tel.replace(/\D/g, '').length >= 6) setPhone({ tel, display });
      })
      .catch(() => {
        // Keep the constant: a missing setting must never hide the call button.
      });
    return () => {
      cancelled = true;
    };
  }, [isDataReady]);

  return phone;
}

'use client';

import type { DeliveryZone } from '@/lib/delivery';
import { useTranslation } from '@/lib/i18n/use-translation';
import type { TranslationKey } from '@/lib/i18n/translations';

const ETA_KEYS: Record<DeliveryZone, TranslationKey> = {
  dhaka_city: 'delivery.etaDhakaCity',
  dhaka_outskirts: 'delivery.etaDhakaOutskirts',
  other_divisions: 'delivery.etaOtherDivisions',
};

/** Localised delivery-time label for a zone ("Same or next day", "1-2 days", "2-4 days"). */
export function useEtaLabel() {
  const { t } = useTranslation();
  return (zone: DeliveryZone) => t(ETA_KEYS[zone]);
}

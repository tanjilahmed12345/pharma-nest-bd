'use client';

import { useState } from 'react';
import { ChevronDown, MapPin } from 'lucide-react';
import { Money } from '@/components/ui/price';
import { cn } from '@/lib/utils';
import { findDistrict } from '@/lib/delivery';
import { useDeliveryDistrict } from '@/hooks/use-delivery-district';
import { useTranslation } from '@/lib/i18n/use-translation';
import { DistrictPicker } from './district-picker';
import { useEtaLabel } from './eta-label';

/** "Deliver to: <district>" chip that opens the district picker, with the fee and ETA beside it. */
export function DeliveryChip({ className }: { className?: string }) {
  const { t, locale } = useTranslation();
  const etaLabel = useEtaLabel();
  const { district, isLoaded, setDistrict, quote } = useDeliveryDistrict();
  const [open, setOpen] = useState(false);

  const found = findDistrict(district);
  const districtLabel = found ? (locale === 'bn' ? found.nameBn : found.name) : null;

  return (
    <div className={cn('space-y-1', className)}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={districtLabel ? `${t('delivery.deliverTo')}: ${districtLabel}. ${t('delivery.change')}` : t('delivery.choose')}
        className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border border-border-strong bg-card px-3.5 text-sm text-foreground transition-colors hover:bg-muted"
      >
        <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        {districtLabel ? (
          <span className="truncate">
            <span className="text-muted-foreground">{t('delivery.deliverTo')}: </span>
            <span className="font-semibold">{districtLabel}</span>
          </span>
        ) : (
          <span className="truncate">{isLoaded ? t('delivery.choose') : t('delivery.deliverTo')}</span>
        )}
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>

      {quote ? (
        <p className="text-xs text-muted-foreground" data-testid="delivery-quote">
          {t('delivery.fee')}: <Money amount={quote.fee} className="font-medium text-foreground" />
          {' · '}
          {t('delivery.eta')}: <span className="font-medium text-foreground">{etaLabel(quote.zone)}</span>
        </p>
      ) : (
        isLoaded && <p className="text-xs text-muted-foreground">{t('delivery.chooseHint')}</p>
      )}

      <DistrictPicker isOpen={open} onClose={() => setOpen(false)} value={district} onSelect={setDistrict} />
    </div>
  );
}

'use client';

import { useState } from 'react';
import type { Address } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/lib/i18n/use-translation';
import { interpolate } from '@/lib/i18n/format';
import { MapPin, Phone } from 'lucide-react';

export interface AddressListCardProps {
  address: Address;
  onEdit: () => void;
  onDelete: () => Promise<void> | void;
  onMakeDefault?: () => Promise<void> | void;
}

/** A saved address in the account area: edit, make default, and delete with an inline confirmation. */
export function AddressListCard({ address, onEdit, onDelete, onMakeDefault }: AddressListCardProps) {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void> | void) => {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <article className="rounded-xl border-2 border-border bg-card p-4" aria-label={address.fullName}>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-semibold">{address.fullName}</h3>
        {address.isDefault && <Badge variant="primary">{t('acctAddr.default')}</Badge>}
      </div>
      <p className="flex items-start gap-1.5 break-words text-sm text-muted-foreground">
        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          {[address.houseFlat, address.addressLine, address.area, address.upazila, address.district, address.division]
            .filter(Boolean)
            .join(', ')}
          {address.postcode ? ` - ${address.postcode}` : ''}
        </span>
      </p>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {address.phone}
      </p>
      {address.deliveryNote && (
        <p className="mt-1 break-words text-xs italic text-muted-foreground">
          {interpolate(t('acctAddr.note'), { note: address.deliveryNote })}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
        {confirming ? (
          <div role="alertdialog" aria-label={t('acctAddr.deleteAsk')} className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium">{t('acctAddr.deleteAsk')}</span>
            <Button size="sm" variant="danger" isLoading={busy} onClick={() => run(onDelete)}>
              {t('acctAddr.deleteYes')}
            </Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setConfirming(false)}>
              {t('acctAddr.deleteNo')}
            </Button>
          </div>
        ) : (
          <>
            <Button size="sm" variant="outline" onClick={onEdit}>
              {t('acctAddr.edit')}
            </Button>
            {!address.isDefault && onMakeDefault && (
              <Button size="sm" variant="ghost" isLoading={busy} onClick={() => run(onMakeDefault)}>
                {t('acctAddr.makeDefault')}
              </Button>
            )}
            <Button size="sm" variant="ghost" className="text-danger" onClick={() => setConfirming(true)}>
              {t('acctAddr.delete')}
              <span className="sr-only"> {address.fullName}</span>
            </Button>
          </>
        )}
      </div>
    </article>
  );
}

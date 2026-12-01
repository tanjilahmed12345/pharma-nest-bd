'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/lib/i18n/use-translation';
import { type TranslationKey } from '@/lib/i18n/translations';
import { validateTrackInput, type TrackInputError } from '@/lib/orders/track';
import { Search } from 'lucide-react';

export interface TrackingSearchFormProps {
  onSearch: (orderNumber: string, phone: string) => void;
  isLoading?: boolean;
  /** Message from the lookup itself (already translated). */
  error?: string | null;
}

const ERROR_KEYS: Record<TrackInputError, TranslationKey> = {
  orderNumberRequired: 'trackOrder.errOrderNumber',
  phoneRequired: 'trackOrder.errPhoneRequired',
  phoneInvalid: 'trackOrder.errPhoneInvalid',
};

/** Both fields are required, matching the server API. The phone must be a valid BD mobile number. */
export function TrackingSearchForm({ onSearch, isLoading, error }: TrackingSearchFormProps) {
  const { t } = useTranslation();
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [invalid, setInvalid] = useState<TrackInputError | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validateTrackInput(orderNumber, phone);
    setInvalid(problem);
    if (!problem) onSearch(orderNumber.trim(), phone.trim());
  };

  const orderError = invalid === 'orderNumberRequired' ? t(ERROR_KEYS[invalid]) : undefined;
  const phoneError = invalid === 'phoneRequired' || invalid === 'phoneInvalid' ? t(ERROR_KEYS[invalid]) : undefined;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <Input
        label={t('trackOrder.orderNumber')}
        value={orderNumber}
        onChange={(e) => setOrderNumber(e.target.value)}
        placeholder={t('trackOrder.orderNumberPh')}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        required
        error={orderError}
      />
      <Input
        label={t('trackOrder.phone')}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder="01XXXXXXXXX"
        required
        hint={phoneError ? undefined : t('trackOrder.phoneHint')}
        error={phoneError}
      />
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <Button type="submit" fullWidth isLoading={isLoading}>
        {!isLoading && <Search className="h-4 w-4" aria-hidden="true" />}
        {t('trackOrder.submit')}
      </Button>
    </form>
  );
}

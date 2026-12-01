'use client';

import { PaymentMethod } from '@/types';
import { MERCHANT_INFO } from '@/lib/constants';
import { Card } from '@/components/ui/card';
import { useTranslation } from '@/lib/i18n/use-translation';
import { useStatusLabels } from '@/lib/i18n/labels';
import { Info } from 'lucide-react';

export interface PaymentInstructionsCardProps {
  method: PaymentMethod;
}

export function PaymentInstructionsCard({ method }: PaymentInstructionsCardProps) {
  const { t, tf, n } = useTranslation();
  const labels = useStatusLabels();

  if (method === PaymentMethod.COD) {
    return (
      <Card className="bg-success/10 border-success/30">
        <div className="flex gap-3">
          <Info className="h-5 w-5 text-success shrink-0 mt-0.5" />
          <div className="text-sm text-success">
            <p className="font-semibold mb-1">{labels.method(PaymentMethod.COD)}</p>
            <p>{t('pay.codDesc')}</p>
          </div>
        </div>
      </Card>
    );
  }

  const info = MERCHANT_INFO[method as keyof typeof MERCHANT_INFO];
  if (!info) return null;

  // The merchant number stays in Western digits on purpose: the customer types or dials it
  // into the wallet app, which expects ASCII digits. Same for the *247# style USSD codes.
  return (
    <Card>
      <p className="text-sm font-semibold mb-2">{tf('pay.instructionsTitle', { name: info.merchantName })}</p>
      <p className="text-sm text-muted-foreground mb-3">
        {t('pay.merchantNumber')} <span className="font-mono font-bold text-foreground">{info.merchantNumber}</span>
      </p>
      <ol className="space-y-1.5">
        {info.instructionKeys.map((key, idx) => (
          <li key={key} className="text-xs text-muted-foreground flex gap-2">
            <span className="font-bold text-primary shrink-0">{n(idx + 1)}.</span>
            {tf(key, { number: info.merchantNumber })}
          </li>
        ))}
      </ol>
    </Card>
  );
}

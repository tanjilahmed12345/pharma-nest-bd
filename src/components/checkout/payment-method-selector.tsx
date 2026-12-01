'use client';

import { PaymentMethod } from '@/types';
import { cn } from '@/lib/utils';
import { Wallet, Banknote } from 'lucide-react';
import { useStatusLabels } from '@/lib/i18n/labels';

export interface PaymentMethodSelectorProps {
  selected: PaymentMethod | null;
  onSelect: (method: PaymentMethod) => void;
}

const methods = [
  { id: PaymentMethod.BKASH, icon: Wallet },
  { id: PaymentMethod.NAGAD, icon: Wallet },
  { id: PaymentMethod.ROCKET, icon: Wallet },
  { id: PaymentMethod.COD, icon: Banknote },
];

export function PaymentMethodSelector({ selected, onSelect }: PaymentMethodSelectorProps) {
  const labels = useStatusLabels();
  return (
    <div className="grid grid-cols-2 gap-3">
      {methods.map((m) => {
        const isSelected = selected === m.id;
        const Icon = m.icon;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onSelect(m.id)}
            aria-pressed={isSelected}
            className={cn(
              'flex min-h-20 flex-col items-center justify-center gap-2 p-4 rounded-xl border-2 transition-colors text-center cursor-pointer',
              isSelected
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-border-strong bg-card text-foreground hover:border-primary/60'
            )}
          >
            <Icon className="h-6 w-6" aria-hidden="true" />
            <span className="text-sm font-semibold">{labels.method(m.id)}</span>
          </button>
        );
      })}
    </div>
  );
}

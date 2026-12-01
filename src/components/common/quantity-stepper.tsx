'use client';

import { cn } from '@/lib/utils';
import { Minus, Plus } from 'lucide-react';
import { useTranslation } from '@/lib/i18n/use-translation';

export interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  size?: 'sm' | 'md';
  className?: string;
}

export function QuantityStepper({ value, onChange, min = 1, max = 99, size = 'md', className }: QuantityStepperProps) {
  const { t, n } = useTranslation();
  const btnSize = size === 'sm' ? 'h-9 w-9 pointer-coarse:h-11 pointer-coarse:w-11' : 'h-11 w-11';
  const iconSize = size === 'sm' ? 'h-3 w-3' : 'h-4 w-4';
  const textSize = size === 'sm' ? 'text-sm w-8' : 'text-sm w-10';

  return (
    <div className={cn('inline-flex items-center border border-border-strong rounded-lg bg-card', className)}>
      <button
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        className={cn(btnSize, 'flex items-center justify-center hover:bg-muted transition-colors disabled:opacity-30 rounded-l-lg')}
        aria-label={t('qty.decrease')}
      >
        <Minus className={iconSize} />
      </button>
      <span className={cn(textSize, 'text-center font-medium select-none tabular-nums')}>{n(value)}</span>
      <button
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className={cn(btnSize, 'flex items-center justify-center hover:bg-muted transition-colors disabled:opacity-30 rounded-r-lg')}
        aria-label={t('qty.increase')}
      >
        <Plus className={iconSize} />
      </button>
    </div>
  );
}

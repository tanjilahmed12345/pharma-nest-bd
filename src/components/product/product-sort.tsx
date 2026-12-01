'use client';

import { cn } from '@/lib/utils';
import { useTranslation } from '@/lib/i18n/use-translation';

export interface ProductSortProps {
  value: string;
  onChange: (sort: string) => void;
  className?: string;
}

const sortOptions = [
  { key: 'sort.latest', value: 'latest' },
  { key: 'sort.priceAsc', value: 'price-asc' },
  { key: 'sort.priceDesc', value: 'price-desc' },
  { key: 'sort.nameAsc', value: 'name-asc' },
] as const;

export function ProductSort({ value, onChange, className }: ProductSortProps) {
  const { t } = useTranslation();
  return (
    <select
      aria-label={t('sort.label')}
      value={value || 'latest'}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        'h-9 px-3 rounded-lg border border-border text-sm bg-input-bg focus:outline-none focus:ring-2 focus:ring-primary/20',
        className
      )}
    >
      {sortOptions.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {t(opt.key)}
        </option>
      ))}
    </select>
  );
}

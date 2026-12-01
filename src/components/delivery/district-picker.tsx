'use client';

import { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { Money } from '@/components/ui/price';
import { cn } from '@/lib/utils';
import { getDeliveryQuote, listDistricts } from '@/lib/delivery';
import { useTranslation } from '@/lib/i18n/use-translation';

export interface DistrictPickerProps {
  isOpen: boolean;
  onClose: () => void;
  /** Currently selected district name. */
  value: string | null;
  onSelect: (districtName: string) => void;
}

/** Searchable list of all 64 districts, each with its delivery fee. */
export function DistrictPicker({ isOpen, onClose, value, onSelect }: DistrictPickerProps) {
  const { t, locale } = useTranslation();
  const [query, setQuery] = useState('');

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = [...listDistricts()].sort((a, b) => a.name.localeCompare(b.name));
    if (!q) return all;
    return all.filter((d) => d.name.toLowerCase().includes(q) || d.nameBn.includes(query.trim()));
  }, [query]);

  const handleClose = () => {
    setQuery('');
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={t('delivery.pickerTitle')} size="md">
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          type="search"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('delivery.search')}
          aria-label={t('delivery.search')}
          className="h-11 w-full rounded-lg border border-border bg-input-bg pl-9 pr-3 text-base outline-none focus:border-primary"
        />
      </div>

      {matches.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{t('delivery.noMatch')}</p>
      ) : (
        <ul className="max-h-[50vh] overflow-y-auto -mx-1" role="list">
          {matches.map((d) => {
            const quote = getDeliveryQuote(d.name);
            const selected = value === d.name;
            return (
              <li key={d.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    onSelect(d.name);
                    handleClose();
                  }}
                  className={cn(
                    'flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-muted',
                    selected && 'bg-primary/10 font-semibold text-primary',
                  )}
                >
                  <span className="flex items-center gap-2">
                    {selected ? <Check className="h-4 w-4" aria-hidden="true" /> : <span className="h-4 w-4" aria-hidden="true" />}
                    {locale === 'bn' ? d.nameBn : d.name}
                  </span>
                  {quote && (
                    <span className="text-xs text-muted-foreground">
                      <Money amount={quote.fee} />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}

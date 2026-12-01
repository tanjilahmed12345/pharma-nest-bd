'use client';

import { Money } from '@/components/ui/price';
import { cn } from '@/lib/utils';
import { parsePackSize, perUnitPrice, type PackInfo, type PackOption, type PackOptionId } from '@/lib/pack-size';
import { useTranslation } from '@/lib/i18n/use-translation';
import type { TranslationKey } from '@/lib/i18n/translations';

const PER_UNIT_KEYS: Record<PackInfo['unit'], TranslationKey | null> = {
  tablet: 'pack.perTablet',
  capsule: 'pack.perCapsule',
  sachet: 'pack.perSachet',
  piece: 'pack.perPiece',
  ml: null,
  unit: null,
};

export interface PackSelectorProps {
  packSize: string;
  /** Effective price of ONE sellable pack (strip). */
  packPrice: number;
  options: PackOption[];
  value: PackOptionId;
  onChange: (id: PackOptionId) => void;
  /** Units in stock, in sellable packs. Options needing more than this are disabled. */
  stockQty: number;
}

/** Strip / box choice with the per-tablet price. Cart quantity stays in strips. */
export function PackSelector({ packSize, packPrice, options, value, onChange, stockQty }: PackSelectorProps) {
  const { t } = useTranslation();
  const info = parsePackSize(packSize);
  const perUnit = perUnitPrice(packPrice, info);
  const perUnitKey = info ? PER_UNIT_KEYS[info.unit] : null;
  const unitsKey: TranslationKey = info?.unit === 'capsule' ? 'pack.capsules' : 'pack.tablets';

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-foreground mb-1.5">{t('pack.label')}</legend>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t('pack.label')}>
        {options.map((opt) => {
          const selected = opt.id === value;
          const disabled = stockQty < opt.multiplier;
          const price = packPrice * opt.multiplier;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onChange(opt.id)}
              data-pack-option={opt.id}
              className={cn(
                'min-h-11 rounded-lg border px-3 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                selected
                  ? 'border-primary bg-primary/10 ring-1 ring-primary'
                  : 'border-border-strong bg-card hover:bg-muted',
              )}
            >
              <span className="block text-sm font-semibold text-foreground">
                {opt.id === 'strip'
                  ? t('pack.oneStrip')
                  : `${t('pack.oneBox')} (${opt.multiplier} ${t('pack.strips')})`}
              </span>
              <span className="block text-xs text-muted-foreground">
                {opt.units} {t(unitsKey)}
              </span>
              <Money amount={price} className="block text-sm font-bold text-primary" />
              {disabled && <span className="block text-xs text-danger">{t('pack.boxNeedsStock')}</span>}
            </button>
          );
        })}
      </div>
      {perUnit !== null && perUnitKey && (
        <p className="text-xs text-muted-foreground" data-testid="per-unit-price">
          <Money amount={perUnit} className="font-semibold text-foreground" /> {t(perUnitKey)}
        </p>
      )}
    </fieldset>
  );
}

/** Per-unit price line for products with a countable pack but no strip/box choice. */
export function PerUnitPrice({ packSize, packPrice }: { packSize: string; packPrice: number }) {
  const { t } = useTranslation();
  const info = parsePackSize(packSize);
  const perUnit = perUnitPrice(packPrice, info);
  const key = info ? PER_UNIT_KEYS[info.unit] : null;
  if (perUnit === null || !key) return null;
  return (
    <p className="text-xs text-muted-foreground" data-testid="per-unit-price">
      <Money amount={perUnit} className="font-semibold text-foreground" /> {t(key)}
    </p>
  );
}

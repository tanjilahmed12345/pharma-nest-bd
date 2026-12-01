'use client';

import { Category, ProductFilters as Filters, DosageForm } from '@/types';
import { Select } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
import { useTranslation } from '@/lib/i18n/use-translation';
import { useCategoryText, useStatusLabels } from '@/lib/i18n/labels';

export interface ProductFiltersProps {
  filters: Partial<Filters>;
  onChange: (filters: Partial<Filters>) => void;
  onClear: () => void;
  categories: Category[];
  className?: string;
}

export function ProductFilters({ filters, onChange, onClear, categories, className }: ProductFiltersProps) {
  const { t } = useTranslation();
  const cat = useCategoryText();
  const labels = useStatusLabels();
  const categoryOptions = categories.map((c) => ({ label: cat.name(c), value: c.id }));
  const dosageForms = Object.values(DosageForm).map((v) => ({ label: labels.dosageForm(v), value: v }));
  const hasFilters = Object.values(filters).some((v) => v !== undefined && v !== '');

  return (
    <div className={className}>
      <div className="space-y-4">
        <Select
          label={t('filter.category')}
          options={categoryOptions}
          placeholder={t('filter.allCategories')}
          value={filters.category || ''}
          onChange={(e) => onChange({ category: e.target.value || undefined })}
        />

        <Select
          label={t('filter.dosageForm')}
          options={dosageForms}
          placeholder={t('filter.allForms')}
          value={filters.dosageForm || ''}
          onChange={(e) => onChange({ dosageForm: (e.target.value as DosageForm) || undefined })}
        />

        <div className="space-y-2">
          <p className="text-sm font-medium">{t('filter.availability')}</p>
          <Checkbox
            label={t('filter.inStockOnly')}
            checked={filters.inStock || false}
            onChange={(e) =>
              onChange({ inStock: (e.target as HTMLInputElement).checked || undefined })
            }
          />
          <Checkbox
            label={t('filter.rxRequired')}
            checked={filters.isPrescriptionRequired || false}
            onChange={(e) =>
              onChange({
                isPrescriptionRequired: (e.target as HTMLInputElement).checked || undefined,
              })
            }
          />
        </div>

        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={onClear} className="w-full">
            <X className="h-3.5 w-3.5 mr-1" />
            {t('filter.clear')}
          </Button>
        )}
      </div>
    </div>
  );
}

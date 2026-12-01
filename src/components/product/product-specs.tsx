'use client';

import { useState } from 'react';
import { Product } from '@/types';
import { Tabs, Tab } from '@/components/ui/tabs';
import { useTranslation } from '@/lib/i18n/use-translation';

export interface ProductSpecsProps {
  product: Product;
}

export function ProductSpecs({ product }: ProductSpecsProps) {
  const { t } = useTranslation();
  const tabList: Tab[] = [
    { id: 'description', label: t('product.description') },
    { id: 'dosage', label: t('product.dosage') },
    { id: 'side-effects', label: t('product.sideEffects') },
    { id: 'warnings', label: t('product.warnings') },
    { id: 'storage', label: t('product.storage') },
  ];
  const [active, setActive] = useState('description');

  const content: Record<string, string | undefined> = {
    description: product.description,
    dosage: product.dosageInstructions,
    'side-effects': product.sideEffects,
    warnings: product.warnings,
    storage: product.storageInfo,
  };

  return (
    <div>
      <Tabs tabs={tabList} activeTab={active} onChange={setActive} />
      <div className="py-4 text-sm text-foreground leading-relaxed min-h-[80px]">
        {content[active] || (
          <span className="text-muted-foreground">{t('product.noInfo')}</span>
        )}
      </div>
    </div>
  );
}

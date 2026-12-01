'use client';

import Link from 'next/link';
import { Money } from '@/components/ui/price';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { SectionHeader } from '@/components/ui/section-header';
import { StockBadge } from './stock-badge';
import type { GenericAlternative } from '@/lib/alternatives';
import { useTranslation } from '@/lib/i18n/use-translation';

export interface GenericAlternativesProps {
  genericName: string;
  alternatives: GenericAlternative[];
}

/** Other brands of the same generic, cheapest first, with the saving versus the current product. */
export function GenericAlternatives({ genericName, alternatives }: GenericAlternativesProps) {
  const { t } = useTranslation();
  if (alternatives.length === 0) return null;

  return (
    <section>
      <SectionHeader title={t('alt.title')} subtitle={`${genericName}. ${t('alt.subtitle')}`} />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" role="list">
        {alternatives.map(({ product, price, savings }) => (
          <li key={product.id}>
            <Card padding="sm" className="h-full">
              <Link href={`/product/${product.slug}`} className="block">
                <h3 className="text-sm font-semibold text-foreground hover:text-primary line-clamp-1">{product.name}</h3>
                <p className="text-xs text-muted-foreground line-clamp-1">
                  {product.manufacturer} &middot; {product.strength} &middot; {product.packSize}
                </p>
              </Link>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <Money amount={price} className="text-base font-bold text-primary" />
                {savings > 0 && (
                  <Badge variant="success">
                    {t('alt.save')} <Money amount={savings} className="ml-1" /> {t('alt.vsThis')}
                  </Badge>
                )}
              </div>
              <StockBadge stockQty={product.stockQty} className="mt-1 block" />
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}

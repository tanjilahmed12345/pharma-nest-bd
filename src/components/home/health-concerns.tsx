'use client';

import Link from 'next/link';
import { Baby, Citrus, Droplets, Flame, HeartPulse, Hand, Thermometer, Wind, type LucideIcon } from 'lucide-react';
import { SectionHeader } from '@/components/ui/section-header';
import { HEALTH_CONCERNS, type HealthConcern } from '@/lib/constants/storefront';
import { useTranslation } from '@/lib/i18n/use-translation';
import { Category } from '@/types';

const CONCERN_ICONS: Record<string, LucideIcon> = {
  fever: Thermometer,
  diabetes: Droplets,
  heart: HeartPulse,
  gastric: Flame,
  cold: Wind,
  vitamins: Citrus,
  baby: Baby,
  skin: Hand,
};

/**
 * Where a concern chip goes: the category page when that category exists, else a
 * search. Both are checked against the seed by a test so no chip lands on nothing.
 */
export function getConcernHref(concern: HealthConcern, categories: Category[]): string {
  const category = concern.categorySlug ? categories.find((c) => c.slug === concern.categorySlug) : undefined;
  return category
    ? `/shop?category=${encodeURIComponent(category.id)}`
    : `/search?q=${encodeURIComponent(concern.query)}`;
}

export function HealthConcerns({ categories }: { categories: Category[] }) {
  const { t } = useTranslation();

  return (
    <section className="py-6 md:py-8" aria-label={t('home.concern.title')}>
      <div className="container-custom">
        <SectionHeader title={t('home.concern.title')} subtitle={t('home.concern.subtitle')} />
        <ul className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
          {HEALTH_CONCERNS.map((concern) => {
            const Icon = CONCERN_ICONS[concern.id] ?? Thermometer;
            return (
              <li key={concern.id}>
                <Link
                  href={getConcernHref(concern, categories)}
                  className="flex h-12 items-center gap-2.5 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 hover:text-primary sm:px-5"
                >
                  <Icon className="h-4.5 w-4.5 shrink-0 text-primary" aria-hidden="true" />
                  <span className="truncate">{t(concern.labelKey)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

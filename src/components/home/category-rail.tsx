'use client';

import Link from 'next/link';
import {
  Baby,
  Cross,
  FileText,
  Flower2,
  Gauge,
  HeartHandshake,
  Pill,
  Sparkles,
  Stethoscope,
  Droplets,
  type LucideIcon,
} from 'lucide-react';
import { Category } from '@/types';
import { SectionHeader } from '@/components/ui/section-header';
import { useTranslation } from '@/lib/i18n/use-translation';
import { useCategoryText } from '@/lib/i18n/labels';

export interface CategoryRailProps {
  categories: Category[];
}

/** Icon per seeded category slug; anything else (new admin categories) gets a pill. */
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  'otc-medicines': Pill,
  'prescription-medicines': FileText,
  'vitamins-supplements': Sparkles,
  'baby-care': Baby,
  'personal-care': Droplets,
  'diabetes-care': Gauge,
  'healthcare-devices': Stethoscope,
  'sexual-wellness': HeartHandshake,
  'ayurvedic-herbal': Flower2,
  'first-aid': Cross,
};

export function CategoryRail({ categories }: CategoryRailProps) {
  const { t } = useTranslation();
  const catText = useCategoryText();

  return (
    <section className="pt-6 pb-2 md:pt-8" aria-label={t('section.shopByCategory')}>
      <div className="container-custom">
        <SectionHeader
          title={t('section.shopByCategory')}
          subtitle={t('section.browseCategories')}
          viewAllHref="/shop"
          viewAllLabel={t('section.viewAll')}
        />
        <ul className="relative -mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-2 scrollbar-hide sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-10 lg:gap-3 lg:overflow-visible lg:px-0 lg:pb-0">
          {categories.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.slug] ?? Pill;
            return (
              <li key={cat.id} className="w-24 shrink-0 snap-start lg:w-auto">
                <Link
                  href={`/shop?category=${encodeURIComponent(cat.id)}`}
                  className="group flex h-full flex-col items-center gap-2 rounded-xl px-1 py-2 text-center transition-colors hover:bg-primary/5"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="line-clamp-2 text-xs font-medium leading-snug text-foreground">{catText.name(cat)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

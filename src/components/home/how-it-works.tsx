'use client';

import { PackageCheck, Search, UserRoundCheck, type LucideIcon } from 'lucide-react';
import { SectionHeader } from '@/components/ui/section-header';
import { useTranslation } from '@/lib/i18n/use-translation';
import { localizeDigits } from '@/lib/i18n/format';
import type { TranslationKey } from '@/lib/i18n/translations';

const STEPS: { icon: LucideIcon; title: TranslationKey; desc: TranslationKey }[] = [
  { icon: Search, title: 'home.how.step1.title', desc: 'home.how.step1.desc' },
  { icon: UserRoundCheck, title: 'home.how.step2.title', desc: 'home.how.step2.desc' },
  { icon: PackageCheck, title: 'home.how.step3.title', desc: 'home.how.step3.desc' },
];

export function HowItWorks() {
  const { t, locale } = useTranslation();

  return (
    <section className="py-6 md:py-8" aria-label={t('home.how.title')}>
      <div className="container-custom">
        <SectionHeader title={t('home.how.title')} subtitle={t('home.how.subtitle')} />
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-4 rounded-xl border border-border bg-card p-4 md:flex-col md:p-5">
              <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <step.icon className="h-6 w-6" aria-hidden="true" />
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  <span className="sr-only">{t('home.how.title')} </span>
                  {localizeDigits(i + 1, locale)}
                </span>
              </span>
              <div>
                <h3 className="text-base font-semibold text-foreground">{t(step.title)}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{t(step.desc)}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

'use client';

import { useState } from 'react';
import { Breadcrumb } from '@/components/ui/breadcrumb';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/lib/i18n/use-translation';
import type { TranslationKey } from '@/lib/i18n/translations';

export const FAQ_COUNT = 10;
const faqs = Array.from({ length: FAQ_COUNT }, (_, i) => ({
  q: `faqPage.q${i + 1}` as TranslationKey,
  a: `faqPage.a${i + 1}` as TranslationKey,
}));

export function FaqPageContent() {
  const { t } = useTranslation();
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div className="container-custom py-6">
      <Breadcrumb items={[{ label: t('nav.home'), href: '/' }, { label: t('nav.faq') }]} className="mb-6" />

      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">{t('faqPage.title')}</h1>
        <p className="text-muted-foreground mb-6">{t('faqPage.desc')}</p>

        <div className="space-y-2">
          {faqs.map((faq, idx) => (
            <div key={faq.q} className={cn('rounded-xl border overflow-hidden', open === idx ? 'bg-primary/5 border-primary/20' : 'bg-card border-border')}>
              <button
                type="button"
                onClick={() => setOpen(open === idx ? null : idx)}
                aria-expanded={open === idx}
                aria-controls={`faq-panel-${idx}`}
                className="w-full flex items-center justify-between gap-3 px-5 py-4 text-sm font-medium text-foreground text-left hover:bg-primary/5 transition-colors"
              >
                {t(faq.q)}
                <ChevronDown aria-hidden="true" className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', open === idx && 'rotate-180 text-primary')} />
              </button>
              {open === idx && (
                <div id={`faq-panel-${idx}`} className="px-5 pb-4 text-sm text-muted-foreground leading-relaxed">{t(faq.a)}</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

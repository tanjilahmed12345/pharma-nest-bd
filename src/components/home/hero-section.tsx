'use client';

import Link from 'next/link';
import { Check, Clock, MessageCircle, Phone, ShieldCheck, Truck, Upload } from 'lucide-react';
import { SearchCombobox } from '@/components/layout/search-combobox';
import { MedicineImage } from '@/components/product/medicine-image';
import { DELIVERY_PROMISE, POPULAR_SEARCHES, STORE_CONTACT } from '@/lib/constants/storefront';
import { useTranslation } from '@/lib/i18n/use-translation';
import { cn } from '@/lib/utils';
import type { Product } from '@/types';
import { useStorePhone } from './use-store-phone';

export interface HeroSectionProps {
  /** Used for the decorative pack illustrations on large screens. Optional. */
  showcase?: Product[];
}

const CTA_BASE =
  'inline-flex h-12 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors';

/** Up to three products with different pack shapes, so the cluster looks varied. */
function pickShowcase(products: Product[]): Product[] {
  const seen = new Set<string>();
  const picked: Product[] = [];
  for (const p of products) {
    if (seen.has(p.dosageForm)) continue;
    seen.add(p.dosageForm);
    picked.push(p);
    if (picked.length === 3) break;
  }
  return picked;
}

export function HeroSection({ showcase = [] }: HeroSectionProps) {
  const { t, locale } = useTranslation();
  const phone = useStorePhone();
  const whatsappUrl = `https://wa.me/${STORE_CONTACT.whatsapp}?text=${encodeURIComponent(t('home.whatsappMessage'))}`;

  const promises = [
    { icon: Truck, text: DELIVERY_PROMISE.nationwide[locale] },
    { icon: Clock, text: DELIVERY_PROMISE.dhaka[locale] },
  ].filter((p) => p.text);

  const perks = [t('home.heroPerk1'), t('home.heroPerk2')];
  const cluster = pickShowcase(showcase);

  return (
    <section className="bg-gradient-to-br from-primary-dark via-primary-dark to-accent text-white dark:from-footer-bg dark:via-card dark:to-muted">
      <div className="container-custom py-8 md:py-12 lg:py-16">
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-12">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white ring-1 ring-white/20">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {t('home.heroBadge')}
            </p>
            <h1 className="text-balance text-3xl font-bold leading-tight md:text-5xl">{t('hero.title')}</h1>
            <p className="mt-3 max-w-xl text-base text-white/80 md:text-lg">{t('hero.subtitle')}</p>

            <SearchCombobox variant="hero" label={t('search.heroLabel')} className="mt-6 max-w-2xl" />

            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm">
              <span className="text-white/80">{t('search.popularLabel')}</span>
              {POPULAR_SEARCHES.slice(0, 5).map((term) => (
                <Link
                  key={term}
                  href={`/search?q=${encodeURIComponent(term)}`}
                  className="rounded-full bg-white/10 px-3 py-1 text-white ring-1 ring-white/20 transition-colors hover:bg-white/20"
                >
                  {term}
                </Link>
              ))}
            </div>

            <div className="mt-6 grid gap-2.5 sm:grid-cols-3">
              <Link
                href="/upload-prescription"
                className={cn(CTA_BASE, 'bg-white text-primary-dark hover:bg-white/90 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary-light')}
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                {t('nav.uploadRx')}
              </Link>
              <a
                href={`tel:${phone.tel}`}
                className={cn(CTA_BASE, 'bg-white/10 text-white ring-1 ring-white/40 hover:bg-white/20')}
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                <span>
                  {t('home.cta.call')}
                  <span className="sr-only"> {phone.display}</span>
                </span>
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(CTA_BASE, 'bg-white/10 text-white ring-1 ring-white/40 hover:bg-white/20')}
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                {t('home.cta.whatsapp')}
              </a>
            </div>

            {/* Small screens: the promise sits under the CTAs. Large screens use the card. */}
            <ul className="mt-5 flex flex-col gap-1.5 text-sm text-white/90 sm:flex-row sm:flex-wrap sm:gap-x-5 lg:hidden">
              {promises.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0 text-white/80" aria-hidden="true" />
                  {text}
                </li>
              ))}
            </ul>
          </div>

          <div className="hidden lg:block">
            {cluster.length > 0 && (
              <div className="mb-5 flex items-end justify-center" aria-hidden="true">
                {cluster.map((product, i) => (
                  <MedicineImage
                    key={product.id}
                    name={product.name}
                    dosageForm={product.dosageForm}
                    strength={product.strength}
                    manufacturer={product.manufacturer}
                    genericName={product.genericName}
                    isPrescriptionRequired={product.isPrescriptionRequired}
                    size="lg"
                    decorative
                    className={cn(
                      'w-40 shadow-xl',
                      i === 0 && '-mr-4 -rotate-6',
                      i === 1 && 'z-10 w-48',
                      i === 2 && '-ml-4 rotate-6',
                    )}
                  />
                ))}
              </div>
            )}
            <div className="rounded-2xl bg-white/10 p-5 ring-1 ring-white/20 backdrop-blur-sm">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-white/80">{t('home.promiseTitle')}</h2>
              <ul className="mt-3 space-y-2.5 text-sm">
                {promises.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-2.5 font-medium">
                    <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                    {text}
                  </li>
                ))}
                {perks.map((text) => (
                  <li key={text} className="flex items-center gap-2.5 text-white/90">
                    <Check className="h-4.5 w-4.5 shrink-0 text-white/80" aria-hidden="true" />
                    {text}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Copy, Tag, Truck } from 'lucide-react';
import { SectionHeader } from '@/components/ui/section-header';
import { FREE_DELIVERY_THRESHOLD } from '@/lib/constants';
import { interpolate, localizeDigits } from '@/lib/i18n/format';
import { useTranslation } from '@/lib/i18n/use-translation';
import { COUPON_RULES } from '@/services/checkout';
import { useToastStore } from '@/store/toast.store';

/** Coupons from the shared rules table, biggest saving first. */
export function getOfferCoupons(rules: Record<string, { discount: number; minOrder: number }> = COUPON_RULES) {
  return Object.entries(rules)
    .map(([code, rule]) => ({ code, ...rule }))
    .sort((a, b) => b.discount - a.discount || a.minOrder - b.minOrder);
}

export function OffersStrip() {
  const { t, locale } = useTranslation();
  const addToast = useToastStore((s) => s.addToast);
  const [copied, setCopied] = useState<string | null>(null);
  const money = (amount: number) => localizeDigits(`৳${amount}`, locale);

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      addToast(t('home.offers.copied'));
      setTimeout(() => setCopied((current) => (current === code ? null : current)), 2000);
    } catch {
      addToast(t('home.offers.copyFailed'), 'error');
    }
  };

  return (
    <section className="py-6 md:py-8" aria-label={t('home.offers.title')}>
      <div className="container-custom">
        <SectionHeader
          title={t('home.offers.title')}
          subtitle={t('home.offers.subtitle')}
          viewAllHref="/offers"
          viewAllLabel={t('home.offers.saleTitle')}
        />
        <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 scrollbar-hide sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-4">
          {getOfferCoupons().map((coupon) => (
            <li key={coupon.code} className="w-64 shrink-0 snap-start md:w-auto">
              <div className="flex h-full flex-col rounded-xl border border-dashed border-primary/40 bg-primary/5 p-4">
                <p className="flex items-center gap-2 text-lg font-bold text-primary">
                  <Tag className="h-5 w-5" aria-hidden="true" />
                  {interpolate(t('home.offers.off'), { amount: money(coupon.discount) })}
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {interpolate(t('home.offers.minOrder'), { amount: money(coupon.minOrder) })}
                </p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <code className="rounded-md bg-card px-2.5 py-1.5 font-mono text-sm font-semibold tracking-wide text-foreground ring-1 ring-border">
                    {coupon.code}
                  </code>
                  <button
                    type="button"
                    onClick={() => copy(coupon.code)}
                    aria-label={interpolate(t('home.offers.copyAria'), { code: coupon.code })}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-primary hover:bg-primary/10"
                  >
                    {copied === coupon.code ? (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    )}
                    {t('home.offers.copy')}
                  </button>
                </div>
              </div>
            </li>
          ))}
          <li className="w-64 shrink-0 snap-start md:w-auto">
            <Link
              href="/shop"
              className="flex h-full flex-col rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
            >
              <p className="flex items-center gap-2 text-lg font-bold text-foreground">
                <Truck className="h-5 w-5 text-primary" aria-hidden="true" />
                {t('home.offers.freeDelivery')}
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {interpolate(t('home.offers.minOrder'), { amount: money(FREE_DELIVERY_THRESHOLD) })}
              </p>
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}

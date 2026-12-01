'use client';

import { BadgeCheck, Lock, RotateCcw, ShieldCheck, Stethoscope, type LucideIcon } from 'lucide-react';
import { STORE_LICENSE } from '@/lib/constants/storefront';
import { interpolate } from '@/lib/i18n/format';
import { useTranslation } from '@/lib/i18n/use-translation';
import { type TranslationKey } from '@/lib/i18n/translations';

const badges: { icon: LucideIcon; titleKey: TranslationKey; descKey: TranslationKey }[] = [
  { icon: Stethoscope, titleKey: 'trust.pharmacist', descKey: 'trust.pharmacistDesc' },
  { icon: ShieldCheck, titleKey: 'trust.genuine', descKey: 'trust.genuineDesc' },
  { icon: RotateCcw, titleKey: 'trust.returns', descKey: 'trust.returnsDesc' },
  { icon: Lock, titleKey: 'trust.secure', descKey: 'trust.secureDesc' },
];

export function TrustBadges() {
  const { t } = useTranslation();

  return (
    <section className="py-5 bg-muted/50 border-y border-border" aria-label={t('topbar.genuine')}>
      <div className="container-custom">
        <ul className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4">
          {badges.map((badge) => (
            <li key={badge.titleKey} className="flex flex-col items-center text-center p-3 md:p-4">
              <div className="h-12 w-12 bg-primary/10 rounded-full flex items-center justify-center mb-3">
                <badge.icon className="h-6 w-6 text-primary" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-semibold text-foreground">{t(badge.titleKey)}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">{t(badge.descKey)}</p>
            </li>
          ))}
        </ul>
        {STORE_LICENSE.dgdaLicenseNo && (
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <BadgeCheck className="h-4 w-4 text-primary" aria-hidden="true" />
            {interpolate(t('trust.dgda'), { number: STORE_LICENSE.dgdaLicenseNo })}
          </p>
        )}
      </div>
    </section>
  );
}

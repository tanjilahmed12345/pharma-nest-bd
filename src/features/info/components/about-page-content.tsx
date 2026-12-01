'use client';

import { Breadcrumb } from '@/components/ui/breadcrumb';
import { Card } from '@/components/ui/card';
import { useTranslation } from '@/lib/i18n/use-translation';
import type { TranslationKey } from '@/lib/i18n/translations';
import { ShieldCheck, Stethoscope, Truck, Award, FileCheck, BadgeCheck } from 'lucide-react';

const values: { icon: typeof ShieldCheck; title: TranslationKey; desc: TranslationKey }[] = [
  { icon: ShieldCheck, title: 'about.value1Title', desc: 'about.value1Desc' },
  { icon: Stethoscope, title: 'about.value2Title', desc: 'about.value2Desc' },
  { icon: Truck, title: 'about.value3Title', desc: 'about.value3Desc' },
  { icon: Award, title: 'about.value4Title', desc: 'about.value4Desc' },
];

// Registration and licence numbers are codes, so they stay in Latin script and Western digits.
const DGDA_LICENCE_NO = 'DGDA/DL/2024/03782';
const BPC_REG_NO = 'P-2024-05491';
const PHONE = '09638-123456';
const EMAIL = 'care@pharmanestbd.com';

export function AboutPageContent() {
  const { t, tf, n } = useTranslation();

  return (
    <div className="container-custom py-6">
      <Breadcrumb items={[{ label: t('nav.home'), href: '/' }, { label: t('nav.aboutUs') }]} className="mb-6" />

      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold mb-4">{t('about.title')}</h1>
        <p className="text-muted-foreground leading-relaxed mb-6">{t('about.intro')}</p>

        <h2 className="text-xl font-bold mb-4">{t('about.valuesTitle')}</h2>
        <div className="grid sm:grid-cols-2 gap-4 mb-8">
          {values.map((v) => (
            <Card key={v.title} padding="md">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 bg-primary/10 rounded-lg flex items-center justify-center shrink-0">
                  <v.icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm">{t(v.title)}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{t(v.desc)}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <h2 className="text-xl font-bold mb-4">{t('about.licensesTitle')}</h2>
        <div className="grid sm:grid-cols-2 gap-4 mb-8">
          <Card padding="md">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 bg-primary/10 rounded-lg flex items-center justify-center shrink-0">
                <FileCheck className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">{t('about.dgdaTitle')}</h3>
                <p className="text-xs text-muted-foreground mt-1">{t('about.dgdaDesc')}</p>
                <p className="text-xs font-mono text-muted-foreground mt-1">{tf('about.licenseNo', { number: DGDA_LICENCE_NO })}</p>
              </div>
            </div>
          </Card>
          <Card padding="md">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 bg-primary/10 rounded-lg flex items-center justify-center shrink-0">
                <BadgeCheck className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">{t('about.pharmacistsTitle')}</h3>
                <p className="text-xs text-muted-foreground mt-1">{t('about.pharmacistsDesc')}</p>
                <p className="text-xs font-mono text-muted-foreground mt-1">{tf('about.bpcReg', { number: BPC_REG_NO })}</p>
              </div>
            </div>
          </Card>
        </div>

        <h2 className="text-xl font-bold mb-3">{t('about.contactTitle')}</h2>
        <Card padding="md">
          <div className="space-y-2 text-sm">
            <p><strong>{t('contact.address')}:</strong> {t('footer.address')}</p>
            <p><strong>{t('contact.phone')}:</strong> {n(PHONE)}</p>
            <p><strong>{t('contact.email')}:</strong> {EMAIL}</p>
            <p><strong>{t('contact.hours')}:</strong> {t('about.hoursValue')}</p>
          </div>
        </Card>
      </div>
    </div>
  );
}

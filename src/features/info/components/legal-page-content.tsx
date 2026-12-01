'use client';

import { Breadcrumb } from '@/components/ui/breadcrumb';
import { useTranslation } from '@/lib/i18n/use-translation';
import type { TranslationKey } from '@/lib/i18n/translations';

const PHONE = '09638-123456';
const EMAIL = 'care@pharmanestbd.com';

export type LegalKind = 'privacy' | 'terms';

export const LEGAL_SECTION_COUNT = 7;
const TITLE_KEY: Record<LegalKind, TranslationKey> = { privacy: 'nav.privacy', terms: 'nav.terms' };

/** Shared body of the privacy policy and terms pages: numbered sections read from `{kind}.s{n}Title` / `Body`. */
export function LegalPageContent({ kind }: { kind: LegalKind }) {
  const { t, tf, n } = useTranslation();
  const sections = Array.from({ length: LEGAL_SECTION_COUNT }, (_, i) => i + 1);

  return (
    <div className="container-custom py-6">
      <Breadcrumb items={[{ label: t('nav.home'), href: '/' }, { label: t(TITLE_KEY[kind]) }]} className="mb-6" />
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold mb-4">{t(TITLE_KEY[kind])}</h1>
        <p className="text-muted-foreground mb-6">{t('legal.updated')}</p>

        <div className="space-y-6 text-sm text-foreground leading-relaxed">
          {sections.map((i) => (
            <section key={i}>
              <h2 className="text-lg font-bold mb-2">
                {n(i)}. {t(`${kind}.s${i}Title` as TranslationKey)}
              </h2>
              <p>{tf(`${kind}.s${i}Body` as TranslationKey, { email: EMAIL, phone: n(PHONE) })}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

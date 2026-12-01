'use client';

import { Breadcrumb } from '@/components/ui/breadcrumb';
import { Card } from '@/components/ui/card';
import { useTranslation } from '@/lib/i18n/use-translation';
import type { TranslationKey } from '@/lib/i18n/translations';
import { Phone, Mail, MapPin, Clock } from 'lucide-react';

const PHONE = '09638-123456';
const EMAIL = 'care@pharmanestbd.com';

export function ContactPageContent() {
  const { t, n } = useTranslation();

  const contacts: { icon: typeof Phone; title: TranslationKey; value: string; desc: TranslationKey }[] = [
    { icon: Phone, title: 'contact.phone', value: n(PHONE), desc: 'contact.phoneDesc' },
    { icon: Mail, title: 'contact.email', value: EMAIL, desc: 'contact.emailDesc' },
    { icon: MapPin, title: 'contact.address', value: t('contact.addressValue'), desc: 'contact.addressDesc' },
    { icon: Clock, title: 'contact.hours', value: t('contact.hoursValue'), desc: 'contact.hoursDesc' },
  ];

  return (
    <div className="container-custom py-6">
      <Breadcrumb items={[{ label: t('nav.home'), href: '/' }, { label: t('nav.contactUs') }]} className="mb-6" />

      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">{t('nav.contactUs')}</h1>
        <p className="text-muted-foreground mb-6">{t('contact.subtitle')}</p>

        <div className="grid sm:grid-cols-2 gap-4">
          {contacts.map((c) => (
            <Card key={c.title} padding="md" hover>
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 bg-primary/10 rounded-lg flex items-center justify-center shrink-0">
                  <c.icon className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm">{t(c.title)}</h3>
                  <p className="text-sm font-medium mt-0.5 break-words">{c.value}</p>
                  <p className="text-xs text-muted-foreground">{t(c.desc)}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

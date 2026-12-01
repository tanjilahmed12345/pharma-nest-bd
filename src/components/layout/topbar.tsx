'use client';

import { Phone, Mail } from 'lucide-react';
import { useTranslation } from '@/lib/i18n/use-translation';
import { STORE_CONTACT } from '@/lib/constants/storefront';

export function Topbar() {
  const { t } = useTranslation();

  return (
    <div className="hidden md:block bg-footer-bg text-footer-text text-xs">
      <div className="container-custom flex items-center justify-between py-1.5">
        <div className="flex items-center gap-4">
          <a href={`tel:${STORE_CONTACT.phone}`} className="flex items-center gap-1 hover:underline">
            <Phone className="h-3 w-3" /> {STORE_CONTACT.phoneDisplay}
          </a>
          <span className="flex items-center gap-1">
            <Mail className="h-3 w-3" /> care@pharmanestbd.com
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span>{t('topbar.genuine')}</span>
        </div>
      </div>
    </div>
  );
}

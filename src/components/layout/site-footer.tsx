'use client';

import Link from 'next/link';
import { Phone, Mail, MapPin, ShieldCheck, BadgeCheck, Stethoscope } from 'lucide-react';
import { useTranslation } from '@/lib/i18n/use-translation';
import { Logo } from '@/components/common/logo';
import { DGDA_LICENCE_PLACEHOLDER, PAYMENT_METHODS } from '@/lib/site';

const linkClass =
  'inline-block py-1.5 text-sm text-footer-text hover:text-white hover:underline underline-offset-4 transition-colors';
const headingClass = 'text-white font-semibold text-sm mb-3 uppercase tracking-wider';

export function SiteFooter() {
  const { t } = useTranslation();

  const shopLinks = [
    { href: '/shop', label: t('nav.allMedicines') },
    { href: '/otc', label: t('nav.otc') },
    { href: '/rx', label: t('nav.prescriptionMedicines') },
    { href: '/offers', label: t('nav.offersDeals') },
    { href: '/upload-prescription', label: t('nav.uploadRx') },
  ];

  const supportLinks = [
    { href: '/account', label: t('nav.account') },
    { href: '/account/orders', label: t('account.myOrders') },
    { href: '/track-order', label: t('nav.trackOrder') },
    { href: '/faq', label: t('nav.faq') },
    { href: '/contact', label: t('nav.contactUs') },
  ];

  const companyLinks = [
    { href: '/about', label: t('nav.aboutUs') },
    { href: '/terms', label: t('nav.terms') },
    { href: '/privacy', label: t('nav.privacy') },
  ];

  return (
    <footer className="bg-footer-bg text-footer-text mt-auto">
      {/* Licence / trust row */}
      <div className="border-b border-white/10">
        <div className="container-custom py-5 grid gap-4 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-6 w-6 shrink-0 text-primary-light" aria-hidden="true" />
            <div className="text-sm">
              <p className="font-semibold text-white">{DGDA_LICENCE_PLACEHOLDER}</p>
              {/* Clearly marked placeholder until the owner supplies the real licence number. */}
              <p className="text-xs text-footer-text">Placeholder: the real licence number will be shown here.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Stethoscope className="h-6 w-6 shrink-0 text-primary-light" aria-hidden="true" />
            <div className="text-sm">
              <p className="font-semibold text-white">Pharmacist verified</p>
              <p className="text-xs text-footer-text">Prescription medicines are reviewed before dispatch.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <BadgeCheck className="h-6 w-6 shrink-0 text-primary-light" aria-hidden="true" />
            <div className="text-sm">
              <p className="font-semibold text-white">Genuine medicines</p>
              <p className="text-xs text-footer-text">Sourced from licensed distributors only.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container-custom pt-10 pb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-6">
          <div className="lg:col-span-4">
            <Logo variant="light" className="mb-4" />
            <p className="text-sm leading-relaxed max-w-xs mb-5">{t('footer.tagline')}</p>
            <address className="not-italic space-y-1">
              <a href="tel:09638123456" className="flex items-center gap-2.5 py-1.5 text-sm hover:text-white transition-colors">
                <Phone className="h-4 w-4 text-primary-light shrink-0" aria-hidden="true" />
                09638-123456
              </a>
              <a href="mailto:care@pharmanestbd.com" className="flex items-center gap-2.5 py-1.5 text-sm hover:text-white transition-colors">
                <Mail className="h-4 w-4 text-primary-light shrink-0" aria-hidden="true" />
                care@pharmanestbd.com
              </a>
              <p className="flex items-start gap-2.5 py-1.5 text-sm">
                <MapPin className="h-4 w-4 text-primary-light shrink-0 mt-0.5" aria-hidden="true" />
                House 42, Road 27, Dhanmondi, Dhaka-1209
              </p>
            </address>
          </div>

          <nav aria-label={t('footer.shop')} className="lg:col-span-3">
            <h2 className={headingClass}>{t('footer.shop')}</h2>
            <ul>
              {shopLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={linkClass}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label={t('footer.support')} className="lg:col-span-2">
            <h2 className={headingClass}>{t('footer.support')}</h2>
            <ul>
              {supportLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={linkClass}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="lg:col-span-3">
            <nav aria-label={t('footer.company')} className="mb-6">
              <h2 className={headingClass}>{t('footer.company')}</h2>
              <ul>
                {companyLinks.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className={linkClass}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
            <h2 className={headingClass}>{t('footer.weAccept')}</h2>
            <ul className="flex flex-wrap gap-2">
              {PAYMENT_METHODS.map((method) => (
                <li
                  key={method}
                  className="px-3 py-1.5 rounded-md border border-white/20 bg-white/5 text-xs font-semibold text-white"
                >
                  {method}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-custom py-4">
          <p className="text-xs">
            &copy; {new Date().getFullYear()} PharmaNest BD. {t('footer.rights')}
          </p>
          <p className="mt-3 text-xs leading-relaxed text-footer-text/90 max-w-4xl">{t('footer.disclaimer')}</p>
        </div>
      </div>
    </footer>
  );
}

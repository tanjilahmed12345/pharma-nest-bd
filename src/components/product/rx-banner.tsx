'use client';

import Link from 'next/link';
import { FileText } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { buttonSizeStyles, buttonVariantStyles } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/lib/i18n/use-translation';

export interface RxBannerProps {
  /** Which surface it is on; only the explanation sentence differs. */
  context: 'product' | 'cart';
  className?: string;
}

/**
 * Prescription notice for the PDP and cart: why it is needed, a link to the existing
 * upload page, and what checkout will do (the checkout flow adds a mandatory
 * prescription step for Rx items, so the order cannot be placed without one).
 */
export function RxBanner({ context, className }: RxBannerProps) {
  const { t } = useTranslation();
  return (
    <Alert variant="warning" title={t('rx.title')} className={className}>
      <p>{context === 'cart' ? t('rx.cartBody') : t('rx.productBody')}</p>
      <p className="mt-1">{t('rx.checkoutNotice')}</p>
      <Link
        href="/upload-prescription"
        className={cn(
          'mt-3 inline-flex items-center justify-center rounded-lg font-medium transition-colors',
          buttonVariantStyles.outline,
          buttonSizeStyles.md,
        )}
      >
        <FileText className="h-4 w-4" aria-hidden="true" />
        {t('rx.upload')}
      </Link>
    </Alert>
  );
}

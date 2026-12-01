import { OffersPageContent } from '@/features/catalog/components/offers-page-content';

import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('nav.offersDeals', 'meta.offersDesc');

export default function OffersPage() {
  return <OffersPageContent />;
}

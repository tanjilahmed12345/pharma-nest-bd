import { TrackOrderPageContent } from '@/features/orders/components/track-order-page-content';

import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('nav.trackOrder');

export default function TrackOrderPage() {
  return <TrackOrderPageContent />;
}

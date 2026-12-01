import { CheckoutPageContent } from '@/features/checkout/components/checkout-page-content';

import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('checkout.title');

export default function CheckoutPage() {
  return <CheckoutPageContent />;
}

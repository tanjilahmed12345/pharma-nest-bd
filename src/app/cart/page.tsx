import { CartPageContent } from '@/features/cart/components/cart-page-content';

import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('header.cart');

export default function CartPage() {
  return <CartPageContent />;
}

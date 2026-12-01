import { ShopPageContent } from '@/features/catalog/components/shop-page-content';

import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('catalog.shopTitle', 'meta.shopDesc');

export default function ShopPage() {
  return <ShopPageContent />;
}

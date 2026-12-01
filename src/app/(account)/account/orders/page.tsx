import { AccountOrdersContent } from '@/features/account/components/account-orders-content';

import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('account.myOrders');

export default function OrdersPage() {
  return <AccountOrdersContent />;
}

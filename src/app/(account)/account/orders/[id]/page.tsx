import { AccountOrderDetailsContent } from '@/features/account/components/account-order-details-content';

import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('meta.orderDetails');

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AccountOrderDetailsContent orderId={id} />;
}

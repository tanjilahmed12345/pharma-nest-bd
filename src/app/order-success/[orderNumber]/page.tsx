import { OrderSuccessContent } from '@/features/orders/components/order-success-content';

import { pageMetadata } from '@/lib/i18n/server';

export const generateMetadata = () => pageMetadata('meta.orderPlaced');

export default async function OrderSuccessPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  return <OrderSuccessContent orderNumber={orderNumber} />;
}

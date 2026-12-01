'use client';

import type { Order } from '@/types';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StatusPill } from '@/components/common/status-pill';
import { useOrderLabels } from '@/hooks/use-order-labels';
import { MapPin, Phone, Wallet } from 'lucide-react';

export function OrderAddressCard({ address }: { address: Order['shippingAddress'] }) {
  const { t } = useOrderLabels();
  const line = [address.houseFlat, address.addressLine, address.area, address.upazila, address.district]
    .filter(Boolean)
    .join(', ');

  return (
    <Card>
      <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
        <MapPin className="h-4 w-4 text-primary" aria-hidden="true" /> {t('orderDetail.address')}
      </h3>
      <p className="text-sm font-medium">{address.fullName}</p>
      <p className="mt-1 break-words text-sm text-muted-foreground">{line}</p>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {address.phone}
      </p>
    </Card>
  );
}

export function OrderPaymentCard({ order }: { order: Pick<Order, 'paymentMethod' | 'paymentStatus'> }) {
  const { t, paymentMethod, paymentStatus } = useOrderLabels();

  return (
    <Card>
      <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
        <Wallet className="h-4 w-4 text-primary" aria-hidden="true" /> {t('orderDetail.payment')}
      </h3>
      <dl className="space-y-2 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">{t('orderDetail.paymentMethod')}</dt>
          <dd><Badge variant="primary">{paymentMethod(order.paymentMethod)}</Badge></dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">{t('orderDetail.paymentStatus')}</dt>
          <dd><StatusPill status={order.paymentStatus} label={paymentStatus(order.paymentStatus)} /></dd>
        </div>
      </dl>
    </Card>
  );
}

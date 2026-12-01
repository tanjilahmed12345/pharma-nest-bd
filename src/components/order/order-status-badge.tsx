'use client';

import { OrderStatus } from '@/types';
import { useOrderLabels } from '@/hooks/use-order-labels';
import { StatusPill } from '@/components/common/status-pill';

export interface OrderStatusBadgeProps {
  status: OrderStatus;
  className?: string;
}

export function OrderStatusBadge({ status, className }: OrderStatusBadgeProps) {
  const { orderStatus } = useOrderLabels();
  return <StatusPill status={status} label={orderStatus(status)} className={className} />;
}

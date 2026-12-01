'use client';

import { useRouter } from 'next/navigation';
import { Address, PaymentMethod, OrderPreview, Order } from '@/types';
import { AddressCard } from '@/components/checkout/address-card';
import { CheckoutSummary } from '@/components/checkout/checkout-summary';
import { OrderItemList } from '@/components/order/order-item-list';
import { Textarea } from '@/components/ui/textarea';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ShoppingCart, ShieldCheck } from 'lucide-react';
import { useTranslation } from '@/lib/i18n/use-translation';
import { useErrorMessage } from '@/lib/i18n/errors';
import { useStatusLabels } from '@/lib/i18n/labels';

interface CheckoutReviewStepProps {
  preview: OrderPreview;
  selectedAddress: Address;
  paymentMethod: PaymentMethod;
  prescriptionId: string | null;
  note: string;
  onNoteChange: (value: string) => void;
  onBack: () => void;
  onPlaceOrder: () => Promise<Order | null>;
  onCouponApply: (code: string) => void;
  onCouponRemove: () => void;
  isPlacingOrder: boolean;
  orderError: string | null;
}

export function CheckoutReviewStep({
  preview,
  selectedAddress,
  paymentMethod,
  prescriptionId,
  note,
  onNoteChange,
  onBack,
  onPlaceOrder,
  onCouponApply,
  onCouponRemove,
  isPlacingOrder,
  orderError,
}: CheckoutReviewStepProps) {
  const router = useRouter();
  const { t, tf } = useTranslation();
  const te = useErrorMessage();
  const labels = useStatusLabels();

  const handlePlace = async () => {
    const order = await onPlaceOrder();
    if (order) {
      router.push(`/order-success/${order.orderNumber}`);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold mb-1">{t('checkout.reviewTitle')}</h2>
        <p className="text-sm text-muted-foreground">{t('checkout.reviewDesc')}</p>
      </div>

      {/* Items */}
      <Card>
        <h3 className="text-sm font-semibold mb-2">{tf('checkout.orderItems', { count: preview.itemCount })}</h3>
        <OrderItemList items={preview.items} />
      </Card>

      {/* Address */}
      <Card>
        <h3 className="text-sm font-semibold mb-2">{t('checkout.deliveryAddress')}</h3>
        <AddressCard address={selectedAddress} />
      </Card>

      {/* Payment */}
      <Card>
        <h3 className="text-sm font-semibold mb-2">{t('checkout.paymentMethod')}</h3>
        <Badge variant="primary" size="md">{labels.method(paymentMethod)}</Badge>
      </Card>

      {/* Prescription */}
      {prescriptionId && (
        <Card>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-success" />
            <span className="text-sm font-medium">{t('checkout.rxPending')}</span>
          </div>
        </Card>
      )}

      {/* Note */}
      <Textarea
        label={t('checkout.noteLabel')}
        placeholder={t('checkout.notePlaceholder')}
        value={note}
        onChange={(e) => onNoteChange(e.target.value)}
        rows={2}
      />

      {/* Summary */}
      <CheckoutSummary preview={preview} showCouponInput onCouponApply={onCouponApply} onCouponRemove={onCouponRemove} />

      {/* Disclaimers */}
      <Alert variant="info">
        <p className="text-xs">
          {t('checkout.disclaimer')}
          {preview.hasPrescriptionItems && ` ${t('checkout.disclaimerRx')}`}
        </p>
      </Alert>

      {orderError && (
        <Alert variant="danger" title={t('checkout.orderFailed')}>
          {te(orderError, 'error.orderFailed')}
        </Alert>
      )}

      <div className="flex justify-between pt-2">
        <Button variant="outline" onClick={onBack}>{t('common.back')}</Button>
        <Button onClick={handlePlace} isLoading={isPlacingOrder} size="lg">
          <ShoppingCart className="h-4 w-4" />
          {t('checkout.placeOrder')}
        </Button>
      </div>
    </div>
  );
}

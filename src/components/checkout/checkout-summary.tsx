'use client';

import { OrderPreview } from '@/types';
import { Money } from '@/components/ui/price';
import { Card } from '@/components/ui/card';
import { useTranslation } from '@/lib/i18n/use-translation';
import { useEtaLabel } from '@/components/delivery/eta-label';
import { CouponInput } from './coupon-input';
import { useErrorMessage } from '@/lib/i18n/errors';

export interface CheckoutSummaryProps {
  /** Totals already computed through the shared computeTotals (coupon and district aware). */
  preview: OrderPreview;
  /** Called with the normalised code when the customer applies a valid coupon. */
  onCouponApply?: (code: string) => void;
  onCouponRemove?: () => void;
  showCouponInput?: boolean;
}

export function CheckoutSummary({ preview, onCouponApply, onCouponRemove, showCouponInput = false }: CheckoutSummaryProps) {
  const { t, tf } = useTranslation();
  const te = useErrorMessage();
  const etaLabel = useEtaLabel();

  const coupon = preview.coupon;
  const appliedCoupon = coupon?.valid ? { code: coupon.code, discount: preview.discount } : null;
  const rejectedCoupon = coupon && !coupon.valid ? coupon : null;

  return (
    <Card>
      <h3 className="text-base font-semibold mb-3">{t('checkout.orderSummary')}</h3>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">{tf('checkout.items', { count: preview.itemCount })}</span>
          <span><Money amount={preview.subtotal} /></span>
        </div>
        {preview.discount > 0 && (
          <div className="flex justify-between text-success">
            <span>{t('cart.couponDiscount')} ({coupon?.code})</span>
            <span><Money amount={preview.discount} negative /></span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t('checkout.delivery')}</span>
          {preview.deliveryCharge === 0 ? (
            <span className="text-success font-medium">{t('checkout.free')}</span>
          ) : (
            <span><Money amount={preview.deliveryCharge} /></span>
          )}
        </div>
        {preview.delivery && (
          <p className="text-xs text-muted-foreground" data-testid="delivery-eta">
            {t('delivery.deliverTo')} {preview.delivery.district}: {etaLabel(preview.delivery.zone)}
          </p>
        )}

        {rejectedCoupon && (
          <p className="text-xs text-danger" role="status">
            {rejectedCoupon.code}: {te(rejectedCoupon.message, 'error.couponInvalid')}
          </p>
        )}

        {showCouponInput && (
          <div className="pt-2 border-t border-border">
            <CouponInput
              subtotal={preview.subtotal}
              appliedCoupon={appliedCoupon}
              onApply={(code) => onCouponApply?.(code)}
              onRemove={() => onCouponRemove?.()}
            />
          </div>
        )}

        <div className="flex justify-between pt-2 border-t border-border text-base font-bold">
          <span>{t('cart.total')}</span>
          <span className="text-primary"><Money amount={preview.total} /></span>
        </div>
        {preview.productSavings > 0 && (
          <p className="text-xs font-medium text-success" data-testid="you-save">
            {t('cart.youSave')} <Money amount={preview.productSavings} />
          </p>
        )}
      </div>
    </Card>
  );
}

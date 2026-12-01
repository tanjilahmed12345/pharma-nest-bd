'use client';

import { Money } from '@/components/ui/price';
import { Button } from '@/components/ui/button';
import { FREE_DELIVERY_THRESHOLD } from '@/lib/constants';
import type { ComputedTotals } from '@/lib/pricing';
import { ShoppingCart } from 'lucide-react';
import { useTranslation } from '@/lib/i18n/use-translation';
import { richText } from '@/lib/i18n/rich';

export interface CartSummaryProps {
  /** Result of the shared computeTotals (coupon and district aware). */
  totals: ComputedTotals;
  itemCount: number;
  onCheckout?: () => void;
  isLoading?: boolean;
}

export function CartSummary({ totals, itemCount, onCheckout, isLoading }: CartSummaryProps) {
  const { t, tf } = useTranslation();
  const { subtotal, discount, deliveryCharge, total, productSavings, coupon } = totals;

  return (
    <div className="space-y-3">
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">{tf('cart.subtotalCount', { count: itemCount })}</span>
          <span className="font-medium"><Money amount={subtotal} /></span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-success">
            <span>{t('cart.couponDiscount')} ({coupon?.code})</span>
            <span className="font-medium"><Money amount={discount} negative /></span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t('checkout.delivery')}</span>
          {deliveryCharge === 0 ? (
            <span className="text-success font-medium">{t('checkout.free')}</span>
          ) : (
            <span className="font-medium"><Money amount={deliveryCharge} /></span>
          )}
        </div>
        {subtotal > 0 && subtotal < FREE_DELIVERY_THRESHOLD && (
          <p className="text-xs text-muted-foreground">
            {richText(t('cart.addMoreFree'), { amount: <Money amount={FREE_DELIVERY_THRESHOLD - subtotal} /> })}
          </p>
        )}
        <div className="flex justify-between pt-2 border-t border-border text-base font-bold">
          <span>{t('cart.total')}</span>
          <span className="text-primary"><Money amount={total} /></span>
        </div>
        {productSavings > 0 && (
          <p className="text-xs font-medium text-success" data-testid="you-save">
            {t('cart.youSave')} <Money amount={productSavings} />
          </p>
        )}
      </div>

      {onCheckout && (
        <Button fullWidth onClick={onCheckout} isLoading={isLoading} size="lg">
          <ShoppingCart className="h-4 w-4" />
          {t('cart.checkout')}
        </Button>
      )}
    </div>
  );
}

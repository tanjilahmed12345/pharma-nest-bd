'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/hooks';
import { useCurrentUser } from '@/hooks';
import { useDeliveryDistrict } from '@/hooks/use-delivery-district';
import { checkoutService } from '@/services/checkout';
import { computeTotals, normalizeCouponCode } from '@/lib/pricing';
import { buildCartWhatsAppMessage, buildWhatsAppUrl } from '@/lib/whatsapp';
import { useTranslation } from '@/lib/i18n/use-translation';
import { WHATSAPP_NUMBER } from '@/components/common/whatsapp-button';
import { DeliveryChip } from '@/components/delivery/delivery-chip';
import { RxBanner } from '@/components/product/rx-banner';
import { CartItemCard } from '@/components/cart/cart-item-card';
import { CartSummary } from '@/components/cart/cart-summary';
import { CartEmpty } from '@/components/cart/cart-empty';
import { Breadcrumb } from '@/components/ui/breadcrumb';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/loading-skeleton';
import { CheckCircle2, MessageCircle, Tag, X, XCircle } from 'lucide-react';
import { useErrorMessage } from '@/lib/i18n/errors';

export function CartPageContent() {
  const { cart, cartItems, itemCount, hasPrescriptionItems, isLoading, removeItem, updateQuantity, setCoupon } = useCart();
  const { isAuthenticated } = useCurrentUser();
  const { district } = useDeliveryDistrict();
  const { t, tf } = useTranslation();
  const te = useErrorMessage();
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);

  // Same computeTotals the checkout and the server use; the coupon is saved on the cart
  // so it carries through to checkout.
  const totals = useMemo(
    () =>
      computeTotals({
        lines: cartItems.map((ci) => ({
          price: ci.product.price,
          discountPrice: ci.product.discountPrice,
          quantity: ci.quantity,
        })),
        couponCode: cart.couponCode,
        district,
      }),
    [cartItems, cart.couponCode, district],
  );

  const handleApplyCoupon = () => {
    if (!couponInput.trim()) return;
    const result = checkoutService.validateCoupon(couponInput.trim(), totals.subtotal);
    if (result.valid) {
      setCoupon(normalizeCouponCode(couponInput));
      setCouponInput('');
      setCouponError(null);
    } else {
      setCouponError(te(result.message, 'error.couponInvalid'));
    }
  };

  const handleRemoveCoupon = () => {
    setCoupon(undefined);
    setCouponError(null);
  };

  const whatsappUrl = buildWhatsAppUrl(
    WHATSAPP_NUMBER,
    buildCartWhatsAppMessage({
      lines: cartItems.map((ci) => ({
        name: ci.product.name,
        strength: ci.product.strength,
        quantity: ci.quantity,
        unitPrice: ci.product.discountPrice && ci.product.discountPrice < ci.product.price ? ci.product.discountPrice : ci.product.price,
      })),
      total: totals.total,
      deliveryCharge: totals.deliveryCharge,
      district,
      couponCode: totals.coupon?.valid ? totals.coupon.code : null,
      hasPrescriptionItems,
    }),
  );

  if (isLoading) {
    return (
      <div className="container-custom py-6 space-y-4">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-6 w-48" />
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-60 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="container-custom py-6">
        <Breadcrumb items={[{ label: t('nav.home'), href: '/' }, { label: t('header.cart') }]} className="mb-4" />
        <CartEmpty />
      </div>
    );
  }

  return (
    <div className="container-custom py-6">
      <Breadcrumb items={[{ label: t('nav.home'), href: '/' }, { label: t('header.cart') }]} className="mb-4" />

      <h1 className="text-2xl font-bold mb-6">{tf('cart.titleCount', { count: itemCount })}</h1>

      {hasPrescriptionItems && <RxBanner context="cart" className="mb-4" />}

      <DeliveryChip className="mb-4" />

      <div className="grid md:grid-cols-3 gap-6">
        {/* Cart items */}
        <div className="md:col-span-2">
          <Card padding="none">
            <div className="divide-y divide-border">
              {cartItems.map((ci) => (
                <div key={ci.productId} className="px-4">
                  <CartItemCard
                    product={ci.product}
                    quantity={ci.quantity}
                    onUpdateQuantity={(qty) => updateQuantity(ci.productId, qty)}
                    onRemove={() => removeItem(ci.productId)}
                  />
                </div>
              ))}
            </div>
          </Card>

          <Link href="/shop" className="inline-block mt-4 text-sm text-primary font-medium hover:underline">
            &larr; {t('cart.continueShopping')}
          </Link>
        </div>

        {/* Summary sidebar */}
        <div>
          <div className="sticky top-24 space-y-4">
            {/* Coupon */}
            <Card>
              <h3 className="text-sm font-semibold mb-2 flex items-center gap-1.5">
                <Tag className="h-4 w-4 text-primary" />
                {t('cart.couponCode')}
              </h3>
              {cart.couponCode ? (
                <div className="space-y-2">
                  <div
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 ${
                      totals.coupon?.valid ? 'border-success/30 bg-success/10' : 'border-danger/30 bg-danger/10'
                    }`}
                  >
                    <span
                      className={`flex items-center gap-2 text-sm font-semibold ${
                        totals.coupon?.valid ? 'text-success' : 'text-danger'
                      }`}
                    >
                      {totals.coupon?.valid ? (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                      )}
                      {cart.couponCode}
                      {!totals.coupon?.valid && <span className="text-xs font-medium">({t('cart.couponNotApplied')})</span>}
                    </span>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-md hover:bg-muted"
                      aria-label={t('checkout.removeCoupon')}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <p className={`text-xs ${totals.coupon?.valid ? 'text-success' : 'text-danger'}`}>
                    {totals.coupon?.message ? te(totals.coupon.message, 'error.couponInvalid') : null}
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex gap-2">
                    <Input
                      value={couponInput}
                      onChange={(e) => { setCouponInput(e.target.value); setCouponError(null); }}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleApplyCoupon(); }}
                      placeholder={t('cart.couponPlaceholder')}
                      aria-label={t('cart.couponCode')}
                      className="flex-1"
                    />
                    <Button variant="outline" size="md" onClick={handleApplyCoupon}>
                      {t('checkout.apply')}
                    </Button>
                  </div>
                  {couponError && <p className="text-xs mt-2 text-danger">{couponError}</p>}
                </>
              )}
            </Card>

            {/* Summary */}
            <Card>
              <CartSummary totals={totals} itemCount={itemCount} />

              <div className="mt-4">
                {isAuthenticated ? (
                  <Link href="/checkout">
                    <Button fullWidth size="lg">{t('cart.checkout')}</Button>
                  </Link>
                ) : (
                  <div className="space-y-2">
                    <Alert variant="info">
                      {t('cart.loginHint')}
                    </Alert>
                    <Link href="/login">
                      <Button fullWidth>{t('cart.loginToCheckout')}</Button>
                    </Link>
                  </div>
                )}
              </div>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-border-strong bg-card text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                <MessageCircle className="h-4 w-4 text-success" aria-hidden="true" />
                {t('cart.whatsapp')}
              </a>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

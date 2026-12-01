'use client';

import { Product } from '@/types';
import { Price } from '@/components/ui/price';
import { Badge } from '@/components/ui/badge';
import { PrescriptionBadge } from './prescription-badge';
import { RxBanner } from './rx-banner';
import { PackSelector, PerUnitPrice } from './pack-selector';
import { DeliveryChip } from '@/components/delivery/delivery-chip';
import { effectiveUnitPrice } from '@/lib/pricing';
import { cartQuantityFor, getPackOptions, maxStepsFor, type PackOptionId } from '@/lib/pack-size';
import { useTranslation } from '@/lib/i18n/use-translation';
import { StockBadge } from './stock-badge';
import { QuantityStepper } from '@/components/common/quantity-stepper';
import { Button } from '@/components/ui/button';
import { ShoppingCart, Heart } from 'lucide-react';
import { useState } from 'react';
import { useStatusLabels } from '@/lib/i18n/labels';
import { richText } from '@/lib/i18n/rich';

export interface ProductInfoProps {
  product: Product;
  onAddToCart?: (productId: string, quantity: number) => void;
  onToggleWishlist?: (productId: string) => void;
  isWished?: boolean;
}

export function ProductInfo({ product, onAddToCart, onToggleWishlist, isWished }: ProductInfoProps) {
  const { t, n } = useTranslation();
  const labels = useStatusLabels();
  const [steps, setSteps] = useState(1);
  const [packId, setPackId] = useState<PackOptionId>('strip');
  const isOutOfStock = product.stockQty <= 0;

  // Strip/box options exist only for strip-type products (see lib/pack-size). The cart keeps
  // one line per product with quantity in strips, so a box simply adds N strips.
  const packOptions = getPackOptions(product.packSize);
  const option = packOptions?.find((o) => o.id === packId) ?? { id: 'strip' as const, multiplier: 1, units: 1 };
  const maxSteps = Math.max(1, maxStepsFor(option, product.stockQty));
  const cartQty = cartQuantityFor(option, steps);
  const packPrice = effectiveUnitPrice(product.price, product.discountPrice);

  const handlePackChange = (id: PackOptionId) => {
    const next = packOptions?.find((o) => o.id === id);
    setPackId(id);
    if (next) setSteps((s) => Math.min(s, Math.max(1, maxStepsFor(next, product.stockQty))));
  };

  return (
    <div className="space-y-4">
      {/* Badges */}
      <div className="flex items-center gap-2 flex-wrap">
        {product.isPrescriptionRequired && <PrescriptionBadge size="md" />}
        <Badge variant="outline">{labels.dosageForm(product.dosageForm)}</Badge>
        <Badge variant="outline">{product.packSize}</Badge>
      </div>

      {/* Name & generic */}
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-foreground">{product.name}</h1>
        <p className="text-sm text-muted-foreground mt-1">{product.genericName}</p>
      </div>

      {/* Manufacturer */}
      <p className="text-sm">
        {richText(t('product.byManufacturer'), {
          name: <span className="font-medium text-foreground">{product.manufacturer}</span>,
        })}
      </p>

      {/* Price */}
      <div>
        <Price price={product.price} discountPrice={product.discountPrice} size="lg" />
        {!packOptions && <PerUnitPrice packSize={product.packSize} packPrice={packPrice} />}
      </div>

      {/* Delivery district, fee and ETA */}
      <DeliveryChip />

      {/* Strip / box */}
      {packOptions && !isOutOfStock && (
        <PackSelector
          packSize={product.packSize}
          packPrice={packPrice}
          options={packOptions}
          value={option.id}
          onChange={handlePackChange}
          stockQty={product.stockQty}
        />
      )}

      {/* Stock */}
      <StockBadge stockQty={product.stockQty} />

      {/* Prescription notice */}
      {product.isPrescriptionRequired && <RxBanner context="product" />}

      {/* Short description */}
      {product.shortDescription && (
        <p className="text-sm text-muted-foreground">{product.shortDescription}</p>
      )}

      {/* Add to cart */}
      <div className="flex items-center gap-3 pt-2">
        <QuantityStepper value={steps} onChange={setSteps} max={maxSteps} />
        <Button
          onClick={() => onAddToCart?.(product.id, cartQty)}
          disabled={isOutOfStock}
          className="flex-1"
        >
          <ShoppingCart className="h-4 w-4" />
          {isOutOfStock ? t('product.outOfStock') : t('product.addToCart')}
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={() => onToggleWishlist?.(product.id)}
          aria-label={t('product.toggleWishlist')}
        >
          <Heart className={isWished ? 'h-4 w-4 fill-danger text-danger' : 'h-4 w-4'} />
        </Button>
      </div>

      {option.multiplier > 1 && !isOutOfStock && (
        <p className="text-xs text-muted-foreground" data-testid="cart-qty-hint">
          {t('pack.addsQty')}: {n(cartQty)} {t('pack.strips')}
        </p>
      )}

      {/* Strength & Pack */}
      <div className="grid grid-cols-2 gap-3 text-sm pt-2">
        <div className="bg-muted rounded-lg p-3">
          <span className="text-muted-foreground">{t('product.strength')}</span>
          <p className="font-medium">{product.strength}</p>
        </div>
        <div className="bg-muted rounded-lg p-3">
          <span className="text-muted-foreground">{t('product.packSize')}</span>
          <p className="font-medium">{product.packSize}</p>
        </div>
      </div>
    </div>
  );
}

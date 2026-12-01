'use client';

import Link from 'next/link';
import { Trash2 } from 'lucide-react';
import { Product } from '@/types';
import { MedicineImage } from '@/components/product/medicine-image';
import { PrescriptionBadge } from '@/components/product/prescription-badge';
import { QuantityStepper } from '@/components/common/quantity-stepper';
import { Money } from '@/components/ui/price';
import { useTranslation } from '@/lib/i18n/use-translation';

export interface CartItemCardProps {
  product: Product;
  quantity: number;
  onUpdateQuantity: (quantity: number) => void;
  onRemove: () => void;
}

export function CartItemCard({ product, quantity, onUpdateQuantity, onRemove }: CartItemCardProps) {
  const { t } = useTranslation();
  const effectivePrice = product.discountPrice || product.price;
  const lineTotal = effectivePrice * quantity;

  return (
    <div className="flex gap-3 py-3">
      {/* Image */}
      <Link href={`/product/${product.slug}`} className="shrink-0">
        <MedicineImage
          name={product.name}
          dosageForm={product.dosageForm}
          strength={product.strength}
          manufacturer={product.manufacturer}
          genericName={product.genericName}
          image={product.image}
          size="xs"
        />
      </Link>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <Link href={`/product/${product.slug}`}>
          <h4 className="text-sm font-medium text-foreground line-clamp-1 hover:text-primary transition-colors">
            {product.name}
          </h4>
        </Link>
        <p className="text-xs text-muted-foreground">{product.strength} &middot; {product.packSize}</p>
        {product.isPrescriptionRequired && <PrescriptionBadge className="mt-1" />}

        <div className="flex items-center justify-between mt-2">
          <QuantityStepper value={quantity} onChange={onUpdateQuantity} max={product.stockQty} size="sm" />
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-foreground"><Money amount={lineTotal} /></span>
            <button
              onClick={onRemove}
              className="p-1 text-muted-foreground hover:text-danger transition-colors"
              aria-label={t('cart.removeItem')}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

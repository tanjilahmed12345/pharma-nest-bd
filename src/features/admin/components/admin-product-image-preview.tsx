'use client';

import { useWatch, type Control } from 'react-hook-form';
import type { ProductFormData, ProductFormInput } from '@/lib/validators';
import { MedicineImage } from '@/components/product/medicine-image';
import { PACK_VIEWS } from '@/components/product/pack-model';
import { Card } from '@/components/ui/card';

/**
 * Live preview of the generated pack artwork for the product being edited.
 * Reads form values through useWatch so only this card re-renders per keystroke.
 */
export function AdminProductImagePreview({ control }: { control: Control<ProductFormInput, unknown, ProductFormData> }) {
  const [name, genericName, dosageForm, strength, manufacturer, isPrescriptionRequired] = useWatch({
    control,
    name: ['name', 'genericName', 'dosageForm', 'strength', 'manufacturer', 'isPrescriptionRequired'],
  });

  const common = {
    name: name?.trim() || 'Product name',
    genericName: genericName ?? '',
    dosageForm: dosageForm ?? '',
    strength: strength ?? '',
    manufacturer: manufacturer ?? '',
    isPrescriptionRequired: !!isPrescriptionRequired,
  };

  return (
    <Card padding="lg">
      <h3 className="text-sm font-semibold mb-1">Product Image</h3>
      <p id="product-image-hint" className="mb-4 text-xs text-muted-foreground">
        Pack artwork is generated from the dosage form, generic name, strength and manufacturer. Colour follows
        the generic name, so products with the same generic match.
      </p>
      {/* aria-describedby needs an element with a role to be announced; a named group carries the hint. */}
      <div role="group" aria-label="Generated pack image preview" aria-describedby="product-image-hint">
        <MedicineImage {...common} size="lg" />
        <ul className="mt-3 flex gap-2" aria-label="Other generated views">
          {PACK_VIEWS.filter((v) => v !== 'front').map((view) => (
            <li key={view}>
              <MedicineImage {...common} view={view} size="md" />
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

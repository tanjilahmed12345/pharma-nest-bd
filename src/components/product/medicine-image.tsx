'use client';

import { useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { DosageForm } from '@/types';
import { PackIllustration } from './pack-illustration';
import {
  getDetailForSize,
  getPackAriaLabel,
  isRealImageUrl,
  type PackPaletteName,
  type PackView,
} from './pack-model';

export interface MedicineImageProps {
  name: string;
  dosageForm: DosageForm | string;
  strength: string;
  manufacturer: string;
  /** Used to pick the colour palette so same-generic products match. Falls back to `name`. */
  genericName?: string;
  isPrescriptionRequired?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  /**
   * A real photograph. Only absolute http(s) URLs are used; anything else
   * (including the legacy "/images/products/*.jpg" placeholders) keeps the
   * generated illustration.
   */
  image?: string;
  /** Which illustration to draw: front pack, blister / close-up, or back of pack */
  view?: PackView;
  /** Hide from assistive tech when the surrounding control already names it */
  decorative?: boolean;
  /** Force a palette (otherwise keyed by generic name) */
  palette?: PackPaletteName;
}

/**
 * Backdrop and CSS variables consumed by the SVG (ground shadow and glow).
 * `.dark` is the class the app toggles on <html>; the variables follow it, so
 * the backdrop never depends on the OS colour scheme.
 */
const BACKDROP =
  'relative overflow-hidden bg-gradient-to-br from-card to-muted ' +
  '[--pn-shadow:rgba(15,23,42,0.28)] [--pn-glow:0.85] ' +
  '[.dark_&]:[--pn-shadow:rgba(0,0,0,0.6)] [.dark_&]:[--pn-glow:0.16]';

const SIZE_CLASSES: Record<NonNullable<MedicineImageProps['size']>, string> = {
  xs: 'h-16 w-16 shrink-0 rounded-lg border border-border',
  md: 'h-16 w-16 shrink-0 rounded-lg border border-border',
  sm: 'aspect-square w-full',
  lg: 'aspect-square w-full rounded-xl border border-border',
};

const PHOTO_SIZES: Record<NonNullable<MedicineImageProps['size']>, string> = {
  xs: '64px',
  md: '64px',
  sm: '(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw',
  lg: '(min-width: 1024px) 50vw, 100vw',
};

function RemotePhoto({
  src,
  alt,
  sizes,
  decorative,
  fallback,
}: {
  src: string;
  alt: string;
  sizes: string;
  decorative: boolean;
  fallback: React.ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback}</>;
  return (
    // `unoptimized`: no remote host is configured in next.config.ts yet, so the
    // optimiser would reject the URL. Drop it once remotePatterns is set up.
    <Image
      src={src}
      alt={decorative ? '' : alt}
      fill
      sizes={sizes}
      unoptimized
      className="object-contain"
      onError={() => setFailed(true)}
    />
  );
}

export function MedicineImage({
  name,
  dosageForm,
  strength,
  manufacturer,
  genericName,
  isPrescriptionRequired = false,
  size = 'sm',
  className,
  image,
  view = 'front',
  decorative = false,
  palette,
}: MedicineImageProps) {
  const illustration = (
    <PackIllustration
      name={name}
      genericName={genericName}
      strength={strength}
      dosageForm={dosageForm}
      manufacturer={manufacturer}
      isPrescriptionRequired={isPrescriptionRequired}
      view={view}
      detail={getDetailForSize(size)}
      palette={palette}
      decorative={decorative}
      className="block h-full w-full"
    />
  );

  return (
    <div className={cn(BACKDROP, SIZE_CLASSES[size], className)}>
      {isRealImageUrl(image) ? (
        <RemotePhoto
          key={image}
          src={image.trim()}
          alt={getPackAriaLabel({ name, strength, dosageForm }).replace(' pack (illustration)', ' photo')}
          sizes={PHOTO_SIZES[size]}
          decorative={decorative}
          fallback={illustration}
        />
      ) : (
        illustration
      )}
    </div>
  );
}

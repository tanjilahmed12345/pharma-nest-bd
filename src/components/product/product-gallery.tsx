'use client';

import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Product } from '@/types';
import { MedicineImage } from './medicine-image';
import {
  PACK_VIEWS,
  getPackAriaLabel,
  getPackShape,
  getViewLabel,
  isRealImageUrl,
  type PackView,
} from './pack-model';
import { cn } from '@/lib/utils';

export interface ProductGalleryProps {
  product: Product;
  className?: string;
}

interface Slide {
  key: string;
  /** Human label such as "front view" */
  label: string;
  view: PackView;
  /** Real photograph URL; when absent the slide is an illustration */
  photo?: string;
}

function buildSlides(product: Product): Slide[] {
  const photos = Array.from(new Set([product.image, ...(product.gallery ?? [])].filter(isRealImageUrl)));
  if (photos.length > 0) {
    return photos.map((photo, i) => ({
      key: `photo-${i}`,
      label: `photo ${i + 1}`,
      view: 'front' as const,
      photo,
    }));
  }
  const shape = getPackShape(product.dosageForm);
  return PACK_VIEWS.map((view) => ({ key: view, label: getViewLabel(shape, view), view }));
}

/**
 * Keyed by product id so the selected slide resets when the page moves to
 * another product (client navigation can reuse this component instance).
 */
export function ProductGallery({ product, className }: ProductGalleryProps) {
  return <GalleryView key={product.id} product={product} className={className} />;
}

function GalleryView({ product, className }: ProductGalleryProps) {
  const slides = useMemo(() => buildSlides(product), [product]);
  const [activeIndex, setActiveIndex] = useState(0);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const active = slides[Math.min(activeIndex, slides.length - 1)];

  const common = {
    name: product.name,
    genericName: product.genericName,
    dosageForm: product.dosageForm,
    strength: product.strength,
    manufacturer: product.manufacturer,
    isPrescriptionRequired: product.isPrescriptionRequired,
  };

  const select = (index: number, focus = false) => {
    setActiveIndex(index);
    if (focus) thumbRefs.current[index]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const last = slides.length - 1;
    const current = Math.min(activeIndex, last);
    let next = current;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = current === last ? 0 : current + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = current === 0 ? last : current - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    else return;
    event.preventDefault();
    select(next, true);
  };

  return (
    <div className={cn('space-y-3', className)}>
      <div className="overflow-hidden rounded-xl">
        <MedicineImage
          {...common}
          image={active.photo}
          view={active.view}
          size="lg"
        />
      </div>

      {slides.length > 1 ? (
        <>
          <ul
            className="flex flex-wrap gap-2"
            aria-label={`${product.name} images`}
            onKeyDown={onKeyDown}
          >
            {slides.map((slide, i) => {
              const isActive = slide === active;
              return (
                <li key={slide.key}>
                  <button
                    type="button"
                    ref={(el) => {
                      thumbRefs.current[i] = el;
                    }}
                    onClick={() => select(i)}
                    aria-pressed={isActive}
                    aria-label={`Show ${slide.label} of ${product.name}`}
                    className={cn(
                      'block rounded-lg ring-offset-2 ring-offset-background transition-shadow',
                      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                      isActive ? 'ring-2 ring-primary' : 'ring-1 ring-transparent hover:ring-border',
                    )}
                  >
                    <MedicineImage {...common} image={slide.photo} view={slide.view} size="md" decorative />
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="sr-only" role="status" aria-live="polite">
            {describeSlide(active, slides.length, slides.indexOf(active), product)}
          </p>
        </>
      ) : null}
    </div>
  );
}

function describeSlide(active: Slide, total: number, index: number, product: Product): string {
  const label = active.photo
    ? `${product.name} ${active.label}`
    : getPackAriaLabel(
        { name: product.name, strength: product.strength, dosageForm: product.dosageForm },
        active.view,
      );
  return `${label}, image ${index + 1} of ${total}`;
}

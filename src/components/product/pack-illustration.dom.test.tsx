import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DosageForm, type Product } from '@/types';
import { PackIllustration } from './pack-illustration';
import { MedicineImage } from './medicine-image';
import { ProductGallery } from './product-gallery';
import { getPackShape } from './pack-model';

const FORMS = Object.values(DosageForm);

describe('PackIllustration', () => {
  it.each(FORMS)('renders an svg with role=img and the right aria-label for %s', (form) => {
    const { container } = render(
      <PackIllustration name="Testomed" genericName="Testogen" strength="10mg" dosageForm={form} manufacturer="Example Pharma" />,
    );
    const svg = screen.getByRole('img');
    expect(svg.tagName.toLowerCase()).toBe('svg');
    expect(svg.getAttribute('aria-label')).toBe(`Testomed 10mg ${form === 'other' ? 'medicine' : form} pack (illustration)`);
    expect(svg.getAttribute('data-pack-shape')).toBe(getPackShape(form));
    expect(svg.getAttribute('viewBox')).toBe('0 0 400 400');
    expect(container.querySelector('[data-pack-view="front"]')).not.toBeNull();
  });

  it('shows the wordmark, strength and Rx tag at standard detail', () => {
    const { container } = render(
      <PackIllustration name="Napa 500mg" genericName="Paracetamol" strength="500mg" dosageForm="tablet" isPrescriptionRequired detail="standard" />,
    );
    const text = container.textContent ?? '';
    expect(text).toContain('Napa');
    expect(text).toContain('500mg');
    expect(text).toContain('Rx');
    // dosage form line is a "full" detail extra
    expect(text.toLowerCase()).not.toContain('tablet');
  });

  it('adds the dosage form at full detail', () => {
    const { container } = render(
      <PackIllustration name="Napa" strength="500mg" dosageForm="tablet" detail="full" />,
    );
    expect(container.textContent?.toLowerCase()).toContain('tablet');
  });

  it('draws no text at all at minimal detail (small sizes) but keeps the shapes', () => {
    const { container } = render(
      <PackIllustration name="Napa 500mg" genericName="Paracetamol" strength="500mg" dosageForm="capsule" manufacturer="Example Pharma" isPrescriptionRequired detail="minimal" />,
    );
    expect(container.querySelectorAll('text')).toHaveLength(0);
    expect(container.querySelector('[data-pack-part="carton"]')).not.toBeNull();
    expect(container.querySelector('[data-pack-part="blister"]')).not.toBeNull();
    expect(container.querySelector('[data-pack-part="rx"]')).not.toBeNull();
  });

  it('back view shows the generic name and "Manufactured by" with the manufacturer', () => {
    const { container } = render(
      <PackIllustration name="Napa" genericName="Paracetamol" strength="500mg" dosageForm="tablet" manufacturer="Example Pharma Ltd" view="side" detail="full" />,
    );
    const text = container.textContent ?? '';
    expect(text).toContain('Paracetamol');
    expect(text).toContain('Manufactured by');
    expect(text).toContain('Example Pharma Ltd');
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('back view');
  });

  it('is hidden from assistive tech when decorative', () => {
    const { container } = render(<PackIllustration name="Napa" strength="500mg" dosageForm="tablet" decorative />);
    expect(screen.queryByRole('img')).toBeNull();
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('gives each rendered svg its own gradient ids (no cross-svg collisions)', () => {
    const { container } = render(
      <>
        <PackIllustration name="A" strength="1mg" dosageForm="tablet" />
        <PackIllustration name="A" strength="1mg" dosageForm="tablet" />
      </>,
    );
    const ids = Array.from(container.querySelectorAll('[id]')).map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives same-generic products the same palette and different generics can differ', () => {
    const { container } = render(
      <>
        <PackIllustration name="Napa" genericName="Paracetamol" strength="500mg" dosageForm="tablet" />
        <PackIllustration name="Ace" genericName="paracetamol" strength="500mg" dosageForm="tablet" />
      </>,
    );
    const palettes = Array.from(container.querySelectorAll('svg')).map((s) => s.getAttribute('data-pack-palette'));
    expect(palettes[0]).toBe(palettes[1]);
  });
});

describe('MedicineImage', () => {
  it('keeps its API and renders the illustration for every size', () => {
    for (const size of ['xs', 'sm', 'md', 'lg'] as const) {
      const { unmount } = render(
        <MedicineImage name="Bexitol" dosageForm={DosageForm.CAPSULE} strength="400IU" manufacturer="Example" size={size} />,
      );
      expect(screen.getByRole('img').getAttribute('aria-label')).toBe('Bexitol 400IU capsule pack (illustration)');
      unmount();
    }
  });

  it('hides fine text at small sizes (xs, md) and shows it at sm and lg', () => {
    const textCount = (size: 'xs' | 'sm' | 'md' | 'lg') => {
      const { container, unmount } = render(
        <MedicineImage name="Bexitol" dosageForm={DosageForm.TABLET} strength="400IU" manufacturer="Example" size={size} />,
      );
      const n = container.querySelectorAll('text').length;
      unmount();
      return n;
    };
    expect(textCount('xs')).toBe(0);
    expect(textCount('md')).toBe(0);
    expect(textCount('sm')).toBeGreaterThan(0);
    expect(textCount('lg')).toBeGreaterThan(textCount('sm'));
  });

  it('ignores legacy relative image paths and keeps the illustration', () => {
    render(
      <MedicineImage name="Napa" dosageForm="tablet" strength="500mg" manufacturer="Example" image="/images/products/napa-500.jpg" />,
    );
    expect(screen.getByRole('img').tagName.toLowerCase()).toBe('svg');
  });

  it('renders a real http(s) image URL through next/image', () => {
    const { container } = render(
      <MedicineImage name="Napa" dosageForm="tablet" strength="500mg" manufacturer="Example" image="https://cdn.example.com/napa.jpg" />,
    );
    const img = container.querySelector('img');
    expect(img).not.toBeNull();
    expect(img?.getAttribute('alt')).toBe('Napa 500mg tablet photo');
    expect(container.querySelector('svg')).toBeNull();
  });

  it('falls back to the illustration when the photo fails to load', () => {
    const { container } = render(
      <MedicineImage name="Napa" dosageForm="tablet" strength="500mg" manufacturer="Example" image="https://cdn.example.com/broken.jpg" />,
    );
    fireEvent.error(container.querySelector('img') as HTMLImageElement);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('img').tagName.toLowerCase()).toBe('svg');
  });
});

const product: Product = {
  id: 'p1',
  name: 'Napa 500mg',
  slug: 'napa-500mg',
  genericName: 'Paracetamol',
  brand: 'Napa',
  manufacturer: 'Example Pharma Ltd',
  categoryId: 'c1',
  dosageForm: DosageForm.TABLET,
  strength: '500mg',
  packSize: '10 tablets/strip',
  price: 18,
  image: '/images/products/napa-500.jpg',
  gallery: [],
  shortDescription: '',
  description: '',
  indications: '',
  dosageInstructions: '',
  sideEffects: '',
  warnings: '',
  storageInfo: '',
  stockQty: 10,
  isPrescriptionRequired: false,
  isFeatured: false,
  isActive: true,
  tags: [],
  createdAt: '',
  updatedAt: '',
};

describe('ProductGallery', () => {
  it('offers three views with accessible thumbnails', () => {
    render(<ProductGallery product={product} />);
    const thumbs = screen.getAllByRole('button');
    expect(thumbs).toHaveLength(3);
    expect(thumbs[0].getAttribute('aria-label')).toBe('Show front view of Napa 500mg');
    expect(thumbs[1].getAttribute('aria-label')).toBe('Show blister view of Napa 500mg');
    expect(thumbs[2].getAttribute('aria-label')).toBe('Show back view of Napa 500mg');
    expect(thumbs[0].getAttribute('aria-pressed')).toBe('true');
    // thumbnails are decorative (the button carries the name); only the main image is a named img
    expect(screen.getAllByRole('img')).toHaveLength(1);
  });

  it('switches the main image on click and with arrow keys', () => {
    const { container } = render(<ProductGallery product={product} />);
    const [front, open, side] = screen.getAllByRole('button');
    fireEvent.click(open);
    expect(open.getAttribute('aria-pressed')).toBe('true');
    expect(front.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('blister view');

    fireEvent.keyDown(open, { key: 'ArrowRight' });
    expect(side.getAttribute('aria-pressed')).toBe('true');
    expect(document.activeElement).toBe(side);
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('back view');
    expect(container.textContent).toContain('Manufactured by');

    fireEvent.keyDown(side, { key: 'ArrowRight' });
    expect(front.getAttribute('aria-pressed')).toBe('true');
  });

  it('announces the current image politely', () => {
    render(<ProductGallery product={product} />);
    expect(screen.getByRole('status').textContent).toContain('image 1 of 3');
  });

  it('uses real photographs instead of illustrations when product has absolute URLs', () => {
    const { container } = render(
      <ProductGallery
        product={{ ...product, image: 'https://cdn.example.com/a.jpg', gallery: ['https://cdn.example.com/b.jpg'] }}
      />,
    );
    expect(screen.getAllByRole('button')).toHaveLength(2);
    expect(screen.getAllByRole('button')[1].getAttribute('aria-label')).toBe('Show photo 2 of Napa 500mg');
    expect(container.querySelector('svg')).toBeNull();
  });
});

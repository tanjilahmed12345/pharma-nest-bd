import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { DosageForm, type Category, type Product } from '@/types';
import type { ProductFormData, ProductFormInput } from '@/lib/validators';

const push = vi.fn();
const getCategories = vi.fn();
const getProductById = vi.fn();
const updateProduct = vi.fn();
const createProduct = vi.fn();

vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/services/admin', () => ({
  adminProductService: {
    getCategories: (...args: unknown[]) => getCategories(...args),
    getProductById: (...args: unknown[]) => getProductById(...args),
    updateProduct: (...args: unknown[]) => updateProduct(...args),
    createProduct: (...args: unknown[]) => createProduct(...args),
  },
}));

const { AdminProductForm } = await import('./admin-product-form');
const { AdminProductImagePreview } = await import('./admin-product-image-preview');

const categories: Category[] = [
  { id: 'cat-1', name: 'Pain relief', slug: 'pain-relief' } as Category,
];

const PHOTO = 'https://cdn.example.com/napa-front.jpg';
const GALLERY = ['https://cdn.example.com/napa-side.jpg', 'https://cdn.example.com/napa-back.jpg'];

const product: Product = {
  id: 'p1',
  name: 'Napa 500mg',
  slug: 'napa-500mg',
  genericName: 'Paracetamol',
  brand: 'Napa',
  manufacturer: 'Beximco',
  categoryId: 'cat-1',
  dosageForm: DosageForm.TABLET,
  strength: '500mg',
  packSize: '10 tablets/strip',
  price: 18,
  image: PHOTO,
  gallery: GALLERY,
  shortDescription: 'Pain and fever relief',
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
  tags: ['pain', 'fever'],
  createdAt: '',
  updatedAt: '',
};

/** Submits the form that owns `button`. happy-dom does not run implicit submit on button click. */
function submit(button: HTMLElement) {
  fireEvent.submit(button.closest('form') as HTMLFormElement);
}

beforeEach(() => {
  vi.clearAllMocks();
  getCategories.mockResolvedValue(categories);
  getProductById.mockResolvedValue(product);
  updateProduct.mockResolvedValue(product);
  createProduct.mockResolvedValue(product);
});

describe('AdminProductForm (edit)', () => {
  it('loads the product, and saving preserves the loaded image and gallery', async () => {
    render(<AdminProductForm productId="p1" />);

    const save = await screen.findByRole('button', { name: /update product/i });
    expect((screen.getByLabelText('Product Name') as HTMLInputElement).value).toBe('Napa 500mg');

    fireEvent.change(screen.getByLabelText('Price (BDT)'), { target: { value: '20' } });
    submit(save);

    await waitFor(() => expect(updateProduct).toHaveBeenCalledTimes(1));
    const [id, data] = updateProduct.mock.calls[0];
    expect(id).toBe('p1');
    expect(data).toMatchObject({ image: PHOTO, gallery: GALLERY, price: 20, name: 'Napa 500mg', tags: ['pain', 'fever'] });
    expect(createProduct).not.toHaveBeenCalled();
    await waitFor(() => expect(push).toHaveBeenCalledWith('/admin/products'));
  });

  it('keeps an illustration-only product on the placeholder path and an empty gallery', async () => {
    getProductById.mockResolvedValue({ ...product, image: '/images/products/placeholder.jpg', gallery: [] });
    render(<AdminProductForm productId="p1" />);
    submit(await screen.findByRole('button', { name: /update product/i }));

    await waitFor(() => expect(updateProduct).toHaveBeenCalledTimes(1));
    expect(updateProduct.mock.calls[0][1]).toMatchObject({ image: '/images/products/placeholder.jpg', gallery: [] });
  });

  it('shows the error and does not navigate when saving fails', async () => {
    updateProduct.mockRejectedValue(new Error('Disk full'));
    render(<AdminProductForm productId="p1" />);
    submit(await screen.findByRole('button', { name: /update product/i }));

    expect(await screen.findByText(/disk full|failed to save product/i)).not.toBeNull();
    expect(push).not.toHaveBeenCalled();
  });

  it('blocks saving invalid data (price 0) without calling the service', async () => {
    render(<AdminProductForm productId="p1" />);
    const save = await screen.findByRole('button', { name: /update product/i });
    fireEvent.change(screen.getByLabelText('Price (BDT)'), { target: { value: '0' } });
    submit(save);

    expect(await screen.findByText('Price must be positive')).not.toBeNull();
    expect(updateProduct).not.toHaveBeenCalled();
  });
});

function PreviewHarness({ dosageForm = 'syrup' }: { dosageForm?: string }) {
  const { control } = useForm<ProductFormInput, unknown, ProductFormData>({
    defaultValues: {
      name: 'Napa 500mg',
      genericName: 'Paracetamol',
      dosageForm: dosageForm as ProductFormInput['dosageForm'],
      strength: '500mg',
      manufacturer: 'Beximco',
      isPrescriptionRequired: true,
    },
  });
  return <AdminProductImagePreview control={control} />;
}

describe('AdminProductImagePreview', () => {
  it('renders the main pack image plus the other views inside a group described by the hint', () => {
    const { container } = render(<PreviewHarness />);

    expect(screen.getByRole('heading', { name: 'Product Image' })).not.toBeNull();
    const images = screen.getAllByRole('img');
    expect(images).toHaveLength(3);
    expect(images[0].getAttribute('aria-label')).toBe('Napa 500mg syrup pack (illustration)');
    expect(images[1].getAttribute('aria-label')).toContain('close-up view');
    expect(images[2].getAttribute('aria-label')).toContain('back view');

    const group = screen.getByRole('group', { name: 'Generated pack image preview' });
    const hintId = group.getAttribute('aria-describedby');
    expect(hintId).toBe('product-image-hint');
    expect(container.querySelector(`#${hintId}`)?.textContent).toMatch(/generated from the dosage form/i);
    for (const image of images) expect(group.contains(image)).toBe(true);
  });

  it('falls back to a placeholder name and the generic pack when the form is empty', () => {
    const Empty = () => {
      const { control } = useForm<ProductFormInput, unknown, ProductFormData>();
      return <AdminProductImagePreview control={control} />;
    };
    render(<Empty />);
    expect(screen.getAllByRole('img')[0].getAttribute('aria-label')).toBe('Product name pack (illustration)');
  });
});

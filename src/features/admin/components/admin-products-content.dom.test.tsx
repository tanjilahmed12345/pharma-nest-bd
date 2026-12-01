import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DosageForm, type Category, type Product } from '@/types';
import { useToastStore } from '@/store/toast.store';

const getProducts = vi.fn();
const getCategories = vi.fn();
const deleteProduct = vi.fn();

vi.mock('@/services/admin', () => ({
  adminProductService: {
    getProducts: (...a: unknown[]) => getProducts(...a),
    getCategories: (...a: unknown[]) => getCategories(...a),
    deleteProduct: (...a: unknown[]) => deleteProduct(...a),
    toggleProductActive: vi.fn(),
    toggleProductFeatured: vi.fn(),
  },
}));

const { AdminProductsContent } = await import('./admin-products-content');

function product(id: string, name: string, stockQty: number, over: Partial<Product> = {}): Product {
  return {
    id,
    name,
    slug: id,
    genericName: 'Paracetamol',
    brand: 'B',
    manufacturer: 'M',
    categoryId: 'cat-1',
    dosageForm: DosageForm.TABLET,
    strength: '500mg',
    packSize: '10',
    price: 20,
    image: '',
    gallery: [],
    shortDescription: '',
    description: '',
    indications: '',
    dosageInstructions: '',
    sideEffects: '',
    warnings: '',
    storageInfo: '',
    stockQty,
    isPrescriptionRequired: false,
    isFeatured: false,
    isActive: true,
    tags: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '',
    ...over,
  };
}

const categories = [{ id: 'cat-1', name: 'Pain relief' } as Category];

beforeEach(() => {
  vi.clearAllMocks();
  useToastStore.setState({ toasts: [] });
  getCategories.mockResolvedValue(categories);
});

describe('AdminProductsContent', () => {
  it('shows a loading status, then the rows with a low-stock badge', async () => {
    getProducts.mockResolvedValue({ data: [product('a', 'Napa', 500), product('b', 'Seclo', 5), product('c', 'Ace', 0)] });
    render(<AdminProductsContent />);
    expect(screen.getByRole('status').textContent).toContain('Loading products');

    await screen.findAllByText('Napa');
    // Table and card layouts both render (CSS hides one), so each badge appears twice.
    expect(screen.getAllByText('Low stock', { selector: 'span' }).length).toBe(2);
    expect(screen.getAllByText('Out of stock', { selector: 'span' }).length).toBe(2);
  });

  it('shows an error with Retry, and recovers', async () => {
    getProducts.mockRejectedValueOnce(new Error('boom'));
    getProducts.mockResolvedValue({ data: [product('a', 'Napa', 50)] });
    const user = userEvent.setup();
    render(<AdminProductsContent />);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not load products');
    expect(alert.textContent).not.toContain('boom');

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await screen.findAllByText('Napa');
  });

  it('shows an empty state with an Add Product CTA when the catalog is empty', async () => {
    getProducts.mockResolvedValue({ data: [] });
    render(<AdminProductsContent />);
    await screen.findByText('No products yet');
    const links = screen.getAllByRole('link', { name: /Add Product/ });
    expect(links.every((l) => l.getAttribute('href') === '/admin/products/new')).toBe(true);
  });

  it('filters by stock, and offers Clear filters when nothing matches', async () => {
    getProducts.mockResolvedValue({ data: [product('a', 'Napa', 500), product('b', 'Seclo', 5)] });
    const user = userEvent.setup();
    render(<AdminProductsContent />);
    await screen.findAllByText('Napa');

    await user.selectOptions(screen.getByLabelText('Filter by stock level'), 'low');
    expect(screen.queryAllByText('Napa').length).toBe(0);
    expect(screen.getAllByText('Seclo').length).toBeGreaterThan(0);

    await user.type(screen.getByLabelText('Search products'), 'zzz');
    await screen.findByText('No products match');
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect((await screen.findAllByText('Napa')).length).toBeGreaterThan(0);
  });

  it('paginates ten per page', async () => {
    getProducts.mockResolvedValue({
      data: Array.from({ length: 12 }, (_, i) => product(`p${i}`, `Item ${String(i).padStart(2, '0')}`, 100)),
    });
    const user = userEvent.setup();
    render(<AdminProductsContent />);
    await screen.findByText(/Showing 1-10 of 12/);
    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    expect(screen.getByText(/Showing 11-12 of 12/)).toBeTruthy();
  });

  it('asks before deleting, deletes only on confirm, and toasts', async () => {
    getProducts.mockResolvedValue({ data: [product('a', 'Napa', 500)] });
    deleteProduct.mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<AdminProductsContent />);
    await screen.findAllByText('Napa');

    const trigger = screen.getAllByRole('button', { name: 'Delete Napa' })[0];
    await user.click(trigger);
    const dialog = screen.getByRole('alertdialog', { name: 'Delete this product?' });
    expect(deleteProduct).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Delete product' }));
    await waitFor(() => expect(deleteProduct).toHaveBeenCalledWith('a'));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(useToastStore.getState().toasts.some((t) => t.type === 'success' && t.message.includes('Napa'))).toBe(true);
  });

  it('keeps the dialog open and toasts an error when delete fails', async () => {
    getProducts.mockResolvedValue({ data: [product('a', 'Napa', 500)] });
    deleteProduct.mockRejectedValue(new Error('db down'));
    const user = userEvent.setup();
    render(<AdminProductsContent />);
    await screen.findAllByText('Napa');

    await user.click(screen.getAllByRole('button', { name: 'Delete Napa' })[0]);
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete product' }));

    await waitFor(() => expect(useToastStore.getState().toasts.some((t) => t.type === 'error')).toBe(true));
    expect(useToastStore.getState().toasts.every((t) => !t.message.includes('db down'))).toBe(true);
    expect(screen.getByRole('alertdialog')).toBeTruthy();
  });

  it('does not delete when the dialog is cancelled', async () => {
    getProducts.mockResolvedValue({ data: [product('a', 'Napa', 500)] });
    const user = userEvent.setup();
    render(<AdminProductsContent />);
    await screen.findAllByText('Napa');
    await user.click(screen.getAllByRole('button', { name: 'Delete Napa' })[0]);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(deleteProduct).not.toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});

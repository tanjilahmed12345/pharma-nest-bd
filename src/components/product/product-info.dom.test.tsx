import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { ProductInfo } from '@/components/product/product-info';
import { useDeliveryStore } from '@/store/delivery.store';
import type { Product } from '@/types';

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p1',
    name: 'Napa',
    slug: 'napa',
    genericName: 'Paracetamol',
    brand: 'Napa',
    manufacturer: 'Beximco',
    categoryId: 'c1',
    dosageForm: 'tablet',
    strength: '500mg',
    packSize: '10 tablets/strip',
    price: 30,
    image: '',
    gallery: [],
    shortDescription: '',
    stockQty: 100,
    isPrescriptionRequired: false,
    isActive: true,
    ...overrides,
  } as Product;
}

// Node's experimental localStorage shadows happy-dom's here, so use an explicit in-memory one.
function installMemoryStorage() {
  const mem = new Map<string, string>();
  const fake = {
    getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
    setItem: (k: string, v: string) => void mem.set(k, String(v)),
    removeItem: (k: string) => void mem.delete(k),
    clear: () => mem.clear(),
  };
  Object.defineProperty(window, 'localStorage', { value: fake, configurable: true });
}

beforeEach(() => {
  installMemoryStorage();
  useDeliveryStore.setState({ district: null, isLoaded: false });
});

describe('ProductInfo pack selector', () => {
  it('shows strip and box options with the per-tablet price', () => {
    render(<ProductInfo product={makeProduct()} />);
    expect(screen.getByRole('radio', { name: /1 strip/ })).toBeTruthy();
    expect(screen.getByRole('radio', { name: /1 box \(10 strips\)/ })).toBeTruthy();
    // 30 / 10 tablets
    expect(screen.getByTestId('per-unit-price').textContent).toContain('৳3.00');
    expect(screen.getByTestId('per-unit-price').textContent).toContain('per tablet');
  });

  it('adds one strip by default', () => {
    const onAdd = vi.fn();
    render(<ProductInfo product={makeProduct()} onAddToCart={onAdd} />);
    fireEvent.click(screen.getByRole('button', { name: /add to cart/i }));
    expect(onAdd).toHaveBeenCalledWith('p1', 1);
  });

  it('adds N strips as one cart quantity when a box is chosen, and multiplies by the stepper', () => {
    const onAdd = vi.fn();
    render(<ProductInfo product={makeProduct()} onAddToCart={onAdd} />);
    fireEvent.click(screen.getByRole('radio', { name: /1 box/ }));
    expect(screen.getByRole('radio', { name: /1 box/ }).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /add to cart/i }));
    expect(onAdd).toHaveBeenLastCalledWith('p1', 10);

    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity' }));
    expect(screen.getByTestId('cart-qty-hint').textContent).toContain('20');
    fireEvent.click(screen.getByRole('button', { name: /add to cart/i }));
    expect(onAdd).toHaveBeenLastCalledWith('p1', 20);
  });

  it('disables the box when stock cannot cover it and caps the stepper by stock', () => {
    const onAdd = vi.fn();
    render(<ProductInfo product={makeProduct({ stockQty: 25 })} onAddToCart={onAdd} />);
    fireEvent.click(screen.getByRole('radio', { name: /1 box/ }));
    // 25 strips in stock gives at most 2 boxes
    const inc = screen.getByRole('button', { name: 'Increase quantity' });
    fireEvent.click(inc);
    fireEvent.click(inc);
    fireEvent.click(screen.getByRole('button', { name: /add to cart/i }));
    expect(onAdd).toHaveBeenLastCalledWith('p1', 20);

    const lowStock = render(<ProductInfo product={makeProduct({ stockQty: 5 })} />);
    const box = within(lowStock.container).getByRole('radio', { name: /1 box/ }) as HTMLButtonElement;
    expect(box.disabled).toBe(true);
  });

  it('falls back to the plain stepper for products without strips', () => {
    const onAdd = vi.fn();
    render(<ProductInfo product={makeProduct({ packSize: '60ml bottle', price: 90 })} onAddToCart={onAdd} />);
    expect(screen.queryByRole('radio')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity' }));
    fireEvent.click(screen.getByRole('button', { name: /add to cart/i }));
    expect(onAdd).toHaveBeenCalledWith('p1', 2);
  });

  it('shows the Rx banner with an upload link only for prescription products', () => {
    const { unmount } = render(<ProductInfo product={makeProduct({ isPrescriptionRequired: true })} />);
    const link = screen.getByRole('link', { name: /upload prescription/i });
    expect(link.getAttribute('href')).toBe('/upload-prescription');
    expect(screen.getByText(/cannot place the order without one/i)).toBeTruthy();
    unmount();

    render(<ProductInfo product={makeProduct()} />);
    expect(screen.queryByRole('link', { name: /upload prescription/i })).toBeNull();
  });
});

describe('Delivery chip on the PDP', () => {
  it('asks for a district, then shows the chosen district with fee and ETA and persists it', () => {
    render(<ProductInfo product={makeProduct()} />);
    fireEvent.click(screen.getByRole('button', { name: /choose delivery district/i }));
    fireEvent.change(screen.getByLabelText('Search district'), { target: { value: 'gazi' } });
    fireEvent.click(screen.getByRole('button', { name: /Gazipur/ }));

    expect(screen.getByRole('button', { name: /Deliver to: Gazipur/ })).toBeTruthy();
    const quote = screen.getByTestId('delivery-quote').textContent ?? '';
    expect(quote).toContain('৳80.00');
    expect(quote).toContain('1-2 days');
    expect(JSON.parse(window.localStorage.getItem('pharma_delivery_district')!)).toBe('Gazipur');
  });

  it('restores a saved district and ignores a corrupt or unknown stored value', () => {
    window.localStorage.setItem('pharma_delivery_district', JSON.stringify('Sylhet'));
    const first = render(<ProductInfo product={makeProduct()} />);
    expect(screen.getByTestId('delivery-quote').textContent).toContain('৳120.00');
    first.unmount();

    useDeliveryStore.setState({ district: null, isLoaded: false });
    window.localStorage.setItem('pharma_delivery_district', '{not json');
    render(<ProductInfo product={makeProduct()} />);
    expect(screen.queryByTestId('delivery-quote')).toBeNull();
  });
});

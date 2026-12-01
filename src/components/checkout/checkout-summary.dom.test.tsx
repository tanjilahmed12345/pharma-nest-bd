import { useMemo, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CheckoutSummary } from '@/components/checkout/checkout-summary';
import { withTotals } from '@/lib/order-preview';
import type { OrderPreview } from '@/types';

const base = {
  items: [
    { productId: 'a', productName: 'A', price: 650, discountPrice: 600, quantity: 1 },
  ],
  itemCount: 1,
  hasPrescriptionItems: false,
  warnings: [],
} as unknown as OrderPreview;

/** Mirrors how useCheckout derives the preview: coupon state + shared computeTotals. */
function Harness({ district }: { district?: string }) {
  const [coupon, setCoupon] = useState('');
  const preview = useMemo(() => withTotals(base, { couponCode: coupon, district }), [coupon, district]);
  return <CheckoutSummary preview={preview} showCouponInput onCouponApply={setCoupon} onCouponRemove={() => setCoupon('')} />;
}

function total() {
  return screen.getByText('Total').nextElementSibling!.textContent;
}

describe('CheckoutSummary with coupons', () => {
  it('applying a valid coupon reduces the total, and removing it restores it', () => {
    render(<Harness />);
    expect(total()).toBe('৳600.00');

    fireEvent.change(screen.getByPlaceholderText('Enter coupon code'), { target: { value: 'welcome50' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    expect(total()).toBe('৳550.00');
    expect(screen.getByText(/Coupon \(WELCOME50\)/)).toBeTruthy();
    expect(screen.getByText('-৳50.00')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Remove coupon' }));
    expect(total()).toBe('৳600.00');
  });

  it('rejects an unknown coupon without changing the total', () => {
    render(<Harness />);
    fireEvent.change(screen.getByPlaceholderText('Enter coupon code'), { target: { value: 'nope' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByText('Invalid coupon code')).toBeTruthy();
    expect(total()).toBe('৳600.00');
  });

  it('shows product savings as "You save", not as a deduction from the total', () => {
    render(<Harness />);
    expect(screen.getByTestId('you-save').textContent).toContain('৳50.00');
    expect(total()).toBe('৳600.00');
  });

  it('shows the district delivery fee and ETA in the total', () => {
    render(<Harness district="Sylhet" />);
    // 600 is above the free-delivery threshold so delivery is Free; the ETA still shows.
    expect(screen.getByTestId('delivery-eta').textContent).toContain('Sylhet');
    expect(screen.getByTestId('delivery-eta').textContent).toContain('2-4 days');
    expect(screen.getByText('Free')).toBeTruthy();
  });
});

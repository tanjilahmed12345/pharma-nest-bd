import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { PaymentMethod } from '@/types';
import type { Address, OrderPreview } from '@/types';
import { LocaleProvider } from '@/lib/i18n/locale-context';
import type { Locale } from '@/lib/i18n/translations';
import { computeTotals } from '@/lib/pricing';
import { withTotals } from '@/lib/order-preview';
import { MERCHANT_INFO } from '@/lib/constants';
import { CheckoutSummary } from '@/components/checkout/checkout-summary';
import { CartSummary } from '@/components/cart/cart-summary';
import { PaymentInstructionsCard } from '@/components/checkout/payment-instructions-card';
import { AddressCard } from '@/components/checkout/address-card';
import { AddressSelector } from '@/components/checkout/address-selector';
import { CheckoutSteps } from '@/components/checkout/checkout-steps';

const BANGLA_DIGIT = /[০-৯]/;
const BANGLA_SCRIPT = /[ঀ-৿]/;

function inLocale(locale: Locale, ui: React.ReactNode) {
  return render(<LocaleProvider locale={locale}>{ui}</LocaleProvider>);
}

const preview = withTotals(
  {
    items: [{ productId: 'a', productName: 'Napa 500mg', price: 650, discountPrice: 600, quantity: 2 }],
    itemCount: 2,
    hasPrescriptionItems: false,
    warnings: [],
  } as unknown as OrderPreview,
  { district: 'Dhaka' },
);

describe('checkout summary in Bangla', () => {
  it('shows Bangla labels and Bangla digits for counts and amounts', () => {
    const { container } = inLocale('bn', <CheckoutSummary preview={preview} />);
    expect(screen.getByText('অর্ডার সারসংক্ষেপ')).toBeTruthy();
    expect(screen.getByText('পণ্য (২টি)')).toBeTruthy();
    expect(screen.getByText('ডেলিভারি')).toBeTruthy();
    expect(screen.getByText('মোট').nextElementSibling!.textContent).toBe("৳১২০০.০০");
    // 2 x 600 = 1200 subtotal, free delivery above the threshold: total ৳১২০০.০০
    expect(container.textContent).toContain('৳১২০০.০০');
    expect(container.textContent).not.toMatch(/\d/);
  });

  it('still renders English for the en locale', () => {
    inLocale('en', <CheckoutSummary preview={preview} />);
    expect(screen.getByText('Order Summary')).toBeTruthy();
    expect(screen.getByText('Items (2)')).toBeTruthy();
  });
});

describe('cart summary in Bangla', () => {
  const totals = computeTotals({ lines: [{ price: 120, discountPrice: 100, quantity: 3 }] });

  it('shows Bangla labels, digits, the free-delivery nudge and the checkout button', () => {
    const { container } = inLocale('bn', <CartSummary totals={totals} itemCount={3} onCheckout={() => {}} />);
    expect(screen.getByText('উপমোট (৩টি পণ্য)')).toBeTruthy();
    expect(screen.getByText('মোট')).toBeTruthy();
    expect(screen.getByRole('button', { name: /চেকআউটে যান/ })).toBeTruthy();
    expect(screen.getByTestId('you-save').textContent).toMatch(/আপনার সাশ্রয়\s*৳[০-৯]/);
    expect(container.textContent).toMatch(BANGLA_DIGIT);
    expect(container.textContent).not.toMatch(/\d/);
  });
});

describe('payment instructions in Bangla', () => {
  it.each([
    [PaymentMethod.BKASH, 'bKash অ্যাপ খুলুন অথবা *247# ডায়াল করুন', 'আপনার bKash পিন দিন'],
    [PaymentMethod.NAGAD, 'Nagad অ্যাপ খুলুন অথবা *167# ডায়াল করুন', 'আপনার পিন দিয়ে নিশ্চিত করুন'],
    [PaymentMethod.ROCKET, '*322# ডায়াল করুন', 'আপনার Rocket পিন দিন'],
  ])('%s steps are Bangla, numbered in Bangla digits, with the merchant number left dialable', (method, open, pin) => {
    const { container } = inLocale('bn', <PaymentInstructionsCard method={method} />);
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items).toHaveLength(7);
    expect(items[0].textContent).toBe(`১.${open}`);
    expect(items[4].textContent).toBe(`৫.${pin}`);
    expect(items[6].textContent).toBe('৭.নিচে ট্রানজেকশন আইডি দিন');

    const number = MERCHANT_INFO[method as keyof typeof MERCHANT_INFO].merchantNumber;
    expect(items[2].textContent).toBe(`৩.মার্চেন্ট নম্বর দিন: ${number}`);
    expect(screen.getByText('পেমেন্টের নির্দেশনা - PharmaNest BD')).toBeTruthy();
    expect(screen.getByText(number)).toBeTruthy();
    for (const li of items) expect(li.textContent).toMatch(BANGLA_SCRIPT);
    expect(container.textContent).not.toMatch(/Open|Enter|Select|Dial the|Note the/);
  });

  it('cash on delivery explains itself in Bangla', () => {
    inLocale('bn', <PaymentInstructionsCard method={PaymentMethod.COD} />);
    expect(screen.getByText('ক্যাশ অন ডেলিভারি')).toBeTruthy();
    expect(screen.getByText(/নগদ টাকায় মূল্য পরিশোধ করুন/)).toBeTruthy();
  });

  it('keeps the English steps in en', () => {
    inLocale('en', <PaymentInstructionsCard method={PaymentMethod.BKASH} />);
    expect(screen.getByText('Open bKash app or dial *247#')).toBeTruthy();
    expect(screen.getByText('Payment Instructions - PharmaNest BD')).toBeTruthy();
  });

  it('keeps an English copy of the steps for code without a locale', () => {
    expect(MERCHANT_INFO.nagad.instructions[2]).toBe('Enter Merchant Number: 01863812345');
    expect(MERCHANT_INFO.rocket.instructions).toHaveLength(7);
  });
});

describe('address card and selector in Bangla', () => {
  const address: Address = {
    id: 'a1',
    userId: 'u1',
    fullName: 'Rahim Uddin',
    phone: '01712345678',
    division: 'Dhaka',
    district: 'Dhaka',
    upazila: 'Dhanmondi',
    postcode: '1209',
    area: 'Dhanmondi',
    addressLine: 'Road 27',
    houseFlat: 'House 42',
    deliveryNote: 'Call at the gate',
    isDefault: true,
    createdAt: '',
    updatedAt: '',
  };

  it('translates the badge, note, actions, and shows phone and postcode in Bangla digits', () => {
    const { container } = inLocale('bn', <AddressCard address={address} onEdit={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByText('ডিফল্ট')).toBeTruthy();
    expect(screen.getByText('নোট: Call at the gate')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'সম্পাদনা' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'মুছুন' })).toBeTruthy();
    expect(container.textContent).toContain('০১৭১২৩৪৫৬৭৮');
    expect(container.textContent).toContain('- ১২০৯');
    expect(container.textContent).not.toContain('01712345678');
  });

  it('selector empty state and add buttons are Bangla', () => {
    const { unmount } = inLocale('bn', <AddressSelector addresses={[]} selectedId={null} onSelect={vi.fn()} onAddNew={vi.fn()} />);
    expect(screen.getByText('কোনো সংরক্ষিত ঠিকানা নেই')).toBeTruthy();
    expect(screen.getByRole('button', { name: /ঠিকানা যোগ করুন/ })).toBeTruthy();
    unmount();

    inLocale('bn', <AddressSelector addresses={[address]} selectedId="a1" onSelect={vi.fn()} onAddNew={vi.fn()} />);
    expect(screen.getByRole('button', { name: /নতুন ঠিকানা যোগ করুন/ })).toBeTruthy();
  });
});

describe('checkout steps in Bangla', () => {
  it('maps step ids to Bangla labels and numbers them in Bangla digits', () => {
    const { container } = inLocale(
      'bn',
      <CheckoutSteps steps={[{ id: 'address' }, { id: 'prescription' }, { id: 'payment' }, { id: 'review' }]} currentStep="payment" />,
    );
    for (const label of ['ঠিকানা', 'প্রেসক্রিপশন', 'পেমেন্ট', 'রিভিউ']) expect(screen.getByText(label)).toBeTruthy();
    expect(container.textContent).toContain('৪');
  });
});

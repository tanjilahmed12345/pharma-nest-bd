import { describe, expect, it } from 'vitest';
import { MAX_WHATSAPP_LINES, buildCartWhatsAppMessage, buildWhatsAppUrl } from '@/lib/whatsapp';

const lines = [
  { name: 'Napa', strength: '500mg', quantity: 2, unitPrice: 10 },
  { name: 'Digital Glucometer', strength: 'N/A', quantity: 1, unitPrice: 1200.5 },
];

describe('buildCartWhatsAppMessage', () => {
  it('lists items with quantity, the total and the district', () => {
    const msg = buildCartWhatsAppMessage({ lines, total: 1280.5, district: 'Sylhet', deliveryCharge: 60 });
    expect(msg).toContain('1. Napa 500mg x 2 = ৳20.00');
    expect(msg).toContain('2. Digital Glucometer x 1 = ৳1200.50');
    expect(msg).toContain('Delivery: ৳60.00');
    expect(msg).toContain('Total: ৳1280.50');
    expect(msg).toContain('Deliver to: Sylhet');
  });

  it('does not repeat the strength when the product name already contains it', () => {
    const msg = buildCartWhatsAppMessage({ lines: [{ name: 'Napa 500mg', strength: '500mg', quantity: 1, unitPrice: 15 }], total: 15 });
    expect(msg).toContain('1. Napa 500mg x 1 = ৳15.00');
    expect(msg).not.toContain('500mg 500mg');
  });

  it('omits the district when none is chosen and shows Free delivery', () => {
    const msg = buildCartWhatsAppMessage({ lines, total: 10, district: null, deliveryCharge: 0 });
    expect(msg).not.toContain('Deliver to');
    expect(msg).toContain('Delivery: Free');
  });

  it('mentions the coupon and prescription items', () => {
    const msg = buildCartWhatsAppMessage({ lines, total: 10, couponCode: 'PHARMA10', hasPrescriptionItems: true });
    expect(msg).toContain('Coupon: PHARMA10');
    expect(msg).toContain('prescription');
  });

  it('summarises long carts instead of overflowing the link', () => {
    const many = Array.from({ length: MAX_WHATSAPP_LINES + 3 }, (_, i) => ({ name: `Item${i}`, quantity: 1, unitPrice: 1 }));
    const msg = buildCartWhatsAppMessage({ lines: many, total: 1 });
    expect(msg).toContain('...and 3 more items');
    expect(msg).not.toContain(`Item${MAX_WHATSAPP_LINES}`);
  });
});

describe('buildWhatsAppUrl', () => {
  it('url-encodes the whole message exactly once and round-trips', () => {
    const message = buildCartWhatsAppMessage({ lines, total: 1280.5, district: 'Cox\'s Bazar & more', deliveryCharge: 60 });
    const url = buildWhatsAppUrl('+880 963-812-3456', message);
    expect(url.startsWith('https://wa.me/8809638123456?text=')).toBe(true);
    const text = url.split('?text=')[1];
    expect(text).not.toMatch(/[\s\n&]/);
    expect(text).toContain('%0A');
    expect(text).toContain('%E0%A7%B3'); // the taka sign
    expect(text).not.toContain('%25'); // not double-encoded
    expect(decodeURIComponent(text)).toBe(message);
  });
});

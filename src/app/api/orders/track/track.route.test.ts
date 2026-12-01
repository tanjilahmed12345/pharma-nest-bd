import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ order: { findUnique: vi.fn() } }));
vi.mock('@/lib/db', () => ({ prisma: db }));

import { GET } from '@/app/api/orders/track/route';
import { trackRateLimiter } from '@/lib/server/limiters';

const ORDER = {
  orderNumber: 'PN-0123456789ABC',
  orderStatus: 'processing',
  createdAt: new Date('2026-12-01T10:00:00Z'),
  items: [{ productName: 'Napa 500mg', quantity: 2 }],
  statusTimeline: [{ status: 'processing', timestamp: new Date('2026-12-01T11:00:00Z') }],
  shippingAddress: { phone: '01712345678' },
};

function track(query: Record<string, string>, ip = '203.0.113.7') {
  const url = new URL('http://localhost/api/orders/track');
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
  return GET(new NextRequest(url, { headers: { 'x-forwarded-for': ip } }));
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  trackRateLimiter.reset();
  db.order.findUnique.mockResolvedValue(ORDER);
});

describe('GET /api/orders/track', () => {
  it('requires both order number and phone', async () => {
    expect((await track({ orderNumber: ORDER.orderNumber })).status).toBe(400);
    expect((await track({ phone: '01712345678' })).status).toBe(400);
    expect(db.order.findUnique).not.toHaveBeenCalled();
  });

  it('returns 404 for a wrong phone, identical to an unknown order', async () => {
    const wrong = await track({ orderNumber: ORDER.orderNumber, phone: '01999999999' });
    db.order.findUnique.mockResolvedValue(null);
    const unknown = await track({ orderNumber: 'PN-DOESNOTEXIST1', phone: '01712345678' });
    expect(wrong.status).toBe(404);
    expect(unknown.status).toBe(404);
    expect(await wrong.json()).toEqual(await unknown.json());
  });

  it('does not query for malformed order numbers', async () => {
    const res = await track({ orderNumber: "PN-1' OR '1'='1", phone: '01712345678' });
    expect(res.status).toBe(404);
    expect(db.order.findUnique).not.toHaveBeenCalled();
  });

  it.each(['01712345678', '+8801712345678', '880 1712-345678'])('matches the phone in format %s', async (phone) => {
    const res = await track({ orderNumber: ORDER.orderNumber.toLowerCase(), phone });
    expect(res.status).toBe(200);
  });

  it('returns a minimal view with no internal ids, prices or phone', async () => {
    db.order.findUnique.mockResolvedValue({
      ...ORDER,
      id: 'cuid-internal',
      total: 999,
      items: [{ productName: 'Napa 500mg', quantity: 2, price: 100, id: 'item-internal' }],
    });
    const res = await track({ orderNumber: ORDER.orderNumber, phone: '01712345678' });
    const text = JSON.stringify(await res.json());
    expect(text).toContain('Napa 500mg');
    expect(text).toContain('processing');
    // The mocked row carries extras; the route must not forward them.
    for (const leaked of ['cuid-internal', 'item-internal', '"price"', '"total"', '01712345678', '"id"', 'shippingAddress']) {
      expect(text).not.toContain(leaked);
    }
    // And the query itself only selects the minimal fields.
    const select = db.order.findUnique.mock.calls[0][0].select;
    expect(select.id).toBeUndefined();
    expect(select.total).toBeUndefined();
    expect(select.items.select).toEqual({ productName: true, quantity: true });
  });

  it('rate limits per IP', async () => {
    for (let i = 0; i < 15; i++) {
      expect((await track({ orderNumber: ORDER.orderNumber, phone: '01000000000' }, '198.51.100.1')).status).toBe(404);
    }
    const blocked = await track({ orderNumber: ORDER.orderNumber, phone: '01712345678' }, '198.51.100.1');
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('Retry-After')).toBeTruthy();
    // another IP is unaffected
    expect((await track({ orderNumber: ORDER.orderNumber, phone: '01712345678' }, '198.51.100.2')).status).toBe(200);
  });
});

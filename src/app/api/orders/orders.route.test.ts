import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  $transaction: vi.fn(),
  address: { findFirst: vi.fn() },
  product: { findMany: vi.fn(), updateMany: vi.fn() },
  prescription: { findFirst: vi.fn() },
  storeSetting: { findFirst: vi.fn() },
  order: { create: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), count: vi.fn() },
  cartItem: { deleteMany: vi.fn() },
}));
const auth = vi.hoisted(() => ({ requireAuth: vi.fn(), requireAdmin: vi.fn() }));

vi.mock('@/lib/db', () => ({ prisma: db }));
vi.mock('@/lib/auth', () => auth);

import { GET as getOrder } from '@/app/api/orders/[id]/route';
import { POST } from '@/app/api/orders/route';

const USER = { id: 'user-1', role: 'customer' };

function product(overrides: Record<string, unknown> = {}) {
  return {
    id: 'p1',
    name: 'Napa 500mg',
    genericName: 'Paracetamol',
    manufacturer: 'Beximco',
    strength: '500mg',
    packSize: '10 tablets',
    price: 100,
    discountPrice: null,
    image: '',
    stockQty: 50,
    isActive: true,
    isPrescriptionRequired: false,
    ...overrides,
  };
}

function post(body: unknown) {
  return POST(
    new Request('http://localhost/api/orders', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
}

const validBody = {
  items: [{ productId: 'p1', quantity: 2 }],
  shippingAddressId: 'addr-1',
  paymentMethod: 'cod',
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  auth.requireAuth.mockResolvedValue(USER);
  db.$transaction.mockImplementation((fn: (tx: typeof db) => unknown) => fn(db));
  db.address.findFirst.mockResolvedValue({ id: 'addr-1' });
  db.product.findMany.mockResolvedValue([product()]);
  db.product.updateMany.mockResolvedValue({ count: 1 });
  db.storeSetting.findFirst.mockResolvedValue(null);
  db.order.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: 'o1', ...data }));
  db.cartItem.deleteMany.mockResolvedValue({ count: 0 });
});

describe('POST /api/orders', () => {
  it('requires login', async () => {
    auth.requireAuth.mockRejectedValue(new Error('Unauthorized'));
    expect((await post(validBody)).status).toBe(401);
  });

  it('ignores client prices, names, flags and totals and uses database values', async () => {
    const res = await post({
      ...validBody,
      subtotal: 1,
      deliveryCharge: 0,
      discount: 999,
      total: 1,
      items: [
        {
          productId: 'p1',
          quantity: 2,
          price: 1,
          discountPrice: 0.5,
          productName: 'hacked',
          isPrescriptionRequired: false,
        },
      ],
    });
    expect(res.status).toBe(201);

    const { data } = db.order.create.mock.calls[0][0];
    expect(data).toMatchObject({
      userId: USER.id,
      subtotal: 200,
      deliveryCharge: 60,
      discount: 0,
      total: 260,
      orderStatus: 'pending',
      paymentStatus: 'cod_pending',
      prescriptionId: null,
    });
    expect(data.items.create[0]).toMatchObject({ productName: 'Napa 500mg', price: 100, quantity: 2 });
    expect(data.orderNumber).toMatch(/^PN-[0-9A-Z]{13}$/);
    expect(db.cartItem.deleteMany).toHaveBeenCalledWith({ where: { userId: USER.id } });
  });

  it('uses StoreSetting delivery rules when present', async () => {
    db.storeSetting.findFirst.mockResolvedValue({ deliveryCharge: 80, freeDeliveryThreshold: 150 });
    await post(validBody); // subtotal 200 >= 150 -> free delivery
    expect(db.order.create.mock.calls[0][0].data).toMatchObject({ deliveryCharge: 0, total: 200 });
  });

  it('validates the coupon on the server', async () => {
    db.product.findMany.mockResolvedValue([product({ price: 250 })]);
    const ok = await post({ ...validBody, items: [{ productId: 'p1', quantity: 2 }], couponCode: 'welcome50' });
    expect(ok.status).toBe(201);
    expect(db.order.create.mock.calls[0][0].data).toMatchObject({ discount: 50, total: 450, couponCode: 'WELCOME50' });

    db.order.create.mockClear();
    const bad = await post({ ...validBody, couponCode: 'FREEMONEY' });
    expect(bad.status).toBe(400);
    expect(db.order.create).not.toHaveBeenCalled();
  });

  it('decrements stock atomically with a guarded updateMany', async () => {
    await post(validBody);
    expect(db.product.updateMany).toHaveBeenCalledWith({
      where: { id: 'p1', isActive: true, stockQty: { gte: 2 } },
      data: { stockQty: { decrement: 2 } },
    });
  });

  it('returns 409 out of stock when the guarded decrement matches nothing, and creates no order', async () => {
    db.product.updateMany.mockResolvedValue({ count: 0 });
    const res = await post(validBody);
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/out of stock/i);
    expect(db.order.create).not.toHaveBeenCalled();
    expect(db.cartItem.deleteMany).not.toHaveBeenCalled();
  });

  it.each([0, -3, 101, 2.5, '2', null])('rejects quantity %s with 400', async (quantity) => {
    const res = await post({ ...validBody, items: [{ productId: 'p1', quantity }] });
    expect(res.status).toBe(400);
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('accepts the quantity bounds 1 and 100, and rejects duplicate lines that sum above 100', async () => {
    expect((await post({ ...validBody, items: [{ productId: 'p1', quantity: 1 }] })).status).toBe(201);
    expect((await post({ ...validBody, items: [{ productId: 'p1', quantity: 100 }] })).status).toBe(201);
    const res = await post({
      ...validBody,
      items: [
        { productId: 'p1', quantity: 60 },
        { productId: 'p1', quantity: 60 },
      ],
    });
    expect(res.status).toBe(400);
  });

  it('rejects malformed JSON and missing fields', async () => {
    expect((await post('{nope')).status).toBe(400);
    expect((await post({ items: [], shippingAddressId: 'a', paymentMethod: 'cod' })).status).toBe(400);
    expect((await post({ ...validBody, paymentMethod: 'cash' })).status).toBe(400);
  });

  it('rejects a shipping address that is not the buyer’s', async () => {
    db.address.findFirst.mockResolvedValue(null);
    const res = await post(validBody);
    expect(res.status).toBe(400);
    expect(db.address.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'addr-1', userId: USER.id } }),
    );
    expect(db.product.updateMany).not.toHaveBeenCalled();
    expect(db.order.create).not.toHaveBeenCalled();
  });

  it('rejects unknown or inactive products', async () => {
    db.product.findMany.mockResolvedValue([]);
    expect((await post(validBody)).status).toBe(400);
    db.product.findMany.mockResolvedValue([product({ isActive: false })]);
    expect((await post(validBody)).status).toBe(400);
  });

  describe('prescription products', () => {
    beforeEach(() => {
      db.product.findMany.mockResolvedValue([product({ isPrescriptionRequired: true })]);
    });

    it('takes the Rx flag from the database: a client claiming false is still gated', async () => {
      const res = await post({
        ...validBody,
        items: [{ productId: 'p1', quantity: 1, isPrescriptionRequired: false }],
      });
      expect(res.status).toBe(400);
      expect(db.order.create).not.toHaveBeenCalled();
      expect(db.product.updateMany).not.toHaveBeenCalled();
    });

    it('rejects a prescription that is not owned by the buyer', async () => {
      db.prescription.findFirst.mockResolvedValue(null);
      const res = await post({ ...validBody, prescriptionId: 'rx-victim' });
      expect(res.status).toBe(400);
      expect(db.prescription.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'rx-victim', userId: USER.id } }),
      );
    });

    it.each(['pending', 'rejected', 'needs_clarification'])('rejects a %s prescription', async (status) => {
      db.prescription.findFirst.mockResolvedValue({ id: 'rx1', status });
      expect((await post({ ...validBody, prescriptionId: 'rx1' })).status).toBe(400);
      expect(db.order.create).not.toHaveBeenCalled();
    });

    it('accepts an approved owned prescription and routes the order to pharmacist review', async () => {
      db.prescription.findFirst.mockResolvedValue({ id: 'rx1', status: 'approved' });
      const res = await post({ ...validBody, prescriptionId: 'rx1' });
      expect(res.status).toBe(201);
      expect(db.order.create.mock.calls[0][0].data).toMatchObject({
        orderStatus: 'prescription_review_pending',
        prescriptionId: 'rx1',
      });
      expect(db.order.create.mock.calls[0][0].data.items.create[0].isPrescriptionRequired).toBe(true);
    });
  });

  it('retries with a new order number when the unique index collides', async () => {
    const collision = Object.assign(new Error('unique'), { name: 'PrismaClientKnownRequestError', code: 'P2002' });
    db.order.create.mockRejectedValueOnce(collision);
    const res = await post(validBody);
    expect(res.status).toBe(201);
    expect(db.$transaction).toHaveBeenCalledTimes(2);
    const numbers = db.order.create.mock.calls.map((c) => c[0].data.orderNumber);
    expect(new Set(numbers).size).toBe(2);
  });

  it('does not leak internal error details', async () => {
    db.order.create.mockRejectedValue(new Error('connection to 10.0.0.5 refused'));
    const res = await post(validBody);
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain('10.0.0.5');
  });
});

describe('GET /api/orders/[id]', () => {
  const call = (id = 'o1') => getOrder(new Request('http://localhost/api/orders/o1'), { params: Promise.resolve({ id }) });

  it('scopes the lookup to the session user', async () => {
    db.order.findFirst.mockResolvedValue(null);
    expect((await call()).status).toBe(404);
    expect(db.order.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'o1', userId: USER.id } }));
  });

  it('never returns a foreign address or prescription linked by older data', async () => {
    db.order.findFirst.mockResolvedValue({
      id: 'o1',
      userId: USER.id,
      shippingAddress: { id: 'a', userId: 'someone-else', phone: '017' },
      prescription: { id: 'r', userId: 'someone-else', patientName: 'Victim' },
    });
    const body = await (await call()).json();
    expect(body.data.shippingAddress).toBeNull();
    expect(body.data.prescription).toBeNull();
  });

  it('keeps own relations', async () => {
    db.order.findFirst.mockResolvedValue({
      id: 'o1',
      shippingAddress: { id: 'a', userId: USER.id },
      prescription: { id: 'r', userId: USER.id },
    });
    const body = await (await call()).json();
    expect(body.data.shippingAddress.id).toBe('a');
    expect(body.data.prescription.id).toBe('r');
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  $transaction: vi.fn(),
  $executeRaw: vi.fn(),
  address: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn(), delete: vi.fn() },
  cartItem: { findUnique: vi.fn(), upsert: vi.fn(), update: vi.fn(), delete: vi.fn() },
  wishlistItem: { findUnique: vi.fn(), create: vi.fn(), delete: vi.fn() },
  product: { findUnique: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
  category: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
  storeSetting: { findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
  order: { findFirst: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn(), findMany: vi.fn() },
  orderStatusLog: { create: vi.fn(), createMany: vi.fn() },
  paymentSubmission: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    create: vi.fn(),
    updateMany: vi.fn(),
  },
  prescription: { create: vi.fn(), findUnique: vi.fn(), findUniqueOrThrow: vi.fn(), updateMany: vi.fn() },
  user: { update: vi.fn() },
}));
const auth = vi.hoisted(() => ({ requireAuth: vi.fn(), requireAdmin: vi.fn() }));

vi.mock('@/lib/db', () => ({ prisma: db }));
vi.mock('@/lib/auth', () => auth);

import { POST as addressPost } from '@/app/api/addresses/route';
import { PUT as addressPut } from '@/app/api/addresses/[id]/route';
import { POST as cartPost } from '@/app/api/cart/items/route';
import { DELETE as cartDelete, PUT as cartPut } from '@/app/api/cart/items/[productId]/route';
import { POST as wishlistPost } from '@/app/api/wishlist/route';
import { DELETE as wishlistDelete } from '@/app/api/wishlist/[productId]/route';
import { POST as paymentPost } from '@/app/api/payments/route';
import { POST as prescriptionPost } from '@/app/api/prescriptions/route';
import { GET as productBySlug } from '@/app/api/products/[slug]/route';
import { POST as productCreate } from '@/app/api/products/route';
import { PUT as adminProductPut } from '@/app/api/admin/products/[id]/route';
import { POST as adminCategoryPost } from '@/app/api/admin/categories/route';
import { PUT as adminSettingsPut } from '@/app/api/admin/settings/route';
import { PUT as adminOrderPut } from '@/app/api/admin/orders/[id]/route';
import { PUT as adminPaymentPut } from '@/app/api/admin/payments/[id]/route';
import { PUT as adminPrescriptionPut } from '@/app/api/admin/prescriptions/[id]/route';
import { PUT as adminCustomerPut } from '@/app/api/admin/customers/[id]/route';

const USER = { id: 'user-1', role: 'customer' };
const ADMIN = { id: 'admin-1', role: 'admin' };

const json = (method: string, body: unknown) =>
  new Request('http://localhost/api/x', { method, body: JSON.stringify(body) });
const idParams = (id: string) => ({ params: Promise.resolve({ id }) });

const prismaError = (code: string) =>
  Object.assign(new Error('boom'), { name: 'PrismaClientKnownRequestError', code });

const addressBody = {
  fullName: 'Rahim Uddin',
  phone: '01712345678',
  division: 'Dhaka',
  district: 'Dhaka',
  upazila: 'Dhanmondi',
  postcode: '1205',
  area: 'Dhanmondi',
  addressLine: 'Road 5',
  houseFlat: '12/B',
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  auth.requireAuth.mockResolvedValue(USER);
  auth.requireAdmin.mockResolvedValue(ADMIN);
  db.$transaction.mockImplementation((fn: (tx: typeof db) => unknown) => fn(db));
  db.$executeRaw.mockResolvedValue(1);
});

describe('mass assignment: addresses', () => {
  it('rejects the order-hijack payload and userId on PUT without touching the database', async () => {
    for (const evil of [
      { orders: { connect: [{ id: 'victim-order' }] } },
      { userId: 'victim' },
      { id: 'other', fullName: 'Rahim Uddin' },
    ]) {
      const res = await addressPut(json('PUT', evil), idParams('addr-1'));
      expect(res.status).toBe(400);
    }
    expect(db.address.update).not.toHaveBeenCalled();
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('rejects extra keys on POST and forces userId from the session', async () => {
    expect((await addressPost(json('POST', { ...addressBody, userId: 'victim' }))).status).toBe(400);
    expect((await addressPost(json('POST', { ...addressBody, orders: { connect: [] } }))).status).toBe(400);
    expect(db.address.create).not.toHaveBeenCalled();

    db.address.create.mockResolvedValue({ id: 'a1' });
    const ok = await addressPost(json('POST', { ...addressBody, isDefault: true }));
    expect(ok.status).toBe(201);
    expect(db.address.create.mock.calls[0][0].data.userId).toBe(USER.id);
  });

  it('only writes allow-listed fields on a valid PUT and returns 404 for a foreign address', async () => {
    db.address.findFirst.mockResolvedValue(null);
    expect((await addressPut(json('PUT', { area: 'Gulshan' }), idParams('foreign'))).status).toBe(404);
    expect(db.address.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'foreign', userId: USER.id } }),
    );

    db.address.findFirst.mockResolvedValue({ id: 'addr-1' });
    db.address.update.mockResolvedValue({ id: 'addr-1' });
    expect((await addressPut(json('PUT', { area: 'Gulshan' }), idParams('addr-1'))).status).toBe(200);
    const data = db.address.update.mock.calls[0][0].data;
    expect(Object.keys(data).sort()).not.toContain('userId');
    expect(data.area).toBe('Gulshan');
  });

  it('rejects a bad phone', async () => {
    expect((await addressPost(json('POST', { ...addressBody, phone: '12345' }))).status).toBe(400);
  });
});

describe('cart and wishlist', () => {
  it('rejects negative, zero, fractional and oversized quantities and extra keys', async () => {
    for (const quantity of [-1, 0, 1.5, 101]) {
      expect((await cartPost(json('POST', { productId: 'p1', quantity }))).status).toBe(400);
      expect((await cartPut(json('PUT', { quantity }), { params: Promise.resolve({ productId: 'p1' }) })).status).toBe(400);
    }
    expect((await cartPost(json('POST', { productId: 'p1', userId: 'x' }))).status).toBe(400);
    expect(db.cartItem.upsert).not.toHaveBeenCalled();
    expect(db.cartItem.update).not.toHaveBeenCalled();
  });

  it('checks stock and returns 404 for an unknown product on add', async () => {
    db.product.findUnique.mockResolvedValue(null);
    expect((await cartPost(json('POST', { productId: 'nope', quantity: 1 }))).status).toBe(404);
    db.product.findUnique.mockResolvedValue({ id: 'p1', isActive: true, stockQty: 1 });
    expect((await cartPost(json('POST', { productId: 'p1', quantity: 2 }))).status).toBe(409);
  });

  it('returns 404, not 500, for a missing cart row on update and delete', async () => {
    db.cartItem.findUnique.mockResolvedValue(null);
    expect((await cartPut(json('PUT', { quantity: 1 }), { params: Promise.resolve({ productId: 'gone' }) })).status).toBe(404);
    db.cartItem.delete.mockRejectedValue(prismaError('P2025'));
    expect((await cartDelete(json('DELETE', {}), { params: Promise.resolve({ productId: 'gone' }) })).status).toBe(404);
  });

  it('returns 404, not 500, for a bad product id on wishlist add and remove', async () => {
    db.wishlistItem.findUnique.mockResolvedValue(null);
    db.product.findUnique.mockResolvedValue(null);
    expect((await wishlistPost(json('POST', { productId: 'nope' }))).status).toBe(404);
    db.wishlistItem.delete.mockRejectedValue(prismaError('P2025'));
    expect((await wishlistDelete(json('DELETE', {}), { params: Promise.resolve({ productId: 'nope' }) })).status).toBe(404);
    expect((await wishlistPost(json('POST', { productId: 'p1', extra: 1 }))).status).toBe(400);
    expect((await wishlistPost(json('POST', {}))).status).toBe(400);
  });
});

describe('payments (customer)', () => {
  const body = { orderId: 'o1', method: 'bkash', senderNumber: '01712345678', transactionId: '8n7a6b5c4d', amount: 260 };
  const order = { id: 'o1', total: 260, paymentMethod: 'bkash', paymentStatus: 'pending', orderStatus: 'pending' };

  beforeEach(() => {
    db.order.findFirst.mockResolvedValue(order);
    db.paymentSubmission.findFirst.mockResolvedValue(null);
    db.paymentSubmission.create.mockImplementation(async ({ data }: { data: unknown }) => ({ id: 'pay1', ...(data as object) }));
    db.order.updateMany.mockResolvedValue({ count: 1 });
  });

  it('rejects status, verifiedBy and userId from the client (strict schema)', async () => {
    for (const extra of [{ status: 'verified' }, { verifiedBy: 'admin' }, { userId: 'victim' }]) {
      expect((await paymentPost(json('POST', { ...body, ...extra }))).status).toBe(400);
    }
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('accepts exactly the server total, stores the server amount and uppercases the TrxID', async () => {
    const res = await paymentPost(json('POST', body));
    expect(res.status).toBe(201);
    expect(db.paymentSubmission.create.mock.calls[0][0].data).toMatchObject({
      amount: 260,
      transactionId: '8N7A6B5C4D',
      status: 'submitted',
      userId: USER.id,
    });
    expect(db.$executeRaw).toHaveBeenCalled(); // advisory lock
  });

  it('maps a unique-index violation on the TrxID (lost race) to 409, not 500', async () => {
    const violation = Object.assign(new Error('Unique constraint failed'), { code: 'P2002', name: 'PrismaClientKnownRequestError' });
    db.paymentSubmission.create.mockRejectedValue(violation);
    const res = await paymentPost(json('POST', body));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe('This transaction ID has already been submitted');
  });

  it('rejects an amount different from the order total', async () => {
    for (const amount of [1, 259.99, 260.01, 100000]) {
      expect((await paymentPost(json('POST', { ...body, amount }))).status).toBe(400);
    }
    expect(db.paymentSubmission.create).not.toHaveBeenCalled();
  });

  it('rejects a method outside the wallet set or not matching the order', async () => {
    expect((await paymentPost(json('POST', { ...body, method: 'cod' }))).status).toBe(400);
    expect((await paymentPost(json('POST', { ...body, method: 'paypal' }))).status).toBe(400);
    expect((await paymentPost(json('POST', { ...body, method: 'nagad' }))).status).toBe(400);
  });

  it('rejects a transaction id already used on another submission', async () => {
    db.paymentSubmission.findFirst.mockResolvedValueOnce({ id: 'earlier' });
    const res = await paymentPost(json('POST', body));
    expect(res.status).toBe(409);
    expect(db.paymentSubmission.create).not.toHaveBeenCalled();
    expect(db.paymentSubmission.findFirst.mock.calls[0][0].where.transactionId).toEqual({
      equals: '8N7A6B5C4D',
      mode: 'insensitive',
    });
  });

  it('does not regress a verified order', async () => {
    db.order.findFirst.mockResolvedValue({ ...order, paymentStatus: 'verified' });
    expect((await paymentPost(json('POST', body))).status).toBe(409);
    expect(db.paymentSubmission.create).not.toHaveBeenCalled();
    expect(db.order.updateMany).not.toHaveBeenCalled();
  });

  it('only moves the order from pending/rejected to submitted', async () => {
    await paymentPost(json('POST', body));
    expect(db.order.updateMany).toHaveBeenCalledWith({
      where: { id: 'o1', paymentStatus: { in: ['pending', 'rejected'] } },
      data: { paymentStatus: 'submitted' },
    });
  });

  it('returns 404 for an order that is not the buyer’s', async () => {
    db.order.findFirst.mockResolvedValue(null);
    expect((await paymentPost(json('POST', body))).status).toBe(404);
  });

  it('rejects a second submission while one awaits verification', async () => {
    db.paymentSubmission.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'open' });
    expect((await paymentPost(json('POST', body))).status).toBe(409);
  });
});

describe('prescriptions (customer)', () => {
  it('rejects client-set status and non-https image URLs', async () => {
    const base = { imageUrl: 'https://cdn.example.com/rx.jpg', patientName: 'Rahim', doctorName: 'Dr Karim' };
    expect((await prescriptionPost(json('POST', { ...base, status: 'approved' }))).status).toBe(400);
    expect((await prescriptionPost(json('POST', { ...base, reviewedBy: 'x' }))).status).toBe(400);
    expect((await prescriptionPost(json('POST', { ...base, imageUrl: 'javascript:alert(1)' }))).status).toBe(400);
    expect((await prescriptionPost(json('POST', { ...base, imageUrl: '/prescriptions/mock.jpg' }))).status).toBe(400);
    expect(db.prescription.create).not.toHaveBeenCalled();

    db.prescription.create.mockResolvedValue({ id: 'rx1' });
    expect((await prescriptionPost(json('POST', base))).status).toBe(201);
    expect(db.prescription.create.mock.calls[0][0].data).toMatchObject({ userId: USER.id, status: 'pending' });
  });
});

describe('mass assignment: admin catalog and settings', () => {
  it('rejects unknown product keys and invalid values', async () => {
    const put = (body: unknown) => adminProductPut(json('PUT', body), idParams('p1'));
    expect((await put({ price: 10, createdAt: '2020-01-01' })).status).toBe(400);
    expect((await put({ id: 'other' })).status).toBe(400);
    expect((await put({ orderItems: { deleteMany: {} } })).status).toBe(400);
    expect((await put({ price: -5 })).status).toBe(400);
    expect((await put({ stockQty: -1 })).status).toBe(400);
    expect((await put({ stockQty: 1.5 })).status).toBe(400);
    expect((await put({ image: 'javascript:alert(1)' })).status).toBe(400);
    expect((await put({ price: 50, discountPrice: 60 })).status).toBe(400);
    expect((await put({})).status).toBe(400);
    expect(db.product.update).not.toHaveBeenCalled();
  });

  it('rejects unknown keys on product create and requires an existing category', async () => {
    const create = (body: unknown) => productCreate(json('POST', body));
    const valid = { name: 'Napa Extra', categoryId: 'c1', price: 10 };
    expect((await create({ ...valid, isFeatured: true, viewCount: 9 })).status).toBe(400);
    db.category.findUnique.mockResolvedValue(null);
    expect((await create(valid)).status).toBe(400);
    db.category.findUnique.mockResolvedValue({ id: 'c1' });
    db.product.create.mockResolvedValue({ id: 'p1' });
    expect((await create(valid)).status).toBe(201);
    expect(db.product.create.mock.calls[0][0].data.slug).toBe('napa-extra');
  });

  it('keeps discountPrice below the stored price on a partial update', async () => {
    db.product.findUnique.mockResolvedValue({ price: 100, discountPrice: null });
    const res = await adminProductPut(json('PUT', { discountPrice: 150 }), idParams('p1'));
    expect(res.status).toBe(400);
  });

  it('maps update of a missing product (P2025) to 404 and non-admins to 403', async () => {
    db.product.update.mockRejectedValue(prismaError('P2025'));
    expect((await adminProductPut(json('PUT', { name: 'New name' }), idParams('nope'))).status).toBe(404);
    auth.requireAdmin.mockRejectedValue(new Error('Forbidden'));
    expect((await adminProductPut(json('PUT', { name: 'New name' }), idParams('p1'))).status).toBe(403);
  });

  it('rejects unknown category and settings keys', async () => {
    expect((await adminCategoryPost(json('POST', { name: 'Cold & Flu', products: { connect: [] } }))).status).toBe(400);
    expect((await adminSettingsPut(json('PUT', { deliveryCharge: 50, id: 'x' }))).status).toBe(400);
    expect((await adminSettingsPut(json('PUT', { deliveryCharge: -1 }))).status).toBe(400);
    expect((await adminSettingsPut(json('PUT', {}))).status).toBe(400);
    expect(db.storeSetting.update).not.toHaveBeenCalled();
  });

  it('rejects unknown customer keys such as role', async () => {
    const res = await adminCustomerPut(json('PUT', { isActive: true, role: 'admin' }), idParams('u1'));
    expect(res.status).toBe(400);
    expect(db.user.update).not.toHaveBeenCalled();
  });

  it('stops an admin from deactivating themselves', async () => {
    expect((await adminCustomerPut(json('PUT', { isActive: false }), idParams(ADMIN.id))).status).toBe(409);
  });
});

describe('products GET by slug', () => {
  it('hides inactive products', async () => {
    db.product.findFirst.mockResolvedValue(null);
    const res = await productBySlug(new Request('http://localhost/x'), { params: Promise.resolve({ slug: 'old' }) });
    expect(res.status).toBe(404);
    expect(db.product.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { slug: 'old', isActive: true } }),
    );
  });
});

describe('admin order transitions', () => {
  const baseOrder = {
    id: 'o1',
    orderStatus: 'pending',
    paymentStatus: 'pending',
    paymentMethod: 'bkash',
    items: [{ productId: 'p1', quantity: 2, isPrescriptionRequired: false }],
    prescription: null,
  };
  const put = (body: unknown) => adminOrderPut(json('PUT', body), idParams('o1'));

  beforeEach(() => {
    db.order.findUnique.mockResolvedValue(baseOrder);
    db.order.updateMany.mockResolvedValue({ count: 1 });
  });

  it('rejects invalid values and unknown keys', async () => {
    expect((await put({ orderStatus: 'teleported' })).status).toBe(400);
    expect((await put({ orderStatus: 'approved', total: 1 })).status).toBe(400);
    expect((await put({})).status).toBe(400);
  });

  it('rejects illegal transitions with 409 and writes nothing', async () => {
    expect((await put({ orderStatus: 'delivered' })).status).toBe(409);
    expect(db.order.updateMany).not.toHaveBeenCalled();
    expect(db.orderStatusLog.create).not.toHaveBeenCalled();
  });

  it('writes the order update and the status log in one transaction', async () => {
    const res = await put({ orderStatus: 'processing', note: 'packing now' });
    expect(res.status).toBe(200);
    expect(db.$transaction).toHaveBeenCalledTimes(1);
    expect(db.order.updateMany).toHaveBeenCalledWith({
      where: { id: 'o1', orderStatus: 'pending', paymentStatus: 'pending' },
      data: { orderStatus: 'processing' },
    });
    expect(db.orderStatusLog.create).toHaveBeenCalledWith({
      data: { orderId: 'o1', status: 'processing', note: 'packing now' },
    });
  });

  it('returns 409 when the row changed under us (optimistic guard)', async () => {
    db.order.updateMany.mockResolvedValue({ count: 0 });
    expect((await put({ orderStatus: 'processing' })).status).toBe(409);
    expect(db.orderStatusLog.create).not.toHaveBeenCalled();
  });

  it('gives stock back when an order is cancelled', async () => {
    await put({ orderStatus: 'cancelled' });
    expect(db.product.update).toHaveBeenCalledWith({
      where: { id: 'p1' },
      data: { stockQty: { increment: 2 } },
    });
  });

  it('blocks an Rx order from advancing without an approved prescription', async () => {
    db.order.findUnique.mockResolvedValue({
      ...baseOrder,
      orderStatus: 'prescription_review_pending',
      items: [{ productId: 'p1', quantity: 1, isPrescriptionRequired: true }],
      prescription: { status: 'pending' },
    });
    expect((await put({ orderStatus: 'approved' })).status).toBe(409);
    db.order.findUnique.mockResolvedValue({
      ...baseOrder,
      orderStatus: 'prescription_review_pending',
      items: [{ productId: 'p1', quantity: 1, isPrescriptionRequired: true }],
      prescription: { status: 'approved' },
    });
    expect((await put({ orderStatus: 'approved' })).status).toBe(200);
  });

  it('still lets an Rx order without a prescription be cancelled', async () => {
    db.order.findUnique.mockResolvedValue({
      ...baseOrder,
      orderStatus: 'prescription_review_pending',
      items: [{ productId: 'p1', quantity: 1, isPrescriptionRequired: true }],
    });
    expect((await put({ orderStatus: 'cancelled' })).status).toBe(200);
  });

  it('does not allow verifying a wallet payment or faking a submission from the order endpoint', async () => {
    expect((await put({ paymentStatus: 'verified' })).status).toBe(409);
    expect((await put({ paymentStatus: 'submitted' })).status).toBe(400);
  });

  it('never regresses a verified payment', async () => {
    db.order.findUnique.mockResolvedValue({ ...baseOrder, paymentStatus: 'verified' });
    expect((await put({ paymentStatus: 'rejected' })).status).toBe(409);
  });

  it('returns 404 for an unknown order', async () => {
    db.order.findUnique.mockResolvedValue(null);
    expect((await put({ orderStatus: 'processing' })).status).toBe(404);
  });
});

describe('admin payment review', () => {
  const submission = {
    id: 'pay1',
    orderId: 'o1',
    status: 'submitted',
    amount: 260,
    order: { id: 'o1', total: 260, paymentStatus: 'submitted', orderStatus: 'pending' },
  };
  const put = (body: unknown) => adminPaymentPut(json('PUT', body), idParams('pay1'));

  beforeEach(() => {
    db.paymentSubmission.findUnique.mockResolvedValue(submission);
    db.paymentSubmission.updateMany.mockResolvedValue({ count: 1 });
    db.paymentSubmission.findUniqueOrThrow.mockResolvedValue({ id: 'pay1' });
    db.order.updateMany.mockResolvedValue({ count: 1 });
  });

  it('rejects arbitrary statuses and extra keys', async () => {
    expect((await put({ status: 'submitted' })).status).toBe(400);
    expect((await put({ status: 'bogus' })).status).toBe(400);
    expect((await put({ status: 'verified', amount: 1 })).status).toBe(400);
  });

  it('verifies, stamps the admin and mirrors onto the order', async () => {
    expect((await put({ status: 'verified' })).status).toBe(200);
    expect(db.paymentSubmission.updateMany.mock.calls[0][0].data).toMatchObject({
      status: 'verified',
      verifiedBy: ADMIN.id,
    });
    expect(db.order.updateMany).toHaveBeenCalledWith({
      where: { id: 'o1', paymentStatus: { not: 'verified' } },
      data: { paymentStatus: 'verified' },
    });
  });

  it('refuses to verify when the stored amount differs from the order total', async () => {
    db.paymentSubmission.findUnique.mockResolvedValue({ ...submission, amount: 100 });
    expect((await put({ status: 'verified' })).status).toBe(409);
    expect(db.paymentSubmission.updateMany).not.toHaveBeenCalled();
  });

  it('never moves a verified submission', async () => {
    db.paymentSubmission.findUnique.mockResolvedValue({ ...submission, status: 'verified' });
    expect((await put({ status: 'rejected' })).status).toBe(409);
  });

  it('rejecting only flips the order when it is still merely submitted', async () => {
    await put({ status: 'rejected', note: 'TrxID not found' });
    expect(db.order.updateMany).toHaveBeenCalledWith({
      where: { id: 'o1', paymentStatus: 'submitted' },
      data: { paymentStatus: 'rejected' },
    });
  });
});

describe('admin prescription review', () => {
  const put = (body: unknown) => adminPrescriptionPut(json('PUT', body), idParams('rx1'));

  beforeEach(() => {
    db.prescription.findUnique.mockResolvedValue({ id: 'rx1', userId: 'user-1', status: 'pending' });
    db.prescription.updateMany.mockResolvedValue({ count: 1 });
    db.prescription.findUniqueOrThrow.mockResolvedValue({ id: 'rx1' });
    db.order.findMany.mockResolvedValue([{ id: 'o1' }, { id: 'o2' }]);
    db.order.updateMany.mockResolvedValue({ count: 2 });
  });

  it('rejects unknown statuses and keys', async () => {
    expect((await put({ status: 'maybe' })).status).toBe(400);
    expect((await put({ status: 'approved', reviewedBy: 'someone' })).status).toBe(400);
  });

  it('approving moves the owner’s waiting orders and logs each one, in a transaction', async () => {
    expect((await put({ status: 'approved' })).status).toBe(200);
    expect(db.$transaction).toHaveBeenCalledTimes(1);
    expect(db.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { prescriptionId: 'rx1', userId: 'user-1', orderStatus: 'prescription_review_pending' },
      }),
    );
    expect(db.orderStatusLog.createMany).toHaveBeenCalledWith({
      data: [
        { orderId: 'o1', status: 'approved', note: 'Prescription approved' },
        { orderId: 'o2', status: 'approved', note: 'Prescription approved' },
      ],
    });
  });

  it('does not touch orders when rejecting', async () => {
    await put({ status: 'rejected', pharmacistNote: 'Illegible' });
    expect(db.order.findMany).not.toHaveBeenCalled();
    expect(db.orderStatusLog.createMany).not.toHaveBeenCalled();
  });

  it('rejects illegal transitions (approved is final)', async () => {
    db.prescription.findUnique.mockResolvedValue({ id: 'rx1', userId: 'user-1', status: 'approved' });
    expect((await put({ status: 'rejected' })).status).toBe(409);
    expect(db.prescription.updateMany).not.toHaveBeenCalled();
  });
});

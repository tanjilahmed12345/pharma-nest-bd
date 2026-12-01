import type { Prisma, PrismaClient } from '@prisma/client';
import { AppError } from '@/lib/utils/app-error';
import { computeTotals } from '@/lib/pricing';
import { isPrismaError } from '@/lib/server/http';
import { generateOrderNumber } from '@/lib/server/order-number';
import { MAX_ITEM_QUANTITY, type CreateOrderInput } from '@/lib/server/schemas';

const MAX_ORDER_NUMBER_ATTEMPTS = 3;

type TxClient = Prisma.TransactionClient;
type DbClient = Pick<PrismaClient, '$transaction'>;

/** Merge duplicate productIds and re-check the per-line bound. */
function mergeItems(items: CreateOrderInput['items']) {
  const merged = new Map<string, number>();
  for (const item of items) {
    merged.set(item.productId, (merged.get(item.productId) ?? 0) + item.quantity);
  }
  for (const quantity of merged.values()) {
    if (quantity > MAX_ITEM_QUANTITY) {
      throw AppError.badRequest(`Quantity per product cannot exceed ${MAX_ITEM_QUANTITY}`);
    }
  }
  // Sorted so concurrent orders take row locks in the same order (no deadlocks).
  return [...merged.entries()]
    .map(([productId, quantity]) => ({ productId, quantity }))
    .sort((a, b) => (a.productId < b.productId ? -1 : a.productId > b.productId ? 1 : 0));
}

async function createOrderOnce(tx: TxClient, userId: string, input: CreateOrderInput) {
  const lines = mergeItems(input.items);

  const address = await tx.address.findFirst({
    where: { id: input.shippingAddressId, userId },
    select: { id: true },
  });
  if (!address) throw AppError.badRequest('Invalid shipping address');

  const products = await tx.product.findMany({
    where: { id: { in: lines.map((l) => l.productId) } },
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  for (const line of lines) {
    const product = byId.get(line.productId);
    if (!product || !product.isActive) {
      throw AppError.badRequest('One or more products are unavailable');
    }
  }

  const requiresPrescription = products.some((p) => p.isPrescriptionRequired);
  let prescriptionId: string | null = null;
  if (input.prescriptionId) {
    const prescription = await tx.prescription.findFirst({
      where: { id: input.prescriptionId, userId },
      select: { id: true, status: true },
    });
    if (!prescription) throw AppError.badRequest('Invalid prescription');
    if (requiresPrescription && prescription.status !== 'approved') {
      throw AppError.badRequest('An approved prescription is required for prescription medicines');
    }
    prescriptionId = prescription.id;
  } else if (requiresPrescription) {
    throw AppError.badRequest('An approved prescription is required for prescription medicines');
  }

  const settings = await tx.storeSetting.findFirst();
  const totals = computeTotals({
    lines: lines.map((line) => {
      const product = byId.get(line.productId)!;
      return { price: product.price, discountPrice: product.discountPrice, quantity: line.quantity };
    }),
    couponCode: input.couponCode,
    deliveryCharge: settings?.deliveryCharge,
    freeDeliveryThreshold: settings?.freeDeliveryThreshold,
  });
  if (totals.coupon && !totals.coupon.valid) {
    throw AppError.badRequest(totals.coupon.message);
  }

  // Atomic stock decrement: the WHERE makes check-and-decrement one statement,
  // so two concurrent orders can never both take the last unit.
  for (const line of lines) {
    const result = await tx.product.updateMany({
      where: { id: line.productId, isActive: true, stockQty: { gte: line.quantity } },
      data: { stockQty: { decrement: line.quantity } },
    });
    if (result.count === 0) {
      throw AppError.conflict(`${byId.get(line.productId)!.name} is out of stock`);
    }
  }

  // Pharmacist still reviews the items against the (already approved) prescription.
  const orderStatus = requiresPrescription ? 'prescription_review_pending' : 'pending';
  const paymentStatus = input.paymentMethod === 'cod' ? 'cod_pending' : 'pending';

  const order = await tx.order.create({
    data: {
      orderNumber: generateOrderNumber(),
      userId,
      shippingAddressId: address.id,
      paymentMethod: input.paymentMethod,
      paymentStatus,
      orderStatus,
      prescriptionId,
      subtotal: totals.subtotal,
      deliveryCharge: totals.deliveryCharge,
      discount: totals.discount,
      total: totals.total,
      couponCode: totals.coupon?.valid ? totals.coupon.code : null,
      note: input.note || null,
      items: {
        create: lines.map((line) => {
          const product = byId.get(line.productId)!;
          return {
            productId: product.id,
            productName: product.name,
            genericName: product.genericName,
            manufacturer: product.manufacturer,
            strength: product.strength,
            packSize: product.packSize,
            price: product.price,
            discountPrice: product.discountPrice,
            quantity: line.quantity,
            isPrescriptionRequired: product.isPrescriptionRequired,
            image: product.image,
          };
        }),
      },
      statusTimeline: { create: { status: orderStatus, note: 'Order placed' } },
    },
    include: { items: true, statusTimeline: true, shippingAddress: true },
  });

  await tx.cartItem.deleteMany({ where: { userId } });

  return order;
}

/**
 * Place an order for `userId`. Everything (validation reads, stock decrement,
 * order insert, cart clear) runs in one transaction, so any failure rolls the
 * stock back. Prices, names, the Rx flag and totals come from the database;
 * the client only chooses products and quantities.
 *
 * A P2002 here can only be the orderNumber unique index (the other creates have
 * no unique constraints), so the whole transaction is retried with a new number.
 */
export async function placeOrder(db: DbClient, userId: string, input: CreateOrderInput) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await db.$transaction((tx) => createOrderOnce(tx, userId, input), {
        maxWait: 5_000,
        timeout: 15_000,
      });
    } catch (error) {
      if (isPrismaError(error, 'P2002') && attempt < MAX_ORDER_NUMBER_ATTEMPTS) continue;
      throw error;
    }
  }
}

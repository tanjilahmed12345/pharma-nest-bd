import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse } from '@/lib/api-utils';
import { handleRouteError, parseJsonBody } from '@/lib/server/http';
import { adminOrderUpdateSchema } from '@/lib/server/schemas';
import {
  ORDER_PAYMENT_STATUS_TRANSITIONS,
  ORDER_STATUS_TRANSITIONS,
  RX_EXEMPT_ORDER_STATUSES,
  STOCK_RELEASING_ORDER_STATUSES,
  canTransition,
} from '@/lib/server/transitions';
import { AppError } from '@/lib/utils/app-error';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        items: true,
        statusTimeline: { orderBy: { timestamp: 'desc' } },
        shippingAddress: true,
        payments: true,
        prescription: true,
      },
    });

    if (!order) return errorResponse('Order not found', 404);
    return successResponse(order);
  } catch (error: unknown) {
    return handleRouteError(error, 'Admin order detail error', 'Failed to fetch order');
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const { orderStatus, paymentStatus, note } = await parseJsonBody(request, adminOrderUpdateSchema);

    const updated = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: {
          items: { select: { productId: true, quantity: true, isPrescriptionRequired: true } },
          prescription: { select: { status: true } },
        },
      });
      if (!order) throw AppError.notFound('Order');

      const data: { orderStatus?: typeof order.orderStatus; paymentStatus?: typeof order.paymentStatus } = {};

      if (orderStatus) {
        if (!canTransition(ORDER_STATUS_TRANSITIONS, order.orderStatus, orderStatus)) {
          throw AppError.conflict(`Cannot change order status from ${order.orderStatus} to ${orderStatus}`);
        }
        const needsRx = order.items.some((item) => item.isPrescriptionRequired);
        if (
          needsRx &&
          !RX_EXEMPT_ORDER_STATUSES.includes(orderStatus) &&
          order.prescription?.status !== 'approved'
        ) {
          throw AppError.conflict('An approved prescription is required before this order can proceed');
        }
        data.orderStatus = orderStatus;
      }

      if (paymentStatus) {
        if (!canTransition(ORDER_PAYMENT_STATUS_TRANSITIONS, order.paymentStatus, paymentStatus)) {
          throw AppError.conflict(`Cannot change payment status from ${order.paymentStatus} to ${paymentStatus}`);
        }
        // Wallet payments are verified against a submission (amount check) via /api/admin/payments/[id].
        if (paymentStatus === 'submitted') {
          throw AppError.badRequest('Payment submissions are made by the customer');
        }
        if (paymentStatus === 'verified' && order.paymentMethod !== 'cod') {
          throw AppError.conflict('Verify wallet payments through the payment submission');
        }
        data.paymentStatus = paymentStatus;
      }

      // Optimistic guard: the row must still be in the state we validated against.
      const result = await tx.order.updateMany({
        where: { id, orderStatus: order.orderStatus, paymentStatus: order.paymentStatus },
        data,
      });
      if (result.count === 0) {
        throw AppError.conflict('Order was modified by someone else, please retry');
      }

      if (orderStatus) {
        await tx.orderStatusLog.create({
          data: { orderId: id, status: orderStatus, note: note || null },
        });

        // Stock was taken at checkout; give it back when the order is closed without delivery.
        if (STOCK_RELEASING_ORDER_STATUSES.includes(orderStatus)) {
          for (const item of order.items) {
            await tx.product.update({
              where: { id: item.productId },
              data: { stockQty: { increment: item.quantity } },
            });
          }
        }
      }

      return tx.order.findUnique({
        where: { id },
        include: { items: true, statusTimeline: true },
      });
    });

    return successResponse(updated);
  } catch (error: unknown) {
    return handleRouteError(error, 'Admin order update error', 'Failed to update order');
  }
}

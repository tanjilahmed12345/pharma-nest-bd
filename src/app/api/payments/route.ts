import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { successResponse } from '@/lib/api-utils';
import { toPaisa } from '@/lib/pricing';
import { handleRouteError, isPrismaError, parseJsonBody } from '@/lib/server/http';
import { paymentSubmitSchema } from '@/lib/server/schemas';
import { AppError } from '@/lib/utils/app-error';

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    const data = await parseJsonBody(request, paymentSubmitSchema);

    const payment = await prisma.$transaction(async (tx) => {
      // Verify order belongs to user
      const order = await tx.order.findFirst({
        where: { id: data.orderId, userId: user.id },
        select: {
          id: true,
          total: true,
          paymentMethod: true,
          paymentStatus: true,
          orderStatus: true,
        },
      });
      if (!order) throw AppError.notFound('Order');

      if (order.paymentStatus === 'verified') {
        throw AppError.conflict('This order is already paid');
      }
      if (order.orderStatus === 'cancelled' || order.orderStatus === 'rejected') {
        throw AppError.conflict('This order is closed');
      }
      if (order.paymentMethod === 'cod' || data.method !== order.paymentMethod) {
        throw AppError.badRequest('Payment method does not match the order');
      }
      // Compare in paisa; the amount must be exactly the server-side total.
      if (toPaisa(data.amount) !== toPaisa(order.total)) {
        throw AppError.badRequest('Amount must equal the order total');
      }

      // No unique index on transactionId yet, so serialise same-id submissions
      // with a transaction-scoped advisory lock and check in code.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${data.transactionId}))`;

      const reused = await tx.paymentSubmission.findFirst({
        where: { transactionId: { equals: data.transactionId, mode: 'insensitive' } },
        select: { id: true },
      });
      if (reused) throw AppError.conflict('This transaction ID has already been submitted');

      const pending = await tx.paymentSubmission.findFirst({
        where: { orderId: order.id, status: { in: ['pending', 'submitted'] } },
        select: { id: true },
      });
      if (pending) throw AppError.conflict('A payment for this order is already awaiting verification');

      const created = await tx.paymentSubmission.create({
        data: {
          orderId: order.id,
          userId: user.id,
          method: data.method,
          senderNumber: data.senderNumber,
          transactionId: data.transactionId,
          amount: order.total,
          status: 'submitted',
          screenshotUrl: data.screenshotUrl ?? null,
        },
      });

      // Never regress a verified order: only move from pending/rejected.
      await tx.order.updateMany({
        where: { id: order.id, paymentStatus: { in: ['pending', 'rejected'] } },
        data: { paymentStatus: 'submitted' },
      });

      return created;
    });

    return successResponse(payment, 201);
  } catch (error: unknown) {
    // Once the Phase 2 migration adds the unique index on upper("transactionId"), a lost race between two
    // submissions surfaces as P2002. Before the migration this branch is simply never reached.
    if (isPrismaError(error, 'P2002')) {
      return handleRouteError(
        AppError.conflict('This transaction ID has already been submitted'),
        'Payment submit error',
      );
    }
    return handleRouteError(error, 'Payment submit error', 'Failed to submit payment');
  }
}

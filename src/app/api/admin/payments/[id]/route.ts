import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { successResponse } from '@/lib/api-utils';
import { toPaisa } from '@/lib/pricing';
import { handleRouteError, parseJsonBody } from '@/lib/server/http';
import { adminPaymentUpdateSchema } from '@/lib/server/schemas';
import { PAYMENT_SUBMISSION_TRANSITIONS, canTransition } from '@/lib/server/transitions';
import { AppError } from '@/lib/utils/app-error';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;
    const { status, note } = await parseJsonBody(request, adminPaymentUpdateSchema);

    const payment = await prisma.$transaction(async (tx) => {
      const current = await tx.paymentSubmission.findUnique({
        where: { id },
        include: {
          order: { select: { id: true, total: true, paymentStatus: true, orderStatus: true } },
        },
      });
      if (!current) throw AppError.notFound('Payment');

      if (!canTransition(PAYMENT_SUBMISSION_TRANSITIONS, current.status, status)) {
        throw AppError.conflict(`Cannot change payment from ${current.status} to ${status}`);
      }

      if (status === 'verified') {
        if (toPaisa(current.amount) !== toPaisa(current.order.total)) {
          throw AppError.conflict('Payment amount does not match the order total');
        }
        if (current.order.paymentStatus === 'verified') {
          throw AppError.conflict('Order payment is already verified');
        }
        if (current.order.orderStatus === 'cancelled' || current.order.orderStatus === 'rejected') {
          throw AppError.conflict('Order is closed');
        }
      }

      const result = await tx.paymentSubmission.updateMany({
        where: { id, status: current.status },
        data: {
          status,
          note: note || null,
          verifiedBy: admin.id,
          verifiedAt: new Date(),
        },
      });
      if (result.count === 0) {
        throw AppError.conflict('Payment was modified by someone else, please retry');
      }

      // Mirror onto the order without ever regressing a verified one.
      if (status === 'verified') {
        await tx.order.updateMany({
          where: { id: current.orderId, paymentStatus: { not: 'verified' } },
          data: { paymentStatus: 'verified' },
        });
      } else {
        await tx.order.updateMany({
          where: { id: current.orderId, paymentStatus: 'submitted' },
          data: { paymentStatus: 'rejected' },
        });
      }

      return tx.paymentSubmission.findUniqueOrThrow({ where: { id } });
    });

    return successResponse(payment);
  } catch (error: unknown) {
    return handleRouteError(error, 'Admin payment update error', 'Failed to update payment');
  }
}

import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse } from '@/lib/api-utils';
import { handleRouteError, parseJsonBody } from '@/lib/server/http';
import { adminPrescriptionUpdateSchema } from '@/lib/server/schemas';
import { PRESCRIPTION_STATUS_TRANSITIONS, canTransition } from '@/lib/server/transitions';
import { AppError } from '@/lib/utils/app-error';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    const prescription = await prisma.prescription.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        orders: { select: { id: true, orderNumber: true, orderStatus: true } },
      },
    });

    if (!prescription) return errorResponse('Prescription not found', 404);
    return successResponse(prescription);
  } catch (error: unknown) {
    return handleRouteError(error, 'Admin prescription detail error', 'Failed to fetch prescription');
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;
    const { status, pharmacistNote } = await parseJsonBody(request, adminPrescriptionUpdateSchema);

    const prescription = await prisma.$transaction(async (tx) => {
      const current = await tx.prescription.findUnique({
        where: { id },
        select: { id: true, userId: true, status: true },
      });
      if (!current) throw AppError.notFound('Prescription');

      if (!canTransition(PRESCRIPTION_STATUS_TRANSITIONS, current.status, status)) {
        throw AppError.conflict(`Cannot change prescription from ${current.status} to ${status}`);
      }

      const result = await tx.prescription.updateMany({
        where: { id, status: current.status },
        data: {
          status,
          pharmacistNote: pharmacistNote || null,
          reviewedBy: admin.id,
          reviewedAt: new Date(),
        },
      });
      if (result.count === 0) {
        throw AppError.conflict('Prescription was modified by someone else, please retry');
      }

      // If approved, move the owner's orders waiting on it, with a status log entry each.
      if (status === 'approved') {
        const waiting = await tx.order.findMany({
          where: { prescriptionId: id, userId: current.userId, orderStatus: 'prescription_review_pending' },
          select: { id: true },
        });
        if (waiting.length > 0) {
          const ids = waiting.map((o) => o.id);
          await tx.order.updateMany({
            where: { id: { in: ids }, orderStatus: 'prescription_review_pending' },
            data: { orderStatus: 'approved' },
          });
          await tx.orderStatusLog.createMany({
            data: ids.map((orderId) => ({
              orderId,
              status: 'approved' as const,
              note: 'Prescription approved',
            })),
          });
        }
      }

      return tx.prescription.findUniqueOrThrow({ where: { id } });
    });

    return successResponse(prescription);
  } catch (error: unknown) {
    return handleRouteError(error, 'Admin prescription update error', 'Failed to update prescription');
  }
}

import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { successResponse, errorResponse } from '@/lib/api-utils';
import { handleRouteError } from '@/lib/server/http';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    const payment = await prisma.paymentSubmission.findFirst({
      where: { id, userId: user.id },
      include: { order: { select: { orderNumber: true, total: true } } },
    });

    if (!payment) {
      return errorResponse('Payment not found', 404);
    }

    return successResponse(payment);
  } catch (error: unknown) {
    return handleRouteError(error, 'Payment detail error', 'Failed to fetch payment');
  }
}

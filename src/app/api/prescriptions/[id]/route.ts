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

    const prescription = await prisma.prescription.findFirst({
      where: { id, userId: user.id },
      include: {
        // Only this user's own orders: older rows could link a foreign order.
        orders: {
          where: { userId: user.id },
          select: { id: true, orderNumber: true, orderStatus: true },
        },
      },
    });

    if (!prescription) {
      return errorResponse('Prescription not found', 404);
    }

    return successResponse(prescription);
  } catch (error: unknown) {
    return handleRouteError(error, 'Prescription detail error', 'Failed to fetch prescription');
  }
}

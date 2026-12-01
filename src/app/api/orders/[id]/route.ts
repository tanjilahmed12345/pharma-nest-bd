import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { successResponse, errorResponse } from '@/lib/api-utils';
import { handleRouteError } from '@/lib/server/http';
import { scrubForeignRelations } from '@/lib/server/ownership';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    const order = await prisma.order.findFirst({
      where: { id, userId: user.id },
      include: {
        items: { include: { product: { select: { slug: true } } } },
        statusTimeline: { orderBy: { timestamp: 'desc' } },
        shippingAddress: true,
        payments: true,
        prescription: true,
      },
    });

    if (!order) {
      return errorResponse('Order not found', 404);
    }

    return successResponse(scrubForeignRelations(order, user.id));
  } catch (error: unknown) {
    return handleRouteError(error, 'Order detail error', 'Failed to fetch order');
  }
}

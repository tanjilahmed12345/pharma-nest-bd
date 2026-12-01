import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { successResponse, paginatedResponse, getPaginationParams } from '@/lib/api-utils';
import { handleRouteError, parseJsonBody } from '@/lib/server/http';
import { placeOrder } from '@/lib/server/order-service';
import { scrubForeignRelations } from '@/lib/server/ownership';
import { createOrderSchema } from '@/lib/server/schemas';

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const searchParams = request.nextUrl.searchParams;
    const { page, pageSize, skip } = getPaginationParams(searchParams);

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: { userId: user.id },
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          items: true,
          statusTimeline: { orderBy: { timestamp: 'desc' } },
          shippingAddress: true,
        },
      }),
      prisma.order.count({ where: { userId: user.id } }),
    ]);

    return paginatedResponse(
      orders.map((order) => scrubForeignRelations(order, user.id)),
      total,
      page,
      pageSize,
    );
  } catch (error: unknown) {
    return handleRouteError(error, 'Orders list error', 'Failed to fetch orders');
  }
}

/**
 * The client chooses products and quantities only. Names, prices, the Rx flag,
 * delivery charge, discount and total are computed here from the database.
 */
export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    const input = await parseJsonBody(request, createOrderSchema);
    const order = await placeOrder(prisma, user.id, input);
    return successResponse(order, 201);
  } catch (error: unknown) {
    return handleRouteError(error, 'Order create error', 'Failed to create order');
  }
}

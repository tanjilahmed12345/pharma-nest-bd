import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { paginatedResponse, getPaginationParams } from '@/lib/api-utils';
import { handleRouteError, parseValue } from '@/lib/server/http';
import { orderStatusSchema } from '@/lib/server/schemas';
import type { Prisma } from '@prisma/client';

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const searchParams = request.nextUrl.searchParams;
    const { page, pageSize, skip } = getPaginationParams(searchParams);

    const where: Prisma.OrderWhereInput = {};

    const status = searchParams.get('status');
    if (status) where.orderStatus = parseValue(orderStatusSchema, status, 'status');

    const search = searchParams.get('search');
    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: 'insensitive' } },
        { user: { name: { contains: search, mode: 'insensitive' } } },
        { user: { email: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          items: true,
          payments: true,
        },
      }),
      prisma.order.count({ where }),
    ]);

    return paginatedResponse(orders, total, page, pageSize);
  } catch (error: unknown) {
    return handleRouteError(error, 'Admin orders error', 'Failed to fetch orders');
  }
}

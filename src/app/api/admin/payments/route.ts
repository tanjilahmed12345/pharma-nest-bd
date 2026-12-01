import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { paginatedResponse, getPaginationParams } from '@/lib/api-utils';
import { handleRouteError, parseValue } from '@/lib/server/http';
import { paymentStatusSchema } from '@/lib/server/schemas';
import type { Prisma } from '@prisma/client';

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const searchParams = request.nextUrl.searchParams;
    const { page, pageSize, skip } = getPaginationParams(searchParams);

    const where: Prisma.PaymentSubmissionWhereInput = {};

    const status = searchParams.get('status');
    if (status) where.status = parseValue(paymentStatusSchema, status, 'status');

    const [payments, total] = await Promise.all([
      prisma.paymentSubmission.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          order: { select: { id: true, orderNumber: true, total: true } },
        },
      }),
      prisma.paymentSubmission.count({ where }),
    ]);

    return paginatedResponse(payments, total, page, pageSize);
  } catch (error: unknown) {
    return handleRouteError(error, 'Admin payments error', 'Failed to fetch payments');
  }
}

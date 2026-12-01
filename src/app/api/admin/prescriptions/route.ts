import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { paginatedResponse, getPaginationParams } from '@/lib/api-utils';
import { handleRouteError, parseValue } from '@/lib/server/http';
import { prescriptionStatusSchema } from '@/lib/server/schemas';
import type { Prisma } from '@prisma/client';

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const searchParams = request.nextUrl.searchParams;
    const { page, pageSize, skip } = getPaginationParams(searchParams);

    const where: Prisma.PrescriptionWhereInput = {};

    const status = searchParams.get('status');
    if (status) where.status = parseValue(prescriptionStatusSchema, status, 'status');

    const [prescriptions, total] = await Promise.all([
      prisma.prescription.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
        },
      }),
      prisma.prescription.count({ where }),
    ]);

    return paginatedResponse(prescriptions, total, page, pageSize);
  } catch (error: unknown) {
    return handleRouteError(error, 'Admin prescriptions error', 'Failed to fetch prescriptions');
  }
}

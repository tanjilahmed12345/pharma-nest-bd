import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse } from '@/lib/api-utils';
import { handleRouteError, parseJsonBody } from '@/lib/server/http';
import { adminCustomerUpdateSchema } from '@/lib/server/schemas';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    const customer = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true, name: true, email: true, phone: true,
        avatar: true, isActive: true, createdAt: true, updatedAt: true,
        orders: { take: 10, orderBy: { createdAt: 'desc' }, include: { items: true } },
        addresses: true,
        _count: { select: { orders: true, prescriptions: true } },
      },
    });

    if (!customer) return errorResponse('Customer not found', 404);
    return successResponse(customer);
  } catch (error: unknown) {
    return handleRouteError(error, 'Admin customer detail error', 'Failed to fetch customer');
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;
    const { isActive } = await parseJsonBody(request, adminCustomerUpdateSchema);

    if (id === admin.id && !isActive) {
      return errorResponse('You cannot deactivate your own account', 409);
    }

    // P2025 (unknown id) maps to 404.
    const user = await prisma.user.update({
      where: { id },
      data: { isActive },
      select: { id: true, name: true, email: true, isActive: true },
    });

    return successResponse(user);
  } catch (error: unknown) {
    return handleRouteError(error, 'Admin customer update error', 'Failed to update customer');
  }
}

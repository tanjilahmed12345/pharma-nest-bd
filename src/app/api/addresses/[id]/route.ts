import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { successResponse, errorResponse } from '@/lib/api-utils';
import { handleRouteError, parseJsonBody } from '@/lib/server/http';
import { addressUpdateSchema } from '@/lib/server/schemas';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const data = await parseJsonBody(request, addressUpdateSchema);

    const address = await prisma.$transaction(async (tx) => {
      // Verify ownership
      const existing = await tx.address.findFirst({
        where: { id, userId: user.id },
        select: { id: true },
      });
      if (!existing) return null;

      if (data.isDefault) {
        await tx.address.updateMany({
          where: { userId: user.id, isDefault: true, id: { not: id } },
          data: { isDefault: false },
        });
      }

      // Explicit allow-list: only fields the client actually sent are written.
      return tx.address.update({
        where: { id },
        data: {
          fullName: data.fullName,
          phone: data.phone,
          alternatePhone: data.alternatePhone,
          division: data.division,
          district: data.district,
          upazila: data.upazila,
          postcode: data.postcode,
          area: data.area,
          addressLine: data.addressLine,
          houseFlat: data.houseFlat,
          landmark: data.landmark,
          deliveryNote: data.deliveryNote,
          isDefault: data.isDefault,
        },
      });
    });

    if (!address) return errorResponse('Address not found', 404);
    return successResponse(address);
  } catch (error: unknown) {
    return handleRouteError(error, 'Address update error', 'Failed to update address');
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    const existing = await prisma.address.findFirst({
      where: { id, userId: user.id },
      select: { id: true },
    });
    if (!existing) return errorResponse('Address not found', 404);

    // An address referenced by an order cannot be deleted (FK restrict): the helper maps P2003 to 409.
    await prisma.address.delete({ where: { id } });
    return successResponse({ message: 'Address deleted' });
  } catch (error: unknown) {
    return handleRouteError(error, 'Address delete error', 'Failed to delete address');
  }
}

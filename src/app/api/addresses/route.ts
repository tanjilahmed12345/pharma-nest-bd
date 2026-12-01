import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { successResponse } from '@/lib/api-utils';
import { handleRouteError, parseJsonBody } from '@/lib/server/http';
import { addressCreateSchema } from '@/lib/server/schemas';

export async function GET() {
  try {
    const user = await requireAuth();

    const addresses = await prisma.address.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });

    return successResponse(addresses);
  } catch (error: unknown) {
    return handleRouteError(error, 'Addresses get error', 'Failed to fetch addresses');
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    const data = await parseJsonBody(request, addressCreateSchema);

    const address = await prisma.$transaction(async (tx) => {
      // If this is set as default, unset other defaults
      if (data.isDefault) {
        await tx.address.updateMany({
          where: { userId: user.id, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.address.create({
        data: {
          fullName: data.fullName,
          phone: data.phone,
          alternatePhone: data.alternatePhone ?? null,
          division: data.division,
          district: data.district,
          upazila: data.upazila,
          postcode: data.postcode,
          area: data.area,
          addressLine: data.addressLine,
          houseFlat: data.houseFlat,
          landmark: data.landmark ?? null,
          deliveryNote: data.deliveryNote ?? null,
          isDefault: data.isDefault ?? false,
          userId: user.id,
        },
      });
    });

    return successResponse(address, 201);
  } catch (error: unknown) {
    return handleRouteError(error, 'Address create error', 'Failed to create address');
  }
}

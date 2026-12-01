import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { successResponse } from '@/lib/api-utils';
import { handleRouteError } from '@/lib/server/http';

export async function GET() {
  try {
    const user = await requireAuth();

    const items = await prisma.cartItem.findMany({
      where: { userId: user.id },
      include: {
        product: {
          include: { category: { select: { id: true, name: true, slug: true } } },
        },
      },
      orderBy: { addedAt: 'desc' },
    });

    return successResponse(items);
  } catch (error: unknown) {
    return handleRouteError(error, 'Cart get error', 'Failed to fetch cart');
  }
}

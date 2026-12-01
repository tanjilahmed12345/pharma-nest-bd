import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { successResponse } from '@/lib/api-utils';
import { handleRouteError } from '@/lib/server/http';

export async function DELETE() {
  try {
    const user = await requireAuth();

    await prisma.cartItem.deleteMany({ where: { userId: user.id } });

    return successResponse({ message: 'Cart cleared' });
  } catch (error: unknown) {
    return handleRouteError(error, 'Cart clear error', 'Failed to clear cart');
  }
}

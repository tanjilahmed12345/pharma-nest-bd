import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { successResponse, errorResponse } from '@/lib/api-utils';
import { handleRouteError } from '@/lib/server/http';
import { idSchema } from '@/lib/server/schemas';

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const user = await requireAuth();
    const { productId: rawProductId } = await params;
    const productId = idSchema.safeParse(rawProductId);
    if (!productId.success) return errorResponse('Wishlist item not found', 404);

    // A missing row raises P2025, which the helper maps to 404.
    await prisma.wishlistItem.delete({
      where: { userId_productId: { userId: user.id, productId: productId.data } },
    });

    return successResponse({ message: 'Removed from wishlist' });
  } catch (error: unknown) {
    return handleRouteError(error, 'Wishlist remove error', 'Failed to remove from wishlist');
  }
}

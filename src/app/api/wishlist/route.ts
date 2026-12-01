import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { successResponse, errorResponse } from '@/lib/api-utils';
import { handleRouteError, parseJsonBody } from '@/lib/server/http';
import { wishlistToggleSchema } from '@/lib/server/schemas';

export async function GET() {
  try {
    const user = await requireAuth();

    const items = await prisma.wishlistItem.findMany({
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
    return handleRouteError(error, 'Wishlist get error', 'Failed to fetch wishlist');
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    const { productId } = await parseJsonBody(request, wishlistToggleSchema);

    // Toggle wishlist - if exists, remove; if not, add
    const existing = await prisma.wishlistItem.findUnique({
      where: { userId_productId: { userId: user.id, productId } },
    });

    if (existing) {
      await prisma.wishlistItem.delete({ where: { id: existing.id } });
      return successResponse({ added: false, message: 'Removed from wishlist' });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, isActive: true },
    });
    if (!product || !product.isActive) {
      return errorResponse('Product not found', 404);
    }

    await prisma.wishlistItem.create({
      data: { userId: user.id, productId },
    });

    return successResponse({ added: true, message: 'Added to wishlist' }, 201);
  } catch (error: unknown) {
    // A concurrent duplicate toggle raises P2002 -> 409.
    return handleRouteError(error, 'Wishlist toggle error', 'Failed to update wishlist');
  }
}

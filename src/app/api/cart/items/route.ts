import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { successResponse, errorResponse } from '@/lib/api-utils';
import { handleRouteError, parseJsonBody } from '@/lib/server/http';
import { cartAddSchema } from '@/lib/server/schemas';

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    const { productId, quantity } = await parseJsonBody(request, cartAddSchema);

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product || !product.isActive) {
      return errorResponse('Product not found', 404);
    }

    if (product.stockQty < quantity) {
      return errorResponse('Insufficient stock', 409);
    }

    const item = await prisma.cartItem.upsert({
      where: { userId_productId: { userId: user.id, productId } },
      update: { quantity },
      create: { userId: user.id, productId, quantity },
      include: { product: true },
    });

    return successResponse(item, 201);
  } catch (error: unknown) {
    return handleRouteError(error, 'Cart add error', 'Failed to add to cart');
  }
}

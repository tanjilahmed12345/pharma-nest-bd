import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { successResponse, errorResponse } from '@/lib/api-utils';
import { handleRouteError, parseJsonBody } from '@/lib/server/http';
import { cartUpdateSchema, idSchema } from '@/lib/server/schemas';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const user = await requireAuth();
    const { productId: rawProductId } = await params;
    const productId = idSchema.safeParse(rawProductId);
    if (!productId.success) return errorResponse('Cart item not found', 404);
    const { quantity } = await parseJsonBody(request, cartUpdateSchema);

    const existing = await prisma.cartItem.findUnique({
      where: { userId_productId: { userId: user.id, productId: productId.data } },
      include: { product: { select: { stockQty: true, isActive: true } } },
    });
    if (!existing || !existing.product.isActive) {
      return errorResponse('Cart item not found', 404);
    }
    if (existing.product.stockQty < quantity) {
      return errorResponse('Insufficient stock', 409);
    }

    // P2025 (row deleted between the read and the write) maps to 404.
    const item = await prisma.cartItem.update({
      where: { userId_productId: { userId: user.id, productId: productId.data } },
      data: { quantity },
      include: { product: true },
    });

    return successResponse(item);
  } catch (error: unknown) {
    return handleRouteError(error, 'Cart update error', 'Failed to update cart item');
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const user = await requireAuth();
    const { productId: rawProductId } = await params;
    const productId = idSchema.safeParse(rawProductId);
    if (!productId.success) return errorResponse('Cart item not found', 404);

    // A missing row raises P2025, which the helper maps to 404.
    await prisma.cartItem.delete({
      where: { userId_productId: { userId: user.id, productId: productId.data } },
    });

    return successResponse({ message: 'Item removed from cart' });
  } catch (error: unknown) {
    return handleRouteError(error, 'Cart remove error', 'Failed to remove cart item');
  }
}

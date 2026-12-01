import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse } from '@/lib/api-utils';
import { updateProduct } from '@/lib/server/catalog';
import { handleRouteError, parseJsonBody } from '@/lib/server/http';
import { productUpdateSchema } from '@/lib/server/schemas';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });

    if (!product) return errorResponse('Product not found', 404);
    return successResponse(product);
  } catch (error: unknown) {
    return handleRouteError(error, 'Admin product detail error', 'Failed to fetch product');
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const data = await parseJsonBody(request, productUpdateSchema);

    const product = await updateProduct(prisma, { id }, data, { category: true });

    return successResponse(product);
  } catch (error: unknown) {
    return handleRouteError(error, 'Admin product update error', 'Failed to update product');
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    // Products with order history raise P2003, which the helper maps to 409 (deactivate instead).
    await prisma.product.delete({ where: { id } });
    return successResponse({ message: 'Product deleted' });
  } catch (error: unknown) {
    return handleRouteError(error, 'Admin product delete error', 'Failed to delete product');
  }
}

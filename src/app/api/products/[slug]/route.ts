import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse } from '@/lib/api-utils';
import { updateProduct } from '@/lib/server/catalog';
import { handleRouteError, parseJsonBody } from '@/lib/server/http';
import { productUpdateSchema } from '@/lib/server/schemas';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    // Inactive products are hidden from the public endpoint.
    const product = await prisma.product.findFirst({
      where: { slug, isActive: true },
      include: { category: { select: { id: true, name: true, slug: true } } },
    });

    if (!product) {
      return errorResponse('Product not found', 404);
    }

    return successResponse(product);
  } catch (error: unknown) {
    return handleRouteError(error, 'Product detail error', 'Failed to fetch product');
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    await requireAdmin();
    const { slug } = await params;
    const data = await parseJsonBody(request, productUpdateSchema);

    const product = await updateProduct(prisma, { slug }, data);

    return successResponse(product);
  } catch (error: unknown) {
    return handleRouteError(error, 'Product update error', 'Failed to update product');
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    await requireAdmin();
    const { slug } = await params;

    await prisma.product.delete({ where: { slug } });
    return successResponse({ message: 'Product deleted' });
  } catch (error: unknown) {
    return handleRouteError(error, 'Product delete error', 'Failed to delete product');
  }
}

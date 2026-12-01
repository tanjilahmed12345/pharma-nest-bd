import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { successResponse, errorResponse } from '@/lib/api-utils';
import { updateCategory } from '@/lib/server/catalog';
import { handleRouteError, parseJsonBody } from '@/lib/server/http';
import { categoryUpdateSchema } from '@/lib/server/schemas';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    const category = await prisma.category.findUnique({
      where: { slug },
      include: {
        _count: { select: { products: true } },
        children: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
      },
    });

    if (!category) {
      return errorResponse('Category not found', 404);
    }

    return successResponse(category);
  } catch (error: unknown) {
    return handleRouteError(error, 'Category detail error', 'Failed to fetch category');
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    await requireAdmin();
    const { slug } = await params;
    const data = await parseJsonBody(request, categoryUpdateSchema);

    const category = await updateCategory(prisma, { slug }, data);

    return successResponse(category);
  } catch (error: unknown) {
    return handleRouteError(error, 'Category update error', 'Failed to update category');
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    await requireAdmin();
    const { slug } = await params;

    await prisma.category.delete({ where: { slug } });
    return successResponse({ message: 'Category deleted' });
  } catch (error: unknown) {
    return handleRouteError(error, 'Category delete error', 'Failed to delete category');
  }
}

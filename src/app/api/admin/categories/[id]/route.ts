import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { successResponse } from '@/lib/api-utils';
import { updateCategory } from '@/lib/server/catalog';
import { handleRouteError, parseJsonBody } from '@/lib/server/http';
import { categoryUpdateSchema } from '@/lib/server/schemas';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const data = await parseJsonBody(request, categoryUpdateSchema);

    const category = await updateCategory(prisma, { id }, data);
    return successResponse(category);
  } catch (error: unknown) {
    return handleRouteError(error, 'Admin category update error', 'Failed to update category');
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    // Categories with products/children raise P2003 -> 409.
    await prisma.category.delete({ where: { id } });
    return successResponse({ message: 'Category deleted' });
  } catch (error: unknown) {
    return handleRouteError(error, 'Admin category delete error', 'Failed to delete category');
  }
}

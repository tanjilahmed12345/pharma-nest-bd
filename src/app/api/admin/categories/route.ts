import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { successResponse } from '@/lib/api-utils';
import { createCategory } from '@/lib/server/catalog';
import { handleRouteError, parseJsonBody } from '@/lib/server/http';
import { categoryCreateSchema } from '@/lib/server/schemas';

export async function GET() {
  try {
    await requireAdmin();

    const categories = await prisma.category.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        _count: { select: { products: true } },
        children: { orderBy: { sortOrder: 'asc' } },
      },
    });

    return successResponse(categories);
  } catch (error: unknown) {
    return handleRouteError(error, 'Admin categories error', 'Failed to fetch categories');
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const data = await parseJsonBody(request, categoryCreateSchema);

    const category = await createCategory(prisma, data);
    return successResponse(category, 201);
  } catch (error: unknown) {
    return handleRouteError(error, 'Admin category create error', 'Failed to create category');
  }
}

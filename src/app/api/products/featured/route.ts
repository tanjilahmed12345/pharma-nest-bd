import { prisma } from '@/lib/db';
import { successResponse } from '@/lib/api-utils';
import { handleRouteError } from '@/lib/server/http';

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      where: { isFeatured: true, isActive: true },
      take: 12,
      orderBy: { createdAt: 'desc' },
      include: { category: { select: { id: true, name: true, slug: true } } },
    });

    return successResponse(products);
  } catch (error: unknown) {
    return handleRouteError(error, 'Featured products error', 'Failed to fetch featured products');
  }
}

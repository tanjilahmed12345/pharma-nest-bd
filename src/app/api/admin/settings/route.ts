import { prisma } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { successResponse } from '@/lib/api-utils';
import { handleRouteError, parseJsonBody } from '@/lib/server/http';
import { settingsUpdateSchema } from '@/lib/server/schemas';

export async function GET() {
  try {
    await requireAdmin();

    let settings = await prisma.storeSetting.findFirst();

    // Create default settings if none exist
    if (!settings) {
      settings = await prisma.storeSetting.create({ data: {} });
    }

    return successResponse(settings);
  } catch (error: unknown) {
    return handleRouteError(error, 'Settings get error', 'Failed to fetch settings');
  }
}

export async function PUT(request: Request) {
  try {
    await requireAdmin();
    const data = await parseJsonBody(request, settingsUpdateSchema);

    let settings = await prisma.storeSetting.findFirst();

    if (settings) {
      settings = await prisma.storeSetting.update({
        where: { id: settings.id },
        data,
      });
    } else {
      settings = await prisma.storeSetting.create({ data });
    }

    return successResponse(settings);
  } catch (error: unknown) {
    return handleRouteError(error, 'Settings update error', 'Failed to update settings');
  }
}

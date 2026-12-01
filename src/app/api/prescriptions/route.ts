import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import { successResponse, paginatedResponse, getPaginationParams } from '@/lib/api-utils';
import { handleRouteError, parseJsonBody } from '@/lib/server/http';
import { prescriptionCreateSchema } from '@/lib/server/schemas';

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const searchParams = request.nextUrl.searchParams;
    const { page, pageSize, skip } = getPaginationParams(searchParams);

    const [prescriptions, total] = await Promise.all([
      prisma.prescription.findMany({
        where: { userId: user.id },
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.prescription.count({ where: { userId: user.id } }),
    ]);

    return paginatedResponse(prescriptions, total, page, pageSize);
  } catch (error: unknown) {
    return handleRouteError(error, 'Prescriptions list error', 'Failed to fetch prescriptions');
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    const data = await parseJsonBody(request, prescriptionCreateSchema);

    // status, reviewedBy, pharmacistNote and userId are never taken from the client.
    const prescription = await prisma.prescription.create({
      data: {
        userId: user.id,
        imageUrl: data.imageUrl,
        fileName: data.fileName ?? 'prescription.jpg',
        patientName: data.patientName,
        doctorName: data.doctorName,
        issueDate: data.issueDate ?? new Date().toISOString(),
        notes: data.notes || null,
        status: 'pending',
      },
    });

    return successResponse(prescription, 201);
  } catch (error: unknown) {
    return handleRouteError(error, 'Prescription create error', 'Failed to upload prescription');
  }
}

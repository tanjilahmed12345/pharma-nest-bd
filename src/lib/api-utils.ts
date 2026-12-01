import { NextResponse } from 'next/server';

export function successResponse<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function errorResponse(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message }, { status });
}

export function paginatedResponse<T>(
  data: T[],
  total: number,
  page: number,
  pageSize: number,
) {
  return NextResponse.json({
    success: true,
    data,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  });
}

export function getPaginationParams(searchParams: URLSearchParams) {
  // parseInt of garbage is NaN, which Prisma rejects (500): fall back to defaults.
  const rawPage = parseInt(searchParams.get('page') || '1', 10);
  const rawSize = parseInt(searchParams.get('pageSize') || '12', 10);
  const page = Math.min(10_000, Math.max(1, Number.isFinite(rawPage) ? rawPage : 1));
  const pageSize = Math.min(100, Math.max(1, Number.isFinite(rawSize) ? rawSize : 12));
  const skip = (page - 1) * pageSize;
  return { page, pageSize, skip };
}

import { ZodError, type ZodType } from 'zod';
import { errorResponse } from '@/lib/api-utils';
import { AppError } from '@/lib/utils/app-error';

const MAX_BODY_CHARS = 100_000;

interface PrismaLikeError {
  name: string;
  code: string;
}

function isPrismaKnownError(error: unknown): error is PrismaLikeError {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { name?: unknown }).name === 'PrismaClientKnownRequestError' &&
    typeof (error as { code?: unknown }).code === 'string'
  );
}

function summarizeZodError(error: ZodError): string {
  const parts = error.issues.slice(0, 5).map((issue) => {
    const path = issue.path.join('.');
    const message = issue.message.slice(0, 100);
    return path ? `${path}: ${message}` : message;
  });
  return `Invalid request: ${parts.join('; ')}`;
}

/**
 * Read a JSON body with a size cap and validate it against a zod schema.
 * Throws AppError(400) on malformed JSON or schema violations.
 */
export async function parseJsonBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  let text: string;
  try {
    text = await request.text();
  } catch {
    throw AppError.badRequest('Invalid request body');
  }
  if (text.length > MAX_BODY_CHARS) {
    throw new AppError('Request body too large', 'PAYLOAD_TOO_LARGE', 413);
  }

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw AppError.badRequest('Invalid JSON body');
  }

  const result = schema.safeParse(json);
  if (!result.success) {
    throw AppError.badRequest(summarizeZodError(result.error));
  }
  return result.data;
}

/** Validate a URL path/query value. Throws AppError(400) on failure. */
export function parseValue<T>(schema: ZodType<T>, value: unknown, label: string): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw AppError.badRequest(`Invalid ${label}`);
  }
  return result.data;
}

/**
 * Single place that turns anything thrown in a route handler into a safe
 * response. Messages from AppError are written by us and safe to return;
 * everything else is logged (name and code only, never the raw message, which
 * for Prisma errors embeds query arguments) and answered generically.
 */
export function handleRouteError(error: unknown, label: string, fallbackMessage = 'Internal server error') {
  if (error instanceof AppError) {
    return errorResponse(error.message, error.statusCode);
  }

  if (error instanceof ZodError) {
    return errorResponse(summarizeZodError(error), 400);
  }

  // Contract of requireAuth/requireAdmin in src/lib/auth.ts.
  if (error instanceof Error) {
    if (error.message === 'Unauthorized') return errorResponse('Unauthorized', 401);
    if (error.message === 'Forbidden') return errorResponse('Forbidden', 403);
  }

  if (isPrismaKnownError(error)) {
    switch (error.code) {
      case 'P2025':
        return errorResponse('Resource not found', 404);
      case 'P2002':
        return errorResponse('Resource already exists', 409);
      case 'P2003':
        return errorResponse('Operation conflicts with related records', 409);
      default:
        console.error(`${label}: database error`, { code: error.code });
        return errorResponse(fallbackMessage, 500);
    }
  }

  if (error instanceof Error) {
    // Prisma messages embed query arguments (possible personal data), so log only the class for those.
    const detail = error.name.startsWith('PrismaClient')
      ? { name: error.name }
      : { name: error.name, message: error.message.slice(0, 300) };
    console.error(`${label}:`, detail);
  } else {
    console.error(`${label}:`, { type: typeof error });
  }
  return errorResponse(fallbackMessage, 500);
}

export function isPrismaError(error: unknown, code: string): boolean {
  return isPrismaKnownError(error) && error.code === code;
}

/** Best-effort client IP. Only trustworthy behind a proxy that overwrites these headers (Vercel does). */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const real = request.headers.get('x-real-ip');
  if (real) return real.trim().slice(0, 64);
  return 'unknown';
}

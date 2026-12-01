import { prisma } from '@/lib/db';
import { findUserByEmail, hashPassword, setAuthCookie, signToken } from '@/lib/auth';
import { successResponse, errorResponse } from '@/lib/api-utils';
import { checkIpEmailLimit, checkIpLimit } from '@/lib/auth-rate-limit';
import { firstIssueMessage, serverRegisterSchema } from '@/lib/auth-validation';
import { readJsonBody } from '@/lib/request-body';

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'P2002';
}

export async function POST(request: Request) {
  try {
    const limited = checkIpLimit(request, 'register');
    if (limited) return limited;

    const body = await readJsonBody(request);
    if (!body.ok) return body.response;

    const parsed = serverRegisterSchema.safeParse(body.data);
    if (!parsed.success) {
      return errorResponse(firstIssueMessage(parsed.error));
    }
    const { name, email, phone, password } = parsed.data;

    const emailLimited = checkIpEmailLimit(request, 'register', email);
    if (emailLimited) return emailLimited;

    const existing = await findUserByEmail(email);
    if (existing) {
      return errorResponse('Email already registered', 409);
    }

    const hashedPassword = await hashPassword(password);

    let user;
    try {
      user = await prisma.user.create({
        data: { name, email, phone, password: hashedPassword },
        select: {
          id: true, email: true, name: true, phone: true,
          role: true, avatar: true, isActive: true,
          createdAt: true, updatedAt: true,
        },
      });
    } catch (error) {
      // Lost a race with a concurrent registration of the same email.
      if (isUniqueViolation(error)) return errorResponse('Email already registered', 409);
      throw error;
    }

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    await setAuthCookie(token);

    return successResponse({ user }, 201);
  } catch (error) {
    console.error('Register error:', error);
    return errorResponse('Registration failed', 500);
  }
}

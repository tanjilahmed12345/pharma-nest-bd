import {
  DUMMY_PASSWORD_HASH,
  findUserByEmail,
  setAuthCookie,
  signToken,
  verifyPassword,
} from '@/lib/auth';
import { successResponse, errorResponse } from '@/lib/api-utils';
import { checkIpEmailLimit, checkIpLimit, clearIpEmailLimit } from '@/lib/auth-rate-limit';
import { firstIssueMessage, serverLoginSchema } from '@/lib/auth-validation';
import { readJsonBody } from '@/lib/request-body';

const INVALID_CREDENTIALS = 'Invalid email or password';

export async function POST(request: Request) {
  try {
    const limited = checkIpLimit(request, 'login');
    if (limited) return limited;

    const body = await readJsonBody(request);
    if (!body.ok) return body.response;

    const parsed = serverLoginSchema.safeParse(body.data);
    if (!parsed.success) {
      return errorResponse(firstIssueMessage(parsed.error));
    }
    const { email, password } = parsed.data;

    const emailLimited = checkIpEmailLimit(request, 'login', email);
    if (emailLimited) return emailLimited;

    const user = await findUserByEmail(email);

    // Always run exactly one bcrypt compare, against a dummy hash when the user
    // does not exist, so response time does not reveal which emails are registered.
    const passwordMatches = await verifyPassword(password, user?.password ?? DUMMY_PASSWORD_HASH);
    if (!user || !passwordMatches) {
      return errorResponse(INVALID_CREDENTIALS, 401);
    }

    // Only someone who proved knowledge of the password learns the account is disabled.
    if (!user.isActive) {
      return errorResponse('Account is deactivated', 403);
    }

    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    await setAuthCookie(token);
    clearIpEmailLimit(request, 'login', email);

    // Strip the hash explicitly so it can never reach the response.
    const publicUser: Partial<typeof user> = { ...user };
    delete publicUser.password;
    return successResponse({ user: publicUser });
  } catch (error) {
    console.error('Login error:', error);
    return errorResponse('Login failed', 500);
  }
}

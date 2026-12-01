import { findUserByEmail } from '@/lib/auth';
import { successResponse, errorResponse } from '@/lib/api-utils';
import { checkIpEmailLimit, checkIpLimit } from '@/lib/auth-rate-limit';
import { firstIssueMessage, serverForgotPasswordSchema } from '@/lib/auth-validation';
import { readJsonBody } from '@/lib/request-body';

export async function POST(request: Request) {
  try {
    const limited = checkIpLimit(request, 'forgotPassword');
    if (limited) return limited;

    const body = await readJsonBody(request);
    if (!body.ok) return body.response;

    const parsed = serverForgotPasswordSchema.safeParse(body.data);
    if (!parsed.success) {
      return errorResponse(firstIssueMessage(parsed.error));
    }
    const { email } = parsed.data;

    const emailLimited = checkIpEmailLimit(request, 'forgotPassword', email);
    if (emailLimited) return emailLimited;

    // Look the user up (so response timing is not skewed by skipping it later),
    // but never reveal whether the account exists.
    await findUserByEmail(email);

    // TODO: send the password reset email once a mail provider is configured.
    return successResponse({ message: 'If an account exists, a reset link has been sent.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    return errorResponse('Request failed', 500);
  }
}

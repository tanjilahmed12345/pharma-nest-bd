import { successResponse } from '@/lib/api-utils';
import { clearAuthCookie } from '@/lib/auth';

export async function POST() {
  await clearAuthCookie();
  return successResponse({ message: 'Logged out' });
}

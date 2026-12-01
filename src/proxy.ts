import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { AUTH_COOKIE } from '@/lib/jwt';
import { evaluateGate } from '@/lib/proxy-gate';

/**
 * Next 16 proxy (the former middleware). Redirects visitors without a valid
 * session cookie away from /admin, /account and /checkout. Authorization (admin
 * role, account state) is still enforced by the API handlers.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const decision = evaluateGate(pathname, search, request.cookies.get(AUTH_COOKIE)?.value);

  if (decision.action === 'next') return NextResponse.next();

  const response = NextResponse.redirect(new URL(decision.location, request.url));
  if (decision.clearCookie) response.cookies.delete(AUTH_COOKIE);
  return response;
}

// Matchers must be static strings. Keep in step with PROTECTED_PREFIXES.
export const config = {
  matcher: ['/admin/:path*', '/account/:path*', '/checkout/:path*'],
};

import { verifyToken } from './jwt';

/** Path prefixes that require a signed-in user. Keep in step with `config.matcher` in src/proxy.ts. */
export const PROTECTED_PREFIXES = ['/admin', '/account', '/checkout'] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export type GateDecision =
  | { action: 'next' }
  | { action: 'redirect'; location: string; clearCookie: boolean };

/**
 * Pure access decision for the proxy. A request passes only if the path is not
 * protected or it carries a cookie whose JWT verifies (HS256, signature and
 * expiry). It deliberately does not check roles or hit the database: the admin
 * role and account state are enforced server-side by every API handler, so this
 * gate is UX (skip rendering a shell that would just bounce) plus defence in depth.
 */
export function evaluateGate(pathname: string, search: string, token: string | undefined): GateDecision {
  if (!isProtectedPath(pathname)) return { action: 'next' };

  const loginUrl = (clearCookie: boolean): GateDecision => ({
    action: 'redirect',
    location: `/login?next=${encodeURIComponent(`${pathname}${search}`)}`,
    clearCookie,
  });

  if (!token) return loginUrl(false);
  if (!verifyToken(token)) return loginUrl(true);
  return { action: 'next' };
}

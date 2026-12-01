/**
 * Returns `candidate` only if it is a same-origin, app-relative path
 * ("/account/orders?x=1"). Anything else (absolute URLs, protocol-relative
 * "//evil.com", backslash tricks, control characters) yields the fallback.
 * Used for the post-login `next` parameter to prevent open redirects.
 */
export function safeNextPath(candidate: string | null | undefined, fallback: string): string {
  if (!candidate) return fallback;
  if (candidate.length > 2048) return fallback;
  if (!candidate.startsWith('/')) return fallback;
  if (candidate.startsWith('//') || candidate.includes('\\')) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(candidate)) return fallback;
  // Never bounce back into the auth pages.
  if (/^\/(login|register|forgot-password)(\/|\?|#|$)/.test(candidate)) return fallback;
  return candidate;
}

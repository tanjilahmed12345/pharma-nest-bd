import { NextResponse } from 'next/server';
import { AUTH_LIMITS, getClientIp, rateLimit, resetRateLimit } from './rate-limit';

type Bucket = keyof typeof AUTH_LIMITS;

function tooManyRequests(retryAfterSeconds: number) {
  return NextResponse.json(
    { success: false, error: 'Too many attempts. Please try again later.' },
    { status: 429, headers: { 'Retry-After': String(retryAfterSeconds) } },
  );
}

/** Coarse per-IP check. Run before reading the body so floods are cheap to reject. */
export function checkIpLimit(request: Request, bucket: Bucket): NextResponse | null {
  const ip = getClientIp(request);
  const result = rateLimit(`${bucket}:ip:${ip}`, AUTH_LIMITS[bucket].perIp);
  return result.allowed ? null : tooManyRequests(result.retryAfterSeconds);
}

/**
 * Per IP+email and email-only checks, run once the (normalised) email is known
 * and before any bcrypt work. The email-only counter ignores the IP entirely, so
 * rotating spoofed IPs cannot give unlimited guesses against one account.
 * Trade-off: someone who knows an email can also exhaust its email-only budget
 * (a temporary lockout of guesses, not of the account's existing session).
 * Successful logins do not reset the email-only counter.
 */
export function checkIpEmailLimit(request: Request, bucket: Bucket, email: string): NextResponse | null {
  const byIpEmail = rateLimit(ipEmailKey(request, bucket, email), AUTH_LIMITS[bucket].perIpEmail);
  if (!byIpEmail.allowed) return tooManyRequests(byIpEmail.retryAfterSeconds);
  const byEmail = rateLimit(emailKey(bucket, email), AUTH_LIMITS[bucket].perEmail);
  return byEmail.allowed ? null : tooManyRequests(byEmail.retryAfterSeconds);
}

export function clearIpEmailLimit(request: Request, bucket: Bucket, email: string): void {
  resetRateLimit(ipEmailKey(request, bucket, email));
}

function emailKey(bucket: Bucket, email: string): string {
  return `${bucket}:email:${email}`;
}

function ipEmailKey(request: Request, bucket: Bucket, email: string): string {
  return `${bucket}:ip-email:${getClientIp(request)}:${email}`;
}

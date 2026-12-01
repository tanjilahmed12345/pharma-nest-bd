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

/** Per IP+email check, run once the (normalised) email is known and before any bcrypt work. */
export function checkIpEmailLimit(request: Request, bucket: Bucket, email: string): NextResponse | null {
  const result = rateLimit(ipEmailKey(request, bucket, email), AUTH_LIMITS[bucket].perIpEmail);
  return result.allowed ? null : tooManyRequests(result.retryAfterSeconds);
}

export function clearIpEmailLimit(request: Request, bucket: Bucket, email: string): void {
  resetRateLimit(ipEmailKey(request, bucket, email));
}

function ipEmailKey(request: Request, bucket: Bucket, email: string): string {
  return `${bucket}:ip-email:${getClientIp(request)}:${email}`;
}

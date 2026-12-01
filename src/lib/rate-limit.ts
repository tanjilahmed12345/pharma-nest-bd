/**
 * In-memory sliding-window rate limiter.
 *
 * LIMITATION: state lives in the memory of one server instance. On Vercel
 * (serverless) every warm instance keeps its own counters and they are lost on
 * cold start, so the effective limit is "per instance", not global. This is a
 * best-effort brake on brute force and bcrypt CPU abuse, not a hard guarantee.
 * Moving to a shared store (Redis / Upstash) later only needs `rateLimit` to
 * be swapped; callers would not change.
 */

export interface RateLimitOptions {
  /** Max hits allowed inside the window. */
  limit: number;
  /** Window length in milliseconds. */
  windowMs: number;
  /** Injectable clock for tests. */
  now?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  /** Seconds until the oldest hit leaves the window (0 when allowed). */
  retryAfterSeconds: number;
}

const MAX_TRACKED_KEYS = 10_000;
const hits = new Map<string, number[]>();

function prune(now: number, windowMs: number, timestamps: number[]): number[] {
  const cutoff = now - windowMs;
  let i = 0;
  while (i < timestamps.length && timestamps[i] <= cutoff) i++;
  return i === 0 ? timestamps : timestamps.slice(i);
}

function evictIfNeeded(now: number, windowMs: number) {
  if (hits.size < MAX_TRACKED_KEYS) return;
  for (const [key, timestamps] of hits) {
    const kept = prune(now, windowMs, timestamps);
    if (kept.length === 0) hits.delete(key);
  }
  // Still full of live keys: drop the oldest-inserted entries (Map keeps insertion order).
  while (hits.size >= MAX_TRACKED_KEYS) {
    const oldest = hits.keys().next().value;
    if (oldest === undefined) break;
    hits.delete(oldest);
  }
}

/** Records one hit for `key` and reports whether it is within the limit. Denied hits are not counted. */
export function rateLimit(key: string, { limit, windowMs, now = Date.now() }: RateLimitOptions): RateLimitResult {
  const current = prune(now, windowMs, hits.get(key) ?? []);

  if (current.length >= limit) {
    hits.set(key, current);
    const retryAfterMs = current[0] + windowMs - now;
    return { allowed: false, remaining: 0, retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)) };
  }

  if (!hits.has(key)) evictIfNeeded(now, windowMs);
  current.push(now);
  hits.set(key, current);
  return { allowed: true, remaining: limit - current.length, retryAfterSeconds: 0 };
}

/** Clears a key, e.g. after a successful login. */
export function resetRateLimit(key: string): void {
  hits.delete(key);
}

/** Test helper. */
export function clearAllRateLimits(): void {
  hits.clear();
}

/**
 * Best-effort client IP. On Vercel `x-forwarded-for` is set by the platform, so
 * the first entry is the real client. Behind other proxies it can be spoofed,
 * which only lets a caller pick its own bucket; the per-IP+email key still
 * limits attempts against one account from one apparent source.
 */
export function getClientIp(request: Request): string {
  const real = request.headers.get('x-real-ip');
  if (real) return real.trim().slice(0, 64);
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  return 'unknown';
}

export const AUTH_LIMITS = {
  login: { perIpEmail: { limit: 5, windowMs: 15 * 60_000 }, perIp: { limit: 30, windowMs: 15 * 60_000 } },
  register: { perIpEmail: { limit: 3, windowMs: 60 * 60_000 }, perIp: { limit: 10, windowMs: 60 * 60_000 } },
  forgotPassword: { perIpEmail: { limit: 3, windowMs: 60 * 60_000 }, perIp: { limit: 10, windowMs: 60 * 60_000 } },
} as const;

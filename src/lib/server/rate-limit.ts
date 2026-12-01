/**
 * Fixed-window in-memory rate limiter.
 *
 * Limits: state is per server instance (per serverless container), so the real
 * ceiling is limit x instances and it resets on a cold start. It is a speed bump
 * against enumeration, not a substitute for a shared store (Redis/Upstash).
 */
export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  /** Seconds until the window resets (only meaningful when blocked). */
  retryAfterSeconds: number;
}

export interface RateLimiter {
  hit(key: string): RateLimitResult;
  reset(): void;
}

export function createRateLimiter(options: {
  limit: number;
  windowMs: number;
  maxKeys?: number;
  now?: () => number;
}): RateLimiter {
  const { limit, windowMs, maxKeys = 10_000, now = Date.now } = options;
  const windows = new Map<string, { count: number; resetAt: number }>();

  function prune(current: number) {
    for (const [key, entry] of windows) {
      if (entry.resetAt <= current) windows.delete(key);
    }
    // Still too big (many distinct live keys): drop the oldest to bound memory.
    while (windows.size >= maxKeys) {
      const oldest = windows.keys().next().value;
      if (oldest === undefined) break;
      windows.delete(oldest);
    }
  }

  return {
    hit(key) {
      const current = now();
      let entry = windows.get(key);
      if (!entry || entry.resetAt <= current) {
        if (windows.size >= maxKeys) prune(current);
        entry = { count: 0, resetAt: current + windowMs };
        windows.set(key, entry);
      }
      entry.count += 1;
      const allowed = entry.count <= limit;
      return {
        allowed,
        remaining: Math.max(0, limit - entry.count),
        retryAfterSeconds: allowed ? 0 : Math.max(1, Math.ceil((entry.resetAt - current) / 1000)),
      };
    },
    reset() {
      windows.clear();
    },
  };
}

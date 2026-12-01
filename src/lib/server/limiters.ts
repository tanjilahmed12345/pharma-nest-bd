import { createRateLimiter } from '@/lib/server/rate-limit';

// Module-level so the window survives across requests on a warm instance.
// Route files cannot export these (Next.js only allows handler exports).

/** Public order tracking: 15 lookups per IP per 10 minutes. */
export const trackRateLimiter = createRateLimiter({ limit: 15, windowMs: 10 * 60 * 1000 });

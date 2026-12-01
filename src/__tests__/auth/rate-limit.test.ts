import { beforeEach, describe, expect, it } from 'vitest';
import { clearAllRateLimits, getClientIp, rateLimit, resetRateLimit } from '@/lib/rate-limit';

const opts = { limit: 3, windowMs: 1000 };

describe('rateLimit (sliding window)', () => {
  beforeEach(() => clearAllRateLimits());

  it('allows up to the limit then blocks with a retry-after', () => {
    expect(rateLimit('k', { ...opts, now: 0 }).allowed).toBe(true);
    expect(rateLimit('k', { ...opts, now: 10 }).allowed).toBe(true);
    const third = rateLimit('k', { ...opts, now: 20 });
    expect(third).toMatchObject({ allowed: true, remaining: 0 });
    const blocked = rateLimit('k', { ...opts, now: 30 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(1);
  });

  it('slides: hits expire individually, not all at once', () => {
    rateLimit('k', { ...opts, now: 0 });
    rateLimit('k', { ...opts, now: 600 });
    rateLimit('k', { ...opts, now: 700 });
    expect(rateLimit('k', { ...opts, now: 900 }).allowed).toBe(false);
    // the first hit (t=0) has left the window at t=1001, the others have not
    expect(rateLimit('k', { ...opts, now: 1001 }).allowed).toBe(true);
    expect(rateLimit('k', { ...opts, now: 1002 }).allowed).toBe(false);
  });

  it('does not count denied hits against the window', () => {
    for (let i = 0; i < 3; i++) rateLimit('k', { ...opts, now: i });
    for (let i = 0; i < 50; i++) rateLimit('k', { ...opts, now: 100 + i });
    expect(rateLimit('k', { ...opts, now: 1003 }).allowed).toBe(true);
  });

  it('isolates keys and supports reset', () => {
    for (let i = 0; i < 3; i++) rateLimit('a', { ...opts, now: i });
    expect(rateLimit('a', { ...opts, now: 5 }).allowed).toBe(false);
    expect(rateLimit('b', { ...opts, now: 5 }).allowed).toBe(true);
    resetRateLimit('a');
    expect(rateLimit('a', { ...opts, now: 6 }).allowed).toBe(true);
  });
});

describe('getClientIp', () => {
  it('prefers x-real-ip, then the first x-forwarded-for entry, then unknown', () => {
    expect(getClientIp(new Request('http://x', { headers: { 'x-real-ip': '9.9.9.9', 'x-forwarded-for': '1.1.1.1' } }))).toBe('9.9.9.9');
    expect(getClientIp(new Request('http://x', { headers: { 'x-forwarded-for': '1.1.1.1, 2.2.2.2' } }))).toBe('1.1.1.1');
    expect(getClientIp(new Request('http://x'))).toBe('unknown');
  });
});

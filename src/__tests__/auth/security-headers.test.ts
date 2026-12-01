import { describe, expect, it } from 'vitest';
import nextConfig from '../../../next.config';

async function headerMap() {
  const rules = await nextConfig.headers!();
  const all = rules.find((r) => r.source === '/:path*');
  expect(all).toBeDefined();
  return new Map(all!.headers.map((h) => [h.key, h.value]));
}

describe('next.config security headers', () => {
  it('sets the required headers on every route', async () => {
    const h = await headerMap();
    expect(h.get('Strict-Transport-Security')).toMatch(/max-age=\d+/);
    expect(h.get('X-Content-Type-Options')).toBe('nosniff');
    expect(h.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(h.get('X-Frame-Options')).toBe('DENY');
    expect(h.get('Permissions-Policy')).toContain('geolocation=()');
    expect(h.get('Content-Security-Policy')).toBeTruthy();
  });

  it('has a CSP that is self-only with no external origins', async () => {
    const csp = (await headerMap()).get('Content-Security-Policy')!;
    expect(csp).toContain("default-src 'self'");
    expect(csp).toMatch(/script-src 'self' 'unsafe-inline'/);
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).not.toMatch(/https?:\/\//);
    expect(csp).not.toContain('*');
  });

  it('does not advertise the framework', () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });
});

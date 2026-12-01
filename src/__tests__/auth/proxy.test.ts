import jwt from 'jsonwebtoken';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { config, proxy } from '@/proxy';
import { evaluateGate, isProtectedPath, PROTECTED_PREFIXES } from '@/lib/proxy-gate';

const SECRET = 's'.repeat(40);
const good = () => jwt.sign({ userId: 'u', email: 'a@b.co', role: 'customer' }, SECRET, { algorithm: 'HS256' });

beforeEach(() => vi.stubEnv('JWT_SECRET', SECRET));
afterEach(() => vi.unstubAllEnvs());

function run(path: string, token?: string) {
  const headers: Record<string, string> = token ? { cookie: `token=${token}` } : {};
  return proxy(new NextRequest(`http://localhost${path}`, { headers }));
}

describe('proxy gate', () => {
  it('protects /admin, /account and /checkout (and subpaths) only', () => {
    for (const p of ['/admin', '/admin/orders', '/account/profile', '/checkout']) expect(isProtectedPath(p)).toBe(true);
    for (const p of ['/', '/shop', '/login', '/accountant', '/administrator', '/api/auth/me', '/cart']) expect(isProtectedPath(p)).toBe(false);
  });

  it('matcher covers every protected prefix', () => {
    for (const prefix of PROTECTED_PREFIXES) expect(config.matcher).toContain(`${prefix}/:path*`);
  });

  it('redirects to /login?next= when there is no cookie', () => {
    const res = run('/admin/orders?page=2');
    expect(res.status).toBe(307);
    const loc = new URL(res.headers.get('location')!);
    expect(loc.pathname).toBe('/login');
    expect(loc.searchParams.get('next')).toBe('/admin/orders?page=2');
  });

  it('redirects and clears the cookie when the JWT is invalid, wrong-alg or expired', () => {
    const bad = [
      'garbage',
      jwt.sign({ userId: 'u', email: 'a@b.co', role: 'customer' }, 'z'.repeat(40), { algorithm: 'HS256' }),
      jwt.sign({ userId: 'u', email: 'a@b.co', role: 'customer' }, SECRET, { algorithm: 'HS512' }),
      jwt.sign({ userId: 'u', email: 'a@b.co', role: 'customer' }, SECRET, { algorithm: 'HS256', expiresIn: -5 }),
    ];
    for (const token of bad) {
      const res = run('/account', token);
      expect(res.status).toBe(307);
      expect(res.headers.get('set-cookie')).toMatch(/token=;/);
    }
  });

  it('lets a valid session through and ignores public paths', () => {
    const res = run('/checkout', good());
    expect(res.status).toBe(200);
    expect(res.headers.get('location')).toBeNull();
    expect(run('/shop').status).toBe(200);
  });

  it('evaluateGate fails closed when JWT_SECRET is missing', () => {
    const token = good();
    vi.stubEnv('JWT_SECRET', '');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(evaluateGate('/account', '', token).action).toBe('redirect');
    vi.restoreAllMocks();
  });
});

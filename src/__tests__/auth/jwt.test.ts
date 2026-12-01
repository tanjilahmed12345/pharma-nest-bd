import jwt from 'jsonwebtoken';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { signToken, verifyToken } from '@/lib/jwt';

const SECRET = 'x'.repeat(40);
const payload = { userId: 'u1', email: 'a@b.co', role: 'customer' as const };

describe('jwt', () => {
  beforeEach(() => {
    vi.stubEnv('JWT_SECRET', SECRET);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('signs HS256 and round-trips the payload', () => {
    const token = signToken(payload);
    expect(jwt.decode(token, { complete: true })?.header.alg).toBe('HS256');
    expect(verifyToken(token)).toEqual(payload);
  });

  it('rejects tokens signed with another algorithm using the same secret', () => {
    const hs512 = jwt.sign(payload, SECRET, { algorithm: 'HS512' });
    expect(verifyToken(hs512)).toBeNull();
  });

  it('rejects alg=none tokens', () => {
    const none = jwt.sign(payload, '', { algorithm: 'none' });
    expect(verifyToken(none)).toBeNull();
  });

  it('rejects wrong secret, expired and malformed tokens', () => {
    expect(verifyToken(jwt.sign(payload, 'y'.repeat(40), { algorithm: 'HS256' }))).toBeNull();
    expect(verifyToken(jwt.sign(payload, SECRET, { algorithm: 'HS256', expiresIn: -10 }))).toBeNull();
    expect(verifyToken('not.a.jwt')).toBeNull();
  });

  it('rejects a valid signature with a malformed payload', () => {
    expect(verifyToken(jwt.sign({ userId: 1 }, SECRET, { algorithm: 'HS256' }))).toBeNull();
  });

  it('fails closed when JWT_SECRET is missing (no fallback secret)', () => {
    const token = signToken(payload);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubEnv('JWT_SECRET', '');
    expect(() => signToken(payload)).toThrow('JWT_SECRET');
    expect(verifyToken(token)).toBeNull();
    // the old hard-coded fallback must not validate anything
    expect(verifyToken(jwt.sign(payload, 'fallback-secret-change-me', { algorithm: 'HS256' }))).toBeNull();
  });
});

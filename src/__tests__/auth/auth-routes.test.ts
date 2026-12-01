import bcryptjs from 'bcryptjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Resolves the user the email lookup finds (or null); drives the $queryRaw + findUnique pair in findUserByEmail.
const lookupUser = vi.fn();
let found: { id: string } | null = null;
const queryRaw = vi.fn(async (...args: [TemplateStringsArray, ...unknown[]]) => {
  found = await lookupUser(args[1]);
  return found ? [{ id: found.id }] : [];
});
const findUnique = vi.fn(async () => found);
const create = vi.fn();
const cookieSet = vi.fn();
const cookieDelete = vi.fn();

vi.mock('@/lib/db', () => ({ prisma: { $queryRaw: queryRaw, user: { create, findUnique } } }));
vi.mock('next/headers', () => ({
  cookies: async () => ({ set: cookieSet, delete: cookieDelete, get: vi.fn() }),
}));

const { POST: login } = await import('@/app/api/auth/login/route');
const { POST: register } = await import('@/app/api/auth/register/route');
const { POST: forgot } = await import('@/app/api/auth/forgot-password/route');
const { clearAllRateLimits } = await import('@/lib/rate-limit');

const PASSWORD = 'Correct#Horse1';
const user = {
  id: 'u1',
  email: 'rahim@example.com',
  password: bcryptjs.hashSync(PASSWORD, 4),
  name: 'Rahim',
  phone: '01712345678',
  role: 'customer',
  avatar: null,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

let ipCounter = 0;
function post(path: string, body: unknown, ip = `10.0.0.${++ipCounter}`, raw?: string) {
  return new Request(`http://localhost/api/auth/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-real-ip': ip },
    body: raw ?? JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.stubEnv('JWT_SECRET', 'k'.repeat(40));
  vi.stubEnv('VERCEL', '1'); // forwarded-IP headers are trusted only on Vercel
  clearAllRateLimits();
  lookupUser.mockReset();
  queryRaw.mockClear();
  found = null;
  create.mockReset();
  cookieSet.mockReset();
  cookieDelete.mockReset();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('POST /api/auth/login', () => {
  it('returns the same status and body for unknown user and wrong password, running bcrypt both times', async () => {
    const compare = vi.spyOn(bcryptjs, 'compare');

    lookupUser.mockResolvedValueOnce(null);
    const unknown = await login(post('login', { email: 'ghost@example.com', password: 'Whatever#1' }));
    const unknownBody = await unknown.json();
    expect(compare).toHaveBeenCalledTimes(1);

    lookupUser.mockResolvedValueOnce(user);
    const wrong = await login(post('login', { email: user.email, password: 'Wrong#Password1' }));
    const wrongBody = await wrong.json();
    expect(compare).toHaveBeenCalledTimes(2);

    expect(unknown.status).toBe(401);
    expect(wrong.status).toBe(401);
    expect(unknownBody).toEqual(wrongBody);
    expect(cookieSet).not.toHaveBeenCalled();
  });

  it('compares against a real bcrypt hash even when the user does not exist', async () => {
    const compare = vi.spyOn(bcryptjs, 'compare');
    lookupUser.mockResolvedValueOnce(null);
    await login(post('login', { email: 'ghost@example.com', password: 'x' }));
    const hashArg = compare.mock.calls[0][1] as string;
    expect(hashArg).toMatch(/^\$2[aby]\$12\$/);
  });

  it('checks deactivation only after the password: wrong password on a disabled account is a plain 401', async () => {
    lookupUser.mockResolvedValueOnce({ ...user, isActive: false });
    const wrong = await login(post('login', { email: user.email, password: 'Wrong#Password1' }));
    expect(wrong.status).toBe(401);

    lookupUser.mockResolvedValueOnce({ ...user, isActive: false });
    const right = await login(post('login', { email: user.email, password: PASSWORD }));
    expect(right.status).toBe(403);
    expect(cookieSet).not.toHaveBeenCalled();
  });

  it('normalises the email before lookup', async () => {
    lookupUser.mockResolvedValueOnce(user);
    await login(post('login', { email: '  Rahim@EXAMPLE.com ', password: PASSWORD }));
    // parameterised raw query: the normalised email is a bound value, never part of the SQL text
    const [strings, ...values] = queryRaw.mock.calls[0] as [TemplateStringsArray, ...unknown[]];
    expect(values).toEqual(['rahim@example.com']);
    expect(strings.join('?')).toMatch(/lower\("email"\) = lower\(\?\)/);
    expect(strings.join('')).not.toMatch(/ilike/i);
  });

  it('on success sets an httpOnly cookie and never returns the token or password in the body', async () => {
    lookupUser.mockResolvedValueOnce(user);
    const res = await login(post('login', { email: user.email, password: PASSWORD }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.user.email).toBe(user.email);
    expect(JSON.stringify(json)).not.toMatch(/token|password/i);
    expect(cookieSet).toHaveBeenCalledWith('token', expect.any(String), expect.objectContaining({ httpOnly: true, sameSite: 'lax' }));
  });

  it('treats % and _ in the email as literal characters, never as wildcards', async () => {
    for (const email of ['%', '_', '%@%', 'a\\%']) {
      queryRaw.mockClear();
      lookupUser.mockResolvedValueOnce(null);
      const res = await login(post('login', { email, password: 'x' }));
      expect(res.status).toBe(401);
      const [strings, ...values] = queryRaw.mock.calls[0] as [TemplateStringsArray, ...unknown[]];
      expect(values).toEqual([email]);
      expect(strings.join('')).not.toContain(email);
    }
  });

  it('caps guesses per email across rotating IPs (email-only counter), then 429 before bcrypt', async () => {
    const compare = vi.spyOn(bcryptjs, 'compare');
    lookupUser.mockResolvedValue(null);
    for (let i = 0; i < 20; i++) {
      const res = await login(post('login', { email: 'victim@example.com', password: 'x' }, `198.51.100.${i + 1}`));
      expect(res.status).toBe(401);
    }
    const blocked = await login(post('login', { email: 'victim@example.com', password: 'x' }, '198.51.100.99'));
    expect(blocked.status).toBe(429);
    expect(compare).toHaveBeenCalledTimes(20);
    // other accounts are unaffected
    expect((await login(post('login', { email: 'someone@example.com', password: 'x' }, '198.51.100.99'))).status).toBe(401);
    // 21 real cost-12 bcrypt compares: allow more than the default 5s
  }, 30_000);

  it('cannot be bypassed with spoofed forwarding headers off Vercel: every client shares one bucket', async () => {
    vi.stubEnv('VERCEL', '');
    lookupUser.mockResolvedValue(null);
    for (let i = 0; i < 5; i++) {
      expect((await login(post('login', { email: 'victim@example.com', password: 'x' }, `203.0.113.${i + 1}`))).status).toBe(401);
    }
    expect((await login(post('login', { email: 'victim@example.com', password: 'x' }, '203.0.113.200'))).status).toBe(429);
  });

  it('rejects non-string and missing fields with 400 before touching the database', async () => {
    const res = await login(post('login', { email: { $ne: 1 }, password: 'x' }));
    expect(res.status).toBe(400);
    expect(lookupUser).not.toHaveBeenCalled();
  });

  it('fails closed with 500 and a server log when JWT_SECRET is missing', async () => {
    vi.stubEnv('JWT_SECRET', '');
    lookupUser.mockResolvedValueOnce(user);
    const res = await login(post('login', { email: user.email, password: PASSWORD }));
    expect(res.status).toBe(500);
    expect(cookieSet).not.toHaveBeenCalled();
    expect(JSON.stringify(await res.json())).not.toContain('JWT_SECRET');
  });

  it('rate limits per IP+email with 429 and Retry-After, before running bcrypt', async () => {
    const compare = vi.spyOn(bcryptjs, 'compare');
    lookupUser.mockResolvedValue(null);
    const ip = '203.0.113.7';
    for (let i = 0; i < 5; i++) {
      const ok = await login(post('login', { email: 'victim@example.com', password: 'x' }, ip));
      expect(ok.status).toBe(401);
    }
    const blocked = await login(post('login', { email: 'victim@example.com', password: 'x' }, ip));
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(compare).toHaveBeenCalledTimes(5);

    // another email from the same IP, and the same email from another IP, are separate buckets
    expect((await login(post('login', { email: 'other@example.com', password: 'x' }, ip))).status).toBe(401);
    expect((await login(post('login', { email: 'victim@example.com', password: 'x' }, '203.0.113.8'))).status).toBe(401);
  });

  it('caps the request body size', async () => {
    const big = JSON.stringify({ email: 'a@b.co', password: 'x'.repeat(20_000) });
    const res = await login(post('login', null, undefined, big));
    expect(res.status).toBe(413);
  });
});

describe('POST /api/auth/register', () => {
  const body = { name: 'Rahim Uddin', email: ' New@Example.com', phone: '01712345678', password: 'Str0ng!pass', confirmPassword: 'Str0ng!pass' };

  it('rejects weak passwords server-side with 400', async () => {
    const res = await register(post('register', { ...body, password: 'weakpass' }));
    expect(res.status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects non-JSON and non-object bodies with 400', async () => {
    expect((await register(post('register', null, undefined, 'not json'))).status).toBe(400);
    expect((await register(post('register', null, undefined, '[1,2]'))).status).toBe(400);
  });

  it('creates the user with a normalised email, hashed password, customer role, and sets the cookie only', async () => {
    lookupUser.mockResolvedValueOnce(null);
    create.mockResolvedValueOnce({ id: 'n1', email: 'new@example.com', name: body.name, phone: body.phone, role: 'customer', avatar: null, isActive: true, createdAt: new Date(), updatedAt: new Date() });
    const res = await register(post('register', { ...body, role: 'admin' }));
    expect(res.status).toBe(201);
    const data = create.mock.calls[0][0].data;
    expect(data.email).toBe('new@example.com');
    expect(data.password).not.toBe(body.password);
    expect(data).not.toHaveProperty('role');
    expect(JSON.stringify(await res.json())).not.toMatch(/token/i);
    expect(cookieSet).toHaveBeenCalledTimes(1);
  });

  it('returns 409 for an existing email in any case, and on a unique-violation race', async () => {
    lookupUser.mockResolvedValueOnce(user);
    expect((await register(post('register', { ...body, email: 'RAHIM@example.com' }))).status).toBe(409);

    lookupUser.mockResolvedValueOnce(null);
    create.mockRejectedValueOnce(Object.assign(new Error('dup'), { code: 'P2002' }));
    expect((await register(post('register', body))).status).toBe(409);
  });

  it('caps registrations per email across rotating IPs', async () => {
    lookupUser.mockResolvedValue(user);
    for (let i = 0; i < 10; i++) {
      expect((await register(post('register', body, `198.51.100.${i + 1}`))).status).toBe(409);
    }
    expect((await register(post('register', body, '198.51.100.99'))).status).toBe(429);
  });

  it('rate limits registration per IP+email', async () => {
    lookupUser.mockResolvedValue(user);
    const ip = '198.51.100.9';
    for (let i = 0; i < 3; i++) expect((await register(post('register', body, ip))).status).toBe(409);
    expect((await register(post('register', body, ip))).status).toBe(429);
  });
});

describe('POST /api/auth/forgot-password', () => {
  it('answers identically for known and unknown emails and validates input', async () => {
    lookupUser.mockResolvedValueOnce(user);
    const known = await forgot(post('forgot-password', { email: user.email }));
    lookupUser.mockResolvedValueOnce(null);
    const unknown = await forgot(post('forgot-password', { email: 'ghost@example.com' }));
    expect(known.status).toBe(200);
    expect(await known.json()).toEqual(await unknown.json());
    expect((await forgot(post('forgot-password', { email: 'bad' }))).status).toBe(400);
  });

  it('caps requests per email across rotating IPs', async () => {
    lookupUser.mockResolvedValue(null);
    for (let i = 0; i < 10; i++) {
      expect((await forgot(post('forgot-password', { email: 'a@b.co' }, `192.0.2.${i + 1}`))).status).toBe(200);
    }
    expect((await forgot(post('forgot-password', { email: 'a@b.co' }, '192.0.2.99'))).status).toBe(429);
  });

  it('rate limits per IP+email', async () => {
    lookupUser.mockResolvedValue(null);
    const ip = '192.0.2.50';
    for (let i = 0; i < 3; i++) expect((await forgot(post('forgot-password', { email: 'a@b.co' }, ip))).status).toBe(200);
    expect((await forgot(post('forgot-password', { email: 'a@b.co' }, ip))).status).toBe(429);
  });
});

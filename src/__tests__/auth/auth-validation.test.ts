import { describe, expect, it } from 'vitest';
import {
  normalizeEmail,
  serverForgotPasswordSchema,
  serverLoginSchema,
  serverRegisterSchema,
} from '@/lib/auth-validation';
import { registerSchema } from '@/lib/validators';
import { safeNextPath } from '@/lib/safe-redirect';

const valid = { name: 'Rahim Uddin', email: 'Rahim@Example.com ', phone: '01712345678', password: 'Str0ng!pass' };

describe('email normalisation', () => {
  it('trims and lowercases', () => {
    expect(normalizeEmail('  Foo@Bar.COM ')).toBe('foo@bar.com');
  });
  it('register, login and forgot-password schemas normalise', () => {
    expect(serverRegisterSchema.parse(valid).email).toBe('rahim@example.com');
    expect(serverLoginSchema.parse({ email: '  A@B.Co ', password: 'x' }).email).toBe('a@b.co');
    expect(serverForgotPasswordSchema.parse({ email: ' A@B.Co' }).email).toBe('a@b.co');
  });
});

describe('serverRegisterSchema', () => {
  it('accepts a valid body and drops unknown fields (no role mass assignment)', () => {
    const out = serverRegisterSchema.parse({ ...valid, role: 'admin', isActive: false });
    expect(out).not.toHaveProperty('role');
    expect(out).not.toHaveProperty('isActive');
  });

  it.each([
    ['short password', { password: 'Ab1!' }],
    ['no uppercase', { password: 'lower1!lower' }],
    ['no number', { password: 'NoNumber!!' }],
    ['no special char', { password: 'NoSpecial11' }],
    ['password over 72 bytes', { password: 'Aa1!' + 'a'.repeat(70) }],
    ['bad phone', { phone: '12345' }],
    ['bad email', { email: 'nope' }],
    ['short name', { name: 'A' }],
    ['non-string email', { email: { $ne: null } }],
    ['non-string password', { password: 12345678 }],
    ['missing name', { name: undefined }],
  ])('rejects %s', (_label, patch) => {
    expect(serverRegisterSchema.safeParse({ ...valid, ...patch }).success).toBe(false);
  });

  it('matches the client registerSchema on password/phone/email/name rules', () => {
    const base = { ...valid, email: 'rahim@example.com' }; // the client does not trim; the server does, on purpose
    const cases = [
      base,
      { ...base, password: 'Ab1!' },
      { ...base, password: 'lower1!lower' },
      { ...base, password: 'NoNumber!!' },
      { ...base, password: 'NoSpecial11' },
      { ...base, phone: '01212345678' },
      { ...base, phone: '+8801712345678' },
      { ...base, email: 'bad' },
      { ...base, name: 'A' },
    ];
    for (const c of cases) {
      const client = registerSchema.safeParse({ ...c, confirmPassword: c.password }).success;
      const server = serverRegisterSchema.safeParse(c).success;
      expect(server, JSON.stringify(c)).toBe(client);
    }
  });
});

describe('serverLoginSchema', () => {
  it('requires strings and non-empty values', () => {
    expect(serverLoginSchema.safeParse({ email: 'a@b.co' }).success).toBe(false);
    expect(serverLoginSchema.safeParse({ email: 5, password: 'x' }).success).toBe(false);
    expect(serverLoginSchema.safeParse({ email: '   ', password: 'x' }).success).toBe(false);
  });
  it('does not reject malformed emails (they must look like unknown users)', () => {
    expect(serverLoginSchema.safeParse({ email: 'not-an-email', password: 'x' }).success).toBe(true);
  });
});

describe('safeNextPath', () => {
  it.each([
    ['/account/orders?x=1', '/account/orders?x=1'],
    ['//evil.com', '/account'],
    ['https://evil.com', '/account'],
    ['/\\evil.com', '/account'],
    ['/login', '/account'],
    ['javascript:alert(1)', '/account'],
    [null, '/account'],
  ])('%s -> %s', (input, expected) => {
    expect(safeNextPath(input, '/account')).toBe(expected);
  });
});

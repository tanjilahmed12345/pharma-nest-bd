import bcryptjs from 'bcryptjs';
import { cookies } from 'next/headers';
import { prisma } from './db';
import { AUTH_COOKIE, TOKEN_EXPIRY_SECONDS, signToken, verifyToken } from './jwt';

export { signToken, verifyToken };
export type { JwtPayload } from './jwt';

const BCRYPT_ROUNDS = 12;

/**
 * A valid bcrypt hash (cost 12) of a random throwaway value. Compared against
 * when the login email is unknown so that unknown-user and wrong-password
 * requests cost the same CPU time. It does not protect anything.
 */
export const DUMMY_PASSWORD_HASH = '$2b$12$KqKvlxCOxdXFaHV.C1KcEejJ2YZE53tRAxglXNnP8TKSTm4UAMVq6';

export async function hashPassword(password: string): Promise<string> {
  return bcryptjs.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcryptjs.compare(password, hash);
}

/**
 * Case-insensitive user lookup by an already-normalised (trimmed, lowercased)
 * email, so legacy rows stored with mixed case are still found. The oldest row
 * wins if legacy mixed-case duplicates exist.
 *
 * This is a parameterised `lower(email) = lower($1)` query rather than Prisma's
 * `equals` + `mode: 'insensitive'`: on Postgres the latter compiles to ILIKE, so
 * `%` and `_` typed into the login form would act as wildcards (an email of `%`
 * would match any account). `=` compares the value literally.
 */
export async function findUserByEmail(normalizedEmail: string) {
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "users"
    WHERE lower("email") = lower(${normalizedEmail})
    ORDER BY "createdAt" ASC
    LIMIT 1`;
  const id = rows[0]?.id;
  return id ? prisma.user.findUnique({ where: { id } }) : null;
}

/** Sets the httpOnly session cookie, the only carrier of the session token. */
export async function setAuthCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: TOKEN_EXPIRY_SECONDS,
    path: '/',
  });
}

export async function clearAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE);
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE)?.value;
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      avatar: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user || !user.isActive) return null;
  return user;
}

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error('Unauthorized');
  }
  return user;
}

export async function requireAdmin() {
  const user = await requireAuth();
  if (user.role !== 'admin') {
    throw new Error('Forbidden');
  }
  return user;
}

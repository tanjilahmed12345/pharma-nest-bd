/**
 * JWT helpers. Deliberately free of database and next/headers imports so that
 * src/proxy.ts (and tests) can use them without loading Prisma.
 */
import jwt from 'jsonwebtoken';
import type { UserRole } from '@prisma/client';

export const AUTH_COOKIE = 'token';
export const TOKEN_EXPIRY_SECONDS = 7 * 24 * 60 * 60;
const JWT_ALGORITHM = 'HS256' as const;
const MIN_RECOMMENDED_SECRET_LENGTH = 32;

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
}

let warnedShortSecret = false;

/**
 * Returns the signing secret. There is intentionally no fallback value: when
 * JWT_SECRET is missing the call throws, so signing fails and verification
 * fails closed. It is read at call time (not import time) so `next build`
 * does not need the variable.
 */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error('[auth] JWT_SECRET is not set; refusing to sign or verify tokens.');
    throw new Error('JWT_SECRET is not configured');
  }
  if (secret.length < MIN_RECOMMENDED_SECRET_LENGTH && !warnedShortSecret) {
    warnedShortSecret = true;
    console.warn(
      `[auth] JWT_SECRET is shorter than ${MIN_RECOMMENDED_SECRET_LENGTH} characters; rotate it to a long random value.`,
    );
  }
  return secret;
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(
    { userId: payload.userId, email: payload.email, role: payload.role },
    getJwtSecret(),
    { algorithm: JWT_ALGORITHM, expiresIn: TOKEN_EXPIRY_SECONDS },
  );
}

/** Returns the payload for a valid HS256 token, otherwise null (including when JWT_SECRET is missing). */
export function verifyToken(token: string): JwtPayload | null {
  let secret: string;
  try {
    secret = getJwtSecret();
  } catch {
    return null;
  }
  try {
    const decoded = jwt.verify(token, secret, { algorithms: [JWT_ALGORITHM] });
    if (typeof decoded !== 'object' || decoded === null) return null;
    const { userId, email, role } = decoded as Partial<JwtPayload>;
    if (typeof userId !== 'string' || typeof email !== 'string' || typeof role !== 'string') {
      return null;
    }
    return { userId, email, role };
  } catch {
    return null;
  }
}

import { z } from 'zod';

/**
 * Server-side auth schemas. The register rules mirror src/lib/validators
 * (client) on purpose: the client check is UX only, this one is the gate.
 * A parity test keeps the two in step.
 */

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

const MAX_EMAIL_LENGTH = 254;
// bcrypt only uses the first 72 bytes; reject longer input instead of silently truncating.
const MAX_PASSWORD_BYTES = 72;

const emailField = z
  .string({ error: 'Email is required' })
  .trim()
  .toLowerCase()
  .max(MAX_EMAIL_LENGTH, 'Enter a valid email')
  .pipe(z.email('Enter a valid email'));

const bdPhone = z
  .string({ error: 'Phone is required' })
  .trim()
  .regex(/^(?:\+?880|0)1[3-9]\d{8}$/, 'Enter a valid Bangladesh phone number');

export const serverRegisterSchema = z.object({
  name: z
    .string({ error: 'Name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name is too long'),
  email: emailField,
  phone: bdPhone,
  password: z
    .string({ error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character')
    .refine((p) => new TextEncoder().encode(p).length <= MAX_PASSWORD_BYTES, {
      message: `Password must be at most ${MAX_PASSWORD_BYTES} bytes`,
    }),
});

/**
 * Login does not validate email shape: a malformed address must behave like an
 * unknown one (same 401 and same bcrypt cost), not leak a different response.
 */
export const serverLoginSchema = z.object({
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .toLowerCase()
    .min(1, 'Email is required')
    .max(MAX_EMAIL_LENGTH, 'Email is too long'),
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required').max(256, 'Password is too long'),
});

export const serverForgotPasswordSchema = z.object({
  email: emailField,
});

export function firstIssueMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Invalid input';
}

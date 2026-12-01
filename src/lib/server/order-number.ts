import { randomBytes } from 'node:crypto';

// Crockford base32: no I, L, O, U, so numbers survive being read over the phone.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** Base32-encode bytes (no padding). 8 bytes -> 13 characters. */
export function base32(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
    value &= (1 << bits) - 1;
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

/**
 * Random, non-sequential order number: PN-<13 base32 chars> (64 random bits).
 * Uniqueness is still enforced by the unique index; callers retry on collision.
 */
export function generateOrderNumber(): string {
  return `PN-${base32(randomBytes(8))}`;
}

/** Accepts both new random numbers and legacy sequential ones (PN-000123). */
export const ORDER_NUMBER_PATTERN = /^PN-[0-9A-Z]{4,20}$/;

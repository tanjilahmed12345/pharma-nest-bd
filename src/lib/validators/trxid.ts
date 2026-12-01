/**
 * Mobile-wallet transaction ID (TrxID) rules for bKash, Nagad and Rocket checkout:
 * letters and digits only, 8 to 20 characters, shown in capitals (bKash 10, Nagad 8, Rocket 10+). The server accepts a
 * wider range (4 to 40, with - and _) and upper-cases it, so anything valid here passes there.
 */
export const TRXID_MIN_LENGTH = 8;
export const TRXID_MAX_LENGTH = 20;

export type TrxIdError = 'required' | 'characters' | 'length';

/** Trim, drop inner spaces (people paste "8N7A 6D5E E3") and upper-case. */
export function normalizeTrxId(input: string): string {
  return input.replace(/\s+/g, '').toUpperCase();
}

/** Returns the first problem with a TrxID, or null when it is valid. */
export function validateTrxId(input: string): TrxIdError | null {
  const value = normalizeTrxId(input);
  if (!value) return 'required';
  if (!/^[A-Z0-9]+$/.test(value)) return 'characters';
  if (value.length < TRXID_MIN_LENGTH || value.length > TRXID_MAX_LENGTH) return 'length';
  return null;
}

export function isValidTrxId(input: string): boolean {
  return validateTrxId(input) === null;
}

/** Sample formats shown next to the input. Illustrative only, not real transactions. */
export const TRXID_EXAMPLES = {
  bkash: '8N7A6D5EE3',
  nagad: '71BX9K4M2D',
  rocket: '4T8C2M9Q7P',
} as const;

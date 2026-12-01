import { describe, expect, it } from 'vitest';
import { transactionIdSchema } from '@/lib/server/schemas';
import { TRXID_EXAMPLES, isValidTrxId, normalizeTrxId, validateTrxId } from './trxid';

describe('normalizeTrxId', () => {
  it('upper-cases and removes spaces', () => {
    expect(normalizeTrxId(' 8n7a 6d5e e3 ')).toBe('8N7A6D5EE3');
  });
});

describe('validateTrxId', () => {
  it('accepts 8 to 20 uppercase letters and digits', () => {
    expect(validateTrxId('8N7A6D5EE3')).toBeNull();
    expect(validateTrxId('ABCD1234')).toBeNull(); // 8, lower bound
    expect(validateTrxId('ABCD12345678')).toBeNull(); // 12
    expect(validateTrxId('ABCD1234567890123456')).toBeNull(); // 20, upper bound
  });

  it('accepts lower case input because it is normalised to capitals', () => {
    expect(validateTrxId('8n7a6d5ee3')).toBeNull();
  });

  it('rejects empty input', () => {
    expect(validateTrxId('')).toBe('required');
    expect(validateTrxId('   ')).toBe('required');
  });

  it('rejects anything shorter than 8 or longer than 20', () => {
    expect(validateTrxId('ABC1234')).toBe('length');
    expect(validateTrxId('ABCD12345678901234567')).toBe('length');
  });

  it('rejects punctuation and non-ASCII characters', () => {
    expect(validateTrxId('ABCD-12345')).toBe('characters');
    expect(validateTrxId('ABCD_12345')).toBe('characters');
    expect(validateTrxId('ABCD12345!')).toBe('characters');
    expect(validateTrxId('ABCD১২৩৪৫৬')).toBe('characters');
  });

  it('reports characters before length so the hint matches what is wrong', () => {
    expect(validateTrxId('A-B')).toBe('characters');
  });

  it('isValidTrxId mirrors validateTrxId', () => {
    expect(isValidTrxId('8N7A6D5EE3')).toBe(true);
    expect(isValidTrxId('short')).toBe(false);
  });
});

describe('examples and server contract', () => {
  it('every shown example is itself valid', () => {
    for (const example of Object.values(TRXID_EXAMPLES)) expect(isValidTrxId(example)).toBe(true);
  });

  it('anything valid here passes the server schema unchanged', () => {
    for (const example of Object.values(TRXID_EXAMPLES)) expect(transactionIdSchema.parse(example)).toBe(example);
  });
});

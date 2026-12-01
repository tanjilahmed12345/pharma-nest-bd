import { describe, expect, it } from 'vitest';
import translations, { t, type TranslationKey } from '@/lib/i18n/translations';

// Entries are typed { en, bn } pairs, so "key parity" means every key has a
// non-empty string in BOTH locales and nothing else.
const entries = Object.entries(translations) as [string, Record<string, unknown>][];

const placeholders = (s: string) => (s.match(/\{[^}]+\}/g) ?? []).sort();

describe('i18n translations en/bn parity', () => {
  it('has translation entries', () => {
    expect(entries.length).toBeGreaterThan(0);
  });

  it('every key defines exactly the locales en and bn', () => {
    const bad = entries.filter(([, v]) => Object.keys(v).sort().join() !== 'bn,en').map(([k]) => k);
    expect(bad).toEqual([]);
  });

  it('every key has a non-empty English string', () => {
    const missing = entries.filter(([, v]) => typeof v.en !== 'string' || v.en.trim() === '').map(([k]) => k);
    expect(missing).toEqual([]);
  });

  it('every key has a non-empty Bangla string', () => {
    const missing = entries.filter(([, v]) => typeof v.bn !== 'string' || v.bn.trim() === '').map(([k]) => k);
    expect(missing).toEqual([]);
  });

  it('interpolation placeholders match between en and bn', () => {
    const mismatched = entries
      .filter(([, v]) => placeholders(String(v.en)).join() !== placeholders(String(v.bn)).join())
      .map(([k]) => k);
    expect(mismatched).toEqual([]);
  });

  it('keys are unique, trimmed and dot-namespaced', () => {
    const keys = entries.map(([k]) => k);
    expect(new Set(keys).size).toBe(keys.length);
    for (const k of keys) expect(k, k).toMatch(/^[a-z][A-Za-z0-9]*(\.[A-Za-z0-9]+)+$/);
  });
});

describe('t()', () => {
  it('returns the string for the requested locale', () => {
    expect(t('nav.home', 'en')).toBe('Home');
    expect(t('nav.home', 'bn')).toBe('হোম');
  });

  it('falls back to English, then to the key, for missing data', () => {
    // Cast: simulates a key that is not in the table at runtime.
    expect(t('does.not.exist' as TranslationKey, 'bn')).toBe('does.not.exist');
  });
});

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

  it('no Bangla string is just the English string, except the allow-list', () => {
    // Strings that read the same in both languages on purpose: abbreviations Bangladeshi
    // readers know in Latin script, brand names, units and codes. Add to this list only
    // with a reason; "we forgot to translate it" is not one.
    const SAME_ON_PURPOSE = new Set<string>([
      'Rx', // prescription abbreviation printed on every pack
    ]);
    const untranslated = entries
      .filter(([, v]) => v.en === v.bn && !SAME_ON_PURPOSE.has(String(v.en)))
      .map(([k]) => k);
    expect(untranslated).toEqual([]);
  });

  it('every allow-listed identical string is still needed (list stays honest)', () => {
    const identical = new Set(entries.filter(([, v]) => v.en === v.bn).map(([, v]) => String(v.en)));
    expect([...identical]).toEqual(['Rx']);
  });

  it('every Bangla string contains Bangla script (digits/Latin-only strings need the allow-list)', () => {
    const noBangla = entries
      .filter(([, v]) => !/[ঀ-৿]/.test(String(v.bn)) && String(v.en) !== String(v.bn))
      .map(([k]) => k);
    expect(noBangla).toEqual([]);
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

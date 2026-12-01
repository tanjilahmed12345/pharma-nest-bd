import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_THEME,
  THEME_STORAGE_KEY,
  parseTheme,
  resolveIsDark,
  themeInitScript,
  type Theme,
} from '@/lib/theme';

function fakeStorage(initial: Record<string, string>, throwOnRead = false) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => {
      if (throwOnRead) throw new Error('blocked');
      return data.has(k) ? data.get(k)! : null;
    },
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

function runScript({ stored, prefersDark }: { stored: string | null; prefersDark: boolean }) {
  vi.stubGlobal('localStorage', fakeStorage(stored === null ? {} : { [THEME_STORAGE_KEY]: stored }));
  vi.stubGlobal('window', Object.assign(Object.create(globalThis), {
    matchMedia: (q: string) => ({ matches: q.includes('dark') && prefersDark }),
  }));
  new Function(themeInitScript)();
  return {
    dark: document.documentElement.classList.contains('dark'),
    scheme: document.documentElement.style.colorScheme,
  };
}

describe('theme logic', () => {
  beforeEach(() => {
    document.documentElement.className = '';
    document.documentElement.style.colorScheme = '';
  });
  afterEach(() => vi.unstubAllGlobals());

  it('parses stored values and falls back to the default', () => {
    expect(parseTheme('dark')).toBe('dark');
    expect(parseTheme('light')).toBe('light');
    expect(parseTheme('system')).toBe('system');
    expect(parseTheme(null)).toBe(DEFAULT_THEME);
    expect(parseTheme('purple')).toBe(DEFAULT_THEME);
  });

  it('resolves dark from preference and OS setting', () => {
    expect(resolveIsDark('dark', false)).toBe(true);
    expect(resolveIsDark('light', true)).toBe(false);
    expect(resolveIsDark('system', true)).toBe(true);
    expect(resolveIsDark('system', false)).toBe(false);
  });

  // The inline script is hand-written ES5; make sure it agrees with resolveIsDark for every input.
  const table: { stored: string | null; prefersDark: boolean }[] = [
    { stored: 'dark', prefersDark: false },
    { stored: 'dark', prefersDark: true },
    { stored: 'light', prefersDark: false },
    { stored: 'light', prefersDark: true },
    { stored: 'system', prefersDark: false },
    { stored: 'system', prefersDark: true },
    { stored: null, prefersDark: false },
    { stored: null, prefersDark: true },
    { stored: 'garbage', prefersDark: true },
    { stored: 'garbage', prefersDark: false },
  ];

  it.each(table)('inline script matches resolveIsDark for stored=$stored prefersDark=$prefersDark', ({ stored, prefersDark }) => {
    const expected = resolveIsDark(parseTheme(stored) as Theme, prefersDark);
    const result = runScript({ stored, prefersDark });
    expect(result.dark).toBe(expected);
    expect(result.scheme).toBe(expected ? 'dark' : 'light');
  });

  it('removes a stale dark class when the preference is light', () => {
    document.documentElement.classList.add('dark');
    expect(runScript({ stored: 'light', prefersDark: true }).dark).toBe(false);
  });

  it('never throws when storage is blocked', () => {
    vi.stubGlobal('localStorage', fakeStorage({}, true));
    expect(() => new Function(themeInitScript)()).not.toThrow();
  });
});

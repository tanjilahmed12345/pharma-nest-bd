/**
 * Theme logic shared by the zustand store, the toggle and the inline no-flash
 * script in app/layout.tsx. Dark mode = `.dark` class on <html> (see the
 * `@custom-variant dark` in globals.css).
 */
export type Theme = 'light' | 'dark' | 'system';

export const THEME_STORAGE_KEY = 'pharma_theme';
export const DEFAULT_THEME: Theme = 'system';

export function parseTheme(value: string | null | undefined): Theme {
  return value === 'light' || value === 'dark' || value === 'system' ? value : DEFAULT_THEME;
}

/** Whether the page should be dark for a stored preference and the OS setting. */
export function resolveIsDark(theme: Theme, prefersDark: boolean): boolean {
  if (theme === 'dark') return true;
  if (theme === 'light') return false;
  return prefersDark;
}

/**
 * Inline script run before first paint. It must stay self-contained (no imports,
 * ES5) and mirror parseTheme/resolveIsDark; theme.dom.test.tsx runs it against
 * the same table to keep both in step. Wrapped in try/catch so blocked storage
 * never breaks the page.
 */
export const themeInitScript = `(function(){try{var s=localStorage.getItem('${THEME_STORAGE_KEY}');var d=s==='dark'||(s!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;if(d){r.classList.add('dark')}else{r.classList.remove('dark')}r.style.colorScheme=d?'dark':'light'}catch(e){}})();`;

import { create } from 'zustand';
import { DEFAULT_THEME, THEME_STORAGE_KEY, parseTheme, resolveIsDark, type Theme } from '@/lib/theme';

interface UIState {
  isMobileMenuOpen: boolean;
  isCartDrawerOpen: boolean;
  isSearchOpen: boolean;
  isDataReady: boolean;
  theme: Theme;
  /** Resolved appearance (what the page actually shows). Updated after hydration. */
  isDark: boolean;
  toggleMobileMenu: () => void;
  setMobileMenu: (open: boolean) => void;
  toggleCartDrawer: () => void;
  setCartDrawer: (open: boolean) => void;
  toggleSearch: () => void;
  setSearch: (open: boolean) => void;
  setTheme: (theme: Theme) => void;
  initTheme: () => void;
  setDataReady: () => void;
}

const DARK_QUERY = '(prefers-color-scheme: dark)';

/** Applies the theme to <html> and returns whether the page is now dark. */
function applyTheme(theme: Theme): boolean {
  if (typeof window === 'undefined') return false;
  const isDark = resolveIsDark(theme, window.matchMedia(DARK_QUERY).matches);
  const root = document.documentElement;
  root.classList.toggle('dark', isDark);
  root.style.colorScheme = isDark ? 'dark' : 'light';
  return isDark;
}

function readStoredTheme(): Theme {
  try {
    return parseTheme(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_THEME;
  }
}

let systemListenerAttached = false;

export const useUIStore = create<UIState>((set, get) => ({
  isMobileMenuOpen: false,
  isCartDrawerOpen: false,
  isSearchOpen: false,
  isDataReady: false,
  theme: DEFAULT_THEME,
  isDark: false,

  toggleMobileMenu: () => set((s) => ({ isMobileMenuOpen: !s.isMobileMenuOpen })),
  setMobileMenu: (open) => set({ isMobileMenuOpen: open }),

  toggleCartDrawer: () => set((s) => ({ isCartDrawerOpen: !s.isCartDrawerOpen })),
  setCartDrawer: (open) => set({ isCartDrawerOpen: open }),

  toggleSearch: () => set((s) => ({ isSearchOpen: !s.isSearchOpen })),
  setSearch: (open) => set({ isSearchOpen: open }),

  setTheme: (theme) => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Storage can be blocked (private mode); the choice still applies for this visit.
    }
    set({ theme, isDark: applyTheme(theme) });
  },

  initTheme: () => {
    if (typeof window === 'undefined') return;
    const theme = readStoredTheme();
    set({ theme, isDark: applyTheme(theme) });

    // Follow OS changes while the user is on "system".
    if (!systemListenerAttached) {
      systemListenerAttached = true;
      window.matchMedia(DARK_QUERY).addEventListener('change', () => {
        if (get().theme === 'system') set({ isDark: applyTheme('system') });
      });
    }
  },

  setDataReady: () => set({ isDataReady: true }),
}));

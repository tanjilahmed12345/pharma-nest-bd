import { create } from 'zustand';
import { AuthSession, UserRole } from '@/types';
import { storage } from '@/lib/storage/local-storage';
import { STORAGE_KEYS } from '@/lib/storage/storage-keys';

interface AuthState {
  session: AuthSession | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  setSession: (session: AuthSession | null) => void;
  loadSession: () => void;
  logout: () => void;
}

/**
 * The session lives in the httpOnly cookie and is confirmed by GET /api/auth/me.
 * Nothing about it (and certainly no token) is written to localStorage; the
 * store only mirrors what the server last said, for rendering.
 */
export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  isAuthenticated: false,
  isAdmin: false,
  isLoading: true,

  setSession: (session) => {
    set({
      session,
      isAuthenticated: !!session,
      isAdmin: session?.role === UserRole.ADMIN,
      isLoading: false,
    });
  },

  loadSession: () => {
    // Earlier versions cached the whole session, including the JWT, in
    // localStorage. Purge that leftover so no stale credential stays readable.
    storage.remove(STORAGE_KEYS.CURRENT_SESSION);

    fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.success && json.data) {
          const user = json.data;
          const session: AuthSession = {
            userId: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          };
          set({
            session,
            isAuthenticated: true,
            isAdmin: user.role === UserRole.ADMIN,
            isLoading: false,
          });
        } else {
          set({
            session: null,
            isAuthenticated: false,
            isAdmin: false,
            isLoading: false,
          });
        }
      })
      .catch(() => {
        // Network error: treat as signed out for rendering; the cookie is untouched.
        set({ session: null, isAuthenticated: false, isAdmin: false, isLoading: false });
      });
  },

  logout: () => {
    storage.remove(STORAGE_KEYS.CURRENT_SESSION);
    // Ask the server to clear the httpOnly cookie.
    fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    set({
      session: null,
      isAuthenticated: false,
      isAdmin: false,
      isLoading: false,
    });
  },
}));

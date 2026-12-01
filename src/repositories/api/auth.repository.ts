import { IAuthRepository } from '@/repositories/contracts';
import { LoginPayload, RegisterPayload, AuthSession, PublicUser, UserRole } from '@/types';
import { AppError } from '@/lib/utils/app-error';

const API_BASE = '/api';
const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

async function handleResponse<T>(res: Response): Promise<T> {
  let json: { success?: boolean; error?: string; data?: unknown } = {};
  try {
    json = await res.json();
  } catch {
    // Non-JSON error body (e.g. a proxy error page); fall through to the generic message.
  }
  if (!res.ok || !json.success) {
    const status = res.status;
    const message = json.error || 'Request failed';
    if (status === 401) throw AppError.unauthorized(message);
    if (status === 403) throw AppError.forbidden(message);
    if (status === 404) throw AppError.notFound(message);
    if (status === 409) throw AppError.conflict(message);
    throw AppError.badRequest(message);
  }
  return json.data as T;
}

/**
 * The session token lives only in the httpOnly cookie set by the server. The
 * client keeps profile metadata, never the credential.
 */
function toSession(user: PublicUser): AuthSession {
  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role as UserRole,
    expiresAt: new Date(Date.now() + SESSION_LIFETIME_MS).toISOString(),
  };
}

export const apiAuthRepository: IAuthRepository = {
  async login(payload: LoginPayload): Promise<AuthSession> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ email: payload.email, password: payload.password }),
    });

    const data = await handleResponse<{ user: PublicUser }>(res);
    return toSession(data.user);
  },

  async register(payload: RegisterPayload): Promise<AuthSession> {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        password: payload.password,
      }),
    });

    const data = await handleResponse<{ user: PublicUser }>(res);
    return toSession(data.user);
  },

  async logout(): Promise<void> {
    await fetch(`${API_BASE}/auth/logout`, { method: 'POST', credentials: 'same-origin' });
  },

  async getCurrentUser(): Promise<PublicUser | null> {
    try {
      const res = await fetch(`${API_BASE}/auth/me`, { credentials: 'same-origin', cache: 'no-store' });
      if (!res.ok) return null;
      const json = await res.json();
      if (!json.success) return null;
      return json.data as PublicUser;
    } catch {
      return null;
    }
  },
};

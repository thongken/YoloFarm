import { useEffect, useState } from 'react';
import { apiClient, clearStoredSession, getStoredSession, setStoredSession, type AuthSession, type AuthUser } from '../lib/api';

interface LoginPayload {
  username: string;
  password: string;
}

interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  full_name: string;
}

interface LoginResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}

function readSession(): AuthSession | null {
  return getStoredSession();
}

export function useAuth() {
  const [session, setSession] = useState<AuthSession | null>(() => readSession());

  useEffect(() => {
    const syncAuth = () => {
      setSession(readSession());
    };

    window.addEventListener('storage', syncAuth);
    window.addEventListener('yolofarm-auth-change', syncAuth);
    return () => {
      window.removeEventListener('storage', syncAuth);
      window.removeEventListener('yolofarm-auth-change', syncAuth);
    };
  }, []);

  const login = async (payload: LoginPayload): Promise<AuthUser> => {
    const response = await apiClient.post<LoginResponse>('/v1/auth/login', payload, { auth: false });
    const nextSession = {
      accessToken: response.access_token,
      user: response.user,
    };
    setStoredSession(nextSession);
    setSession(nextSession);
    return response.user;
  };

  const register = async (payload: RegisterPayload): Promise<AuthUser> => {
    return apiClient.post<AuthUser>('/v1/auth/register', payload, { auth: false });
  };

  const logout = async (): Promise<void> => {
    try {
      await apiClient.post('/v1/auth/logout');
    } catch {
      // Logout should still clear local session even if the backend call fails.
    } finally {
      clearStoredSession();
      setSession(null);
    }
  };

  return {
    user: session?.user ?? null,
    accessToken: session?.accessToken ?? null,
    isAuthenticated: Boolean(session?.accessToken),
    login,
    register,
    logout,
  };
}

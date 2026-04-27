export interface ApiErrorPayload {
  detail?: string;
  message?: string;
}

export interface ApiRequestOptions extends RequestInit {
  auth?: boolean;
}

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

const AUTH_STORAGE_KEY = 'yolofarm-auth';

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
}

export interface AuthSession {
  accessToken: string;
  user: AuthUser;
}

function buildUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export function getStoredSession(): AuthSession | null {
  const raw = localStorage.getItem(AUTH_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as AuthSession;
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

export function setStoredSession(session: AuthSession): void {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event('yolofarm-auth-change'));
}

export function clearStoredSession(): void {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  window.dispatchEvent(new Event('yolofarm-auth-change'));
}

async function parseError(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as ApiErrorPayload;
    return payload.detail || payload.message || `Request failed with status ${response.status}`;
  } catch {
    return `Request failed with status ${response.status}`;
  }
}

export async function fetchWithAuth<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { auth = true, headers, ...rest } = options;
  const session = getStoredSession();
  const requestHeaders = new Headers(headers);

  if (!requestHeaders.has('Accept')) {
    requestHeaders.set('Accept', 'application/json');
  }

  const hasBody = rest.body !== undefined && rest.body !== null;
  const isFormData = typeof FormData !== 'undefined' && rest.body instanceof FormData;
  if (hasBody && !isFormData && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json');
  }

  if (auth && session?.accessToken) {
    requestHeaders.set('Authorization', `Bearer ${session.accessToken}`);
  }

  const response = await fetch(buildUrl(path), {
    ...rest,
    headers: requestHeaders,
  });

  if (response.status === 401) {
    clearStoredSession();
    if (window.location.pathname !== '/login') {
      window.location.assign('/login');
    }
  }

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const apiClient = {
  get<T>(path: string, options?: ApiRequestOptions) {
    return fetchWithAuth<T>(path, { ...options, method: 'GET' });
  },
  post<T>(path: string, body?: BodyInit | object, options?: ApiRequestOptions) {
    return fetchWithAuth<T>(path, {
      ...options,
      method: 'POST',
      body:
        body && typeof body === 'object' && !(body instanceof FormData)
          ? JSON.stringify(body)
          : (body as BodyInit | undefined),
    });
  },
  patch<T>(path: string, body?: BodyInit | object, options?: ApiRequestOptions) {
    return fetchWithAuth<T>(path, {
      ...options,
      method: 'PATCH',
      body:
        body && typeof body === 'object' && !(body instanceof FormData)
          ? JSON.stringify(body)
          : (body as BodyInit | undefined),
    });
  },
  delete<T>(path: string, options?: ApiRequestOptions) {
    return fetchWithAuth<T>(path, { ...options, method: 'DELETE' });
  },
};

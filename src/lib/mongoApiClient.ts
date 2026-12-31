const apiUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim().replace(/\/+$/, '') ?? '';

export const isMongoApiConfigured = Boolean(apiUrl);

const TOKEN_STORAGE_KEY = 'stockflow_mongo_token';

type UnauthorizedHandler = () => void;
let onUnauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorizedHandler = handler;
}

export function getStoredMongoToken(): string | null {
  try {
    if (typeof window === 'undefined') return null;
    // Prefer tab-scoped sessionStorage over localStorage; remove any legacy localStorage token.
    if (window.localStorage?.getItem(TOKEN_STORAGE_KEY)) {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
    return window.sessionStorage?.getItem(TOKEN_STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
}

export function setStoredMongoToken(token: string | null): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage?.removeItem(TOKEN_STORAGE_KEY);
    if (token) {
      window.sessionStorage?.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage?.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export async function mongoRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  if (!apiUrl) {
    throw new Error('VITE_API_URL is not configured.');
  }

  const token = getStoredMongoToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${apiUrl}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/login')) {
      setStoredMongoToken(null);
      onUnauthorizedHandler?.();
    }
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

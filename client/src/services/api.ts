import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const TOKEN_STORAGE_KEY = 'worksync-access-token';
export const REFRESH_STORAGE_KEY = 'worksync-refresh-token';
export const REMEMBER_ME_KEY = 'worksync-remember-me';
export const SAVED_ACCOUNTS_KEY = 'worksync-saved-accounts';

export interface SavedAccount {
  email: string;
  role: 'MANAGER' | 'MEMBER';
  fullName?: string;
  lastUsedAt: string;
}

export function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_STORAGE_KEY) || sessionStorage.getItem(REFRESH_STORAGE_KEY);
}

export function isRememberMeEnabled(): boolean {
  return localStorage.getItem(REMEMBER_ME_KEY) !== 'false';
}

function readAllSavedAccounts(): SavedAccount[] {
  try {
    const raw = localStorage.getItem(SAVED_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedAccount =>
          Boolean(item) &&
          typeof item.email === 'string' &&
          item.email.trim().length > 0 &&
          (item.role === 'MANAGER' || item.role === 'MEMBER')
      )
      .sort((a, b) => (b.lastUsedAt || '').localeCompare(a.lastUsedAt || ''));
  } catch {
    return [];
  }
}

export function getSavedAccounts(role?: 'MANAGER' | 'MEMBER'): SavedAccount[] {
  const all = readAllSavedAccounts();
  return role ? all.filter((acc) => acc.role === role) : all;
}

export function saveRememberedAccount(account: {
  email: string;
  role: 'MANAGER' | 'MEMBER';
  fullName?: string;
}): SavedAccount[] {
  const normalizedEmail = account.email.trim().toLowerCase();
  if (!normalizedEmail) return readAllSavedAccounts();

  const existing = readAllSavedAccounts().filter(
    (item) => !(item.email.toLowerCase() === normalizedEmail && item.role === account.role)
  );

  const next: SavedAccount[] = [
    {
      email: normalizedEmail,
      role: account.role,
      fullName: account.fullName?.trim() || undefined,
      lastUsedAt: new Date().toISOString(),
    },
    ...existing,
  ].slice(0, 20);

  try {
    localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
  return next;
}

export function removeSavedAccount(email: string, role: 'MANAGER' | 'MEMBER'): SavedAccount[] {
  const normalizedEmail = email.trim().toLowerCase();
  const next = readAllSavedAccounts().filter(
    (item) => !(item.email.toLowerCase() === normalizedEmail && item.role === role)
  );
  try {
    localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage issues
  }
  return next;
}

export function saveAuthTokens(
  accessToken: string,
  refreshToken: string,
  rememberMe: boolean
) {
  clearAuthTokens();
  const targetStorage = rememberMe ? localStorage : sessionStorage;
  targetStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
  targetStorage.setItem(REFRESH_STORAGE_KEY, refreshToken);
  localStorage.setItem(REMEMBER_ME_KEY, rememberMe ? 'true' : 'false');
}

export function clearAuthTokens() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(REFRESH_STORAGE_KEY);
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  sessionStorage.removeItem(REFRESH_STORAGE_KEY);
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function attemptTokenRefresh(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  const rememberMe = Boolean(localStorage.getItem(REFRESH_STORAGE_KEY));

  try {
    const response = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
    const session = response.data?.data?.session;
    if (session?.accessToken) {
      saveAuthTokens(
        session.accessToken,
        session.refreshToken || refreshToken,
        rememberMe
      );
      return session.accessToken;
    }
    return null;
  } catch {
    clearAuthTokens();
    return null;
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message?: string }>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      originalRequest._retry = true;
      if (!refreshPromise) {
        refreshPromise = attemptTokenRefresh().finally(() => {
          refreshPromise = null;
        });
      }
      const nextToken = await refreshPromise;
      if (nextToken) {
        originalRequest.headers.Authorization = `Bearer ${nextToken}`;
        return api(originalRequest);
      }
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err: unknown, fallback = 'Something went wrong.'): string {
  if (axios.isAxiosError(err)) {
    const message = (err.response?.data as { message?: string } | undefined)?.message;
    if (message) return message;
    if (!err.response) return 'Cannot reach WorkSync backend server. Make sure the server is running.';
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

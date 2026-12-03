import { AuthSession, UserProfile, UserRole } from '../types';
import { api, REFRESH_STORAGE_KEY, TOKEN_STORAGE_KEY } from './api';

export const authService = {
  async login(email: string, password: string, expectedRole?: UserRole) {
    const res = await api.post<{
      success: boolean;
      data: { user: UserProfile; session: AuthSession };
    }>('/auth/login', { email, password, expectedRole });

    const { user, session } = res.data.data;
    localStorage.setItem(TOKEN_STORAGE_KEY, session.accessToken);
    localStorage.setItem(REFRESH_STORAGE_KEY, session.refreshToken);
    return { user, session };
  },

  async getCurrentUser() {
    const res = await api.get<{ success: boolean; data: { user: UserProfile } }>('/auth/me');
    return res.data.data.user;
  },

  async logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(REFRESH_STORAGE_KEY);
    }
  },
};

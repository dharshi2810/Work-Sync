import { AuthSession, UserProfile, UserRole } from '../types';
import { api, clearAuthTokens, saveAuthTokens, saveRememberedAccount } from './api';

export const authService = {
  async login(
    email: string,
    password: string,
    expectedRole?: UserRole,
    rememberMe = true
  ) {
    const res = await api.post<{
      success: boolean;
      data: { user: UserProfile; session: AuthSession };
    }>('/auth/login', { email, password, expectedRole });

    const { user, session } = res.data.data;
    saveAuthTokens(session.accessToken, session.refreshToken, rememberMe);
    saveRememberedAccount({
      email: user.email,
      role: user.role,
      fullName: user.full_name,
    });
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
      clearAuthTokens();
    }
  },
};

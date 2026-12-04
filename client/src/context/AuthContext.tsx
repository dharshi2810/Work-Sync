import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { clearAuthTokens, getAccessToken } from '../services/api';
import { authService } from '../services/authService';
import { UserProfile, UserRole } from '../types';
import { useTheme } from './ThemeContext';

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (
    email: string,
    password: string,
    expectedRole?: UserRole,
    rememberMe?: boolean
  ) => Promise<UserProfile>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<UserProfile | null>>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { setTheme } = useTheme();

  const refreshUser = useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
      if (currentUser.theme_preference === 'dark' || currentUser.theme_preference === 'light') {
        setTheme(currentUser.theme_preference);
      }
    } catch {
      clearAuthTokens();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, [setTheme]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = async (
    email: string,
    password: string,
    expectedRole?: UserRole,
    rememberMe = true
  ) => {
    const { user: loggedInUser } = await authService.login(
      email,
      password,
      expectedRole,
      rememberMe
    );
    setUser(loggedInUser);
    if (loggedInUser.theme_preference === 'dark' || loggedInUser.theme_preference === 'light') {
      setTheme(loggedInUser.theme_preference);
    }
    return loggedInUser;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        logout,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

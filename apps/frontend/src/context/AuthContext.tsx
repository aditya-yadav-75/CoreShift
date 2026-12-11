import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, setCsrfToken } from '../services/api';
import type { User, UserSettings } from '../types';
import { useTheme } from './ThemeContext';

interface AuthContextValue {
  user: User | null;
  settings: UserSettings | null;
  loading: boolean;
  login: (email: string, password: string, rememberMe: boolean) => Promise<UserSettings | null>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  updateLocalUser: (patch: Partial<User>) => void;
  updateLocalSettings: (next: UserSettings) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setThemePreference } = useTheme();
  const [user, setUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await apiFetch<{
        user: User;
        settings: UserSettings;
        csrfToken: string;
      }>('/api/auth/me');
      setUser(data.user);
      setSettings(data.settings);
      setCsrfToken(data.csrfToken);
      if (data.settings?.theme) {
        setThemePreference(data.settings.theme);
      }
    } catch {
      setUser(null);
      setSettings(null);
      setCsrfToken(null);
    } finally {
      setLoading(false);
    }
  }, [setThemePreference]);

  useEffect(() => {
    let active = true;
    apiFetch<{
      user: User;
      settings: UserSettings;
      csrfToken: string;
    }>('/api/auth/me')
      .then((data) => {
        if (!active) return;
        setUser(data.user);
        setSettings(data.settings);
        setCsrfToken(data.csrfToken);
        if (data.settings?.theme) {
          setThemePreference(data.settings.theme);
        }
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setSettings(null);
        setCsrfToken(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [setThemePreference]);

  const login = useCallback(
    async (email: string, password: string, rememberMe: boolean) => {
      const data = await apiFetch<{
        user: User;
        settings: UserSettings;
        csrfToken: string;
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, rememberMe }),
      });
      setUser(data.user);
      setSettings(data.settings);
      setCsrfToken(data.csrfToken);
      if (data.settings?.theme) {
        setThemePreference(data.settings.theme);
      }
      return data.settings ?? null;
    },
    [setThemePreference]
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      // Intentionally preserve coreshift_theme in localStorage across logout/login
      setUser(null);
      setSettings(null);
      setCsrfToken(null);
    }
  }, []);

  const updateLocalUser = useCallback((patch: Partial<User>) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const updateLocalSettings = useCallback((next: UserSettings) => {
    setSettings(next);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        settings,
        loading,
        login,
        logout,
        refresh,
        updateLocalUser,
        updateLocalSettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

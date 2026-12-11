import React, { createContext, useCallback, useContext } from 'react';
import { apiFetch } from '../services/api';
import type { ThemePreference, UserSettings } from '../types';
import { useAuth } from './AuthContext';
import { useTheme } from './ThemeContext';

const DEFAULT_PREFS = {
  theme: 'system' as ThemePreference,
  notifyMigrationComplete: true,
  notifyReconciliationMismatch: true,
  notifyFailedRegression: true,
  notifyCriticalRisk: true,
  notifySecurity: true,
  notifyProductStatus: true,
  dateFormat: 'DD/MM/YYYY' as const,
  numberFormat: 'en-IN' as const,
  currencyDisplay: 'INR' as const,
  defaultLandingPage: '/' as const,
  defaultChartRange: 'weekly' as const,
  tableRowsPerPage: 15 as const,
  confirmDestructiveActions: true,
};

interface PreferencesContextValue {
  prefs: Omit<UserSettings, 'id' | 'userId' | 'updatedAt'>;
  savePreferences: (
    patch: Partial<Omit<UserSettings, 'id' | 'userId' | 'updatedAt'>>
  ) => Promise<UserSettings>;
  formatNumber: (value: number) => string;
  formatCurrencyPaise: (paise: number) => string;
  formatDate: (isoOrDate: string | Date) => string;
  formatDateTime: (isoOrDate: string | Date) => string;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const { settings, updateLocalSettings } = useAuth();
  const { themePreference, setThemePreference } = useTheme();

  const prefs: Omit<UserSettings, 'id' | 'userId' | 'updatedAt'> = settings
    ? {
        theme: settings.theme,
        notifyMigrationComplete: settings.notifyMigrationComplete,
        notifyReconciliationMismatch: settings.notifyReconciliationMismatch,
        notifyFailedRegression: settings.notifyFailedRegression,
        notifyCriticalRisk: settings.notifyCriticalRisk,
        notifySecurity: settings.notifySecurity,
        notifyProductStatus: settings.notifyProductStatus,
        dateFormat: settings.dateFormat,
        numberFormat: settings.numberFormat,
        currencyDisplay: settings.currencyDisplay,
        defaultLandingPage: settings.defaultLandingPage,
        defaultChartRange: settings.defaultChartRange,
        tableRowsPerPage: settings.tableRowsPerPage,
        confirmDestructiveActions: settings.confirmDestructiveActions,
      }
    : { ...DEFAULT_PREFS, theme: themePreference };

  const savePreferences = useCallback(
    async (patch: Partial<Omit<UserSettings, 'id' | 'userId' | 'updatedAt'>>) => {
      const previousSettings = settings;
      const previousTheme = themePreference;

      if (patch.theme) {
        setThemePreference(patch.theme);
      }
      if (settings) {
        updateLocalSettings({ ...settings, ...patch });
      }

      try {
        const res = await apiFetch<{ settings: UserSettings }>(
          '/api/settings/preferences',
          {
            method: 'PATCH',
            body: JSON.stringify(patch),
          }
        );
        updateLocalSettings(res.settings);
        if (res.settings.theme) {
          setThemePreference(res.settings.theme);
        }
        return res.settings;
      } catch (err) {
        // Rollback optimistic update on failure
        if (previousSettings) {
          updateLocalSettings(previousSettings);
        }
        if (patch.theme) {
          setThemePreference(previousTheme);
        }
        throw err;
      }
    },
    [settings, themePreference, setThemePreference, updateLocalSettings]
  );

  const formatNumber = useCallback(
    (value: number) => new Intl.NumberFormat(prefs.numberFormat).format(value),
    [prefs.numberFormat]
  );

  const formatCurrencyPaise = useCallback(
    (paise: number) => {
      const rupees = paise / 100;
      return new Intl.NumberFormat(prefs.numberFormat, {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(rupees);
    },
    [prefs.numberFormat]
  );

  const formatDate = useCallback(
    (isoOrDate: string | Date) => {
      const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
      if (Number.isNaN(d.getTime())) return String(isoOrDate);
      if (prefs.dateFormat === 'YYYY-MM-DD') {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
      }
      const locale = prefs.dateFormat === 'MM/DD/YYYY' ? 'en-US' : 'en-GB';
      return new Intl.DateTimeFormat(locale, {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(d);
    },
    [prefs.dateFormat]
  );

  const formatDateTime = useCallback(
    (isoOrDate: string | Date) => {
      const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
      if (Number.isNaN(d.getTime())) return String(isoOrDate);
      const timeStr = new Intl.DateTimeFormat(prefs.numberFormat, {
        hour: '2-digit',
        minute: '2-digit',
      }).format(d);
      return `${formatDate(d)} • ${timeStr}`;
    },
    [formatDate, prefs.numberFormat]
  );

  return (
    <PreferencesContext.Provider
      value={{
        prefs,
        savePreferences,
        formatNumber,
        formatCurrencyPaise,
        formatDate,
        formatDateTime,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used inside PreferencesProvider');
  }
  return ctx;
}

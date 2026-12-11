import {
  Bell,
  CheckCircle2,
  Info,
  Lock,
  Palette,
  Sliders,
  User as UserIcon,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AboutCoreShiftPanel } from '../components/settings/AboutCoreShiftPanel';
import { AppearanceSettingsPanel } from '../components/settings/AppearanceSettingsPanel';
import { NotificationsSettingsPanel } from '../components/settings/NotificationsSettingsPanel';
import { ProfileSettingsPanel } from '../components/settings/ProfileSettingsPanel';
import { SecuritySettingsPanel } from '../components/settings/SecuritySettingsPanel';
import { SystemPreferencesPanel } from '../components/settings/SystemPreferencesPanel';
import { TopUtilityBar } from '../components/TopUtilityBar';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { ApiError, apiFetch } from '../services/api';
import type {
  ActiveSessionInfo,
  NotificationItem,
  User,
  UserSettings,
} from '../types';

interface AllSettingsResponse {
  profile: User;
  settings: UserSettings;
  activeSessions: ActiveSessionInfo[];
  notifications: NotificationItem[];
}

type SettingsTab =
  | 'PROFILE'
  | 'APPEARANCE'
  | 'SECURITY'
  | 'NOTIFICATIONS'
  | 'SYSTEM'
  | 'ABOUT';

const TABS: Array<{ id: SettingsTab; label: string; icon: typeof UserIcon }> = [
  { id: 'PROFILE', label: 'Profile Settings', icon: UserIcon },
  { id: 'APPEARANCE', label: 'Appearance', icon: Palette },
  { id: 'SECURITY', label: 'Security', icon: Lock },
  { id: 'NOTIFICATIONS', label: 'Notifications', icon: Bell },
  { id: 'SYSTEM', label: 'System Preferences', icon: Sliders },
  { id: 'ABOUT', label: 'About CoreShift', icon: Info },
];

export function SettingsPage() {
  const { updateLocalUser, updateLocalSettings } = useAuth();
  const { prefs, savePreferences } = usePreferences();
  const [searchParams] = useSearchParams();

  const initialTabParam = searchParams.get('tab') as SettingsTab | null;
  const [activeTab, setActiveTab] = useState<SettingsTab>(
    initialTabParam && TABS.some((t) => t.id === initialTabParam)
      ? initialTabParam
      : 'PROFILE'
  );

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AllSettingsResponse | null>(null);
  const [savingPref, setSavingPref] = useState(false);

  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const showStatus = (msg: string) => {
    setErrorMessage(null);
    setStatusMessage(msg);
  };

  const showError = (msg: string) => {
    setStatusMessage(null);
    setErrorMessage(msg || null);
  };

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<AllSettingsResponse>('/api/settings');
      setData(res);
      updateLocalUser(res.profile);
      updateLocalSettings(res.settings);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Failed to load settings.');
    } finally {
      setLoading(false);
    }
  }, [updateLocalSettings, updateLocalUser]);

  useEffect(() => {
    let active = true;
    apiFetch<AllSettingsResponse>('/api/settings')
      .then((res) => {
        if (!active) return;
        setData(res);
        updateLocalUser(res.profile);
        updateLocalSettings(res.settings);
        setErrorMessage(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(err instanceof ApiError ? err.message : 'Failed to load settings.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [updateLocalSettings, updateLocalUser]);

  const handlePrefChange = async (
    patch: Partial<Omit<UserSettings, 'id' | 'userId' | 'updatedAt'>>,
    toast: string
  ) => {
    setSavingPref(true);
    try {
      const updated = await savePreferences(patch);
      setData((prev) => (prev ? { ...prev, settings: updated } : prev));
      showStatus(toast);
    } catch (err) {
      showError(err instanceof ApiError ? err.message : 'Failed to save setting.');
    } finally {
      setSavingPref(false);
    }
  };

  const confirmDestructive = (
    title: string,
    description: string,
    confirmLabel: string,
    action: () => Promise<void>
  ) => {
    if (prefs.confirmDestructiveActions) {
      setConfirmAction({ title, description, confirmLabel, onConfirm: action });
    } else {
      void action();
    }
  };

  const handleMarkNotificationRead = async (id: number) => {
    await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    setData((prev) =>
      prev
        ? {
            ...prev,
            notifications: prev.notifications.map((n) =>
              n.id === id ? { ...n, isRead: true } : n
            ),
          }
        : prev
    );
  };

  const handleMarkAllNotificationsRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'POST' });
    setData((prev) =>
      prev
        ? {
            ...prev,
            notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
          }
        : prev
    );
    showStatus('All notifications marked as read.');
  };

  const unreadNotifications =
    data?.notifications.filter((n) => !n.isRead).length ?? 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
            Workspace Configuration &amp; Account Controls
          </span>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
            Settings
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Persistent profile, Light/Dark/System theme, active session security, database notifications, and operational preferences.
          </p>
        </div>
        <div className="w-full lg:w-[380px]">
          <TopUtilityBar />
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border px-4 py-2.5 text-xs flex items-center gap-2"
          style={{
            backgroundColor: 'var(--badge-success-bg)',
            color: 'var(--badge-success-text)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border px-4 py-2.5 text-xs"
          style={{
            backgroundColor: 'var(--badge-danger-bg)',
            color: 'var(--badge-danger-text)',
            borderColor: 'var(--badge-danger-border)',
          }}
        >
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 flex flex-col gap-2">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setStatusMessage(null);
                  setErrorMessage(null);
                }}
                className={`flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'cs-btn-primary border-transparent'
                    : 'cs-card text-[var(--text-primary)] hover:border-[var(--border-subtle)]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
                    }`}
                  />
                  <span className="text-xs font-bold">{label}</span>
                </span>
                {id === 'NOTIFICATIONS' && unreadNotifications > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent)] text-white">
                    {unreadNotifications}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 rounded-[20px] cs-card-surface p-6">
          {loading && !data ? (
            <div className="py-16 text-center text-xs text-[var(--text-secondary)]">
              Loading account settings...
            </div>
          ) : (
            <>
              {activeTab === 'PROFILE' && data && (
                <ProfileSettingsPanel
                  key={`${data.profile.name}-${data.profile.avatarDataUrl ?? 'none'}`}
                  profile={data.profile}
                  onUpdated={(updatedProfile, msg) => {
                    setData((prev) =>
                      prev ? { ...prev, profile: updatedProfile } : prev
                    );
                    updateLocalUser(updatedProfile);
                    showStatus(msg);
                  }}
                  onStatus={showStatus}
                  onError={showError}
                />
              )}

              {activeTab === 'APPEARANCE' && (
                <AppearanceSettingsPanel
                  saving={savingPref}
                  onChangePref={handlePrefChange}
                />
              )}

              {activeTab === 'SECURITY' && data && (
                <SecuritySettingsPanel
                  profile={data.profile}
                  activeSessions={data.activeSessions}
                  onRefresh={loadSettings}
                  onStatus={showStatus}
                  onError={showError}
                  confirmDestructive={confirmDestructive}
                />
              )}

              {activeTab === 'NOTIFICATIONS' && data && (
                <NotificationsSettingsPanel
                  notifications={data.notifications}
                  savingPref={savingPref}
                  onChangePref={handlePrefChange}
                  onMarkRead={handleMarkNotificationRead}
                  onMarkAllRead={handleMarkAllNotificationsRead}
                />
              )}

              {activeTab === 'SYSTEM' && (
                <SystemPreferencesPanel
                  savingPref={savingPref}
                  onChangePref={handlePrefChange}
                  confirmDestructive={confirmDestructive}
                />
              )}

              {activeTab === 'ABOUT' && <AboutCoreShiftPanel />}
            </>
          )}
        </div>
      </div>

      {confirmAction && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="cs-card-surface rounded-[24px] max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              {confirmAction.title}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {confirmAction.description}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="cs-btn-secondary text-xs font-medium px-4 py-2 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const fn = confirmAction.onConfirm;
                  setConfirmAction(null);
                  void fn();
                }}
                className="cs-btn-primary text-xs font-medium px-4 py-2 rounded-xl cursor-pointer"
              >
                {confirmAction.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

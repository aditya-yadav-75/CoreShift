import {
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  FileText,
  Info,
  Laptop,
  Lock,
  LogOut,
  Moon,
  Palette,
  RotateCcw,
  Sliders,
  Sun,
  Trash2,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { TopUtilityBar } from '../components/TopUtilityBar';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useTheme } from '../context/ThemeContext';
import { ApiError, apiFetch } from '../services/api';
import type {
  ActiveSessionInfo,
  NotificationItem,
  ThemePreference,
  User,
  UserSettings,
} from '../types';

interface AllSettingsResponse {
  profile: User;
  settings: UserSettings;
  activeSessions: ActiveSessionInfo[];
  notifications: NotificationItem[];
  sessionSecurity: {
    sessionCookie: string;
    csrfProtection: string;
    passwordHashing: string;
    tokenExpiresAt: string;
  };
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

const MAX_AVATAR_BYTES = 512 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export function SettingsPage() {
  const { user, logout, updateLocalUser, updateLocalSettings } = useAuth();
  const { prefs, savePreferences, formatDate, formatDateTime, formatNumber, formatCurrencyPaise } =
    usePreferences();
  const { themePreference, resolvedTheme } = useTheme();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const initialTabParam = searchParams.get('tab') as SettingsTab | null;
  const [activeTab, setActiveTab] = useState<SettingsTab>(
    initialTabParam && TABS.some((t) => t.id === initialTabParam)
      ? initialTabParam
      : 'PROFILE'
  );

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AllSettingsResponse | null>(null);

  // Profile form state
  const [nameInput, setNameInput] = useState(user?.name ?? '');
  const [avatarDraft, setAvatarDraft] = useState<string | null>(user?.avatarDataUrl ?? null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Security state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [busySessionId, setBusySessionId] = useState<string | null>(null);
  const [loggingOutAll, setLoggingOutAll] = useState(false);

  // Preference saving state
  const [savingPref, setSavingPref] = useState(false);

  // Confirmation modal for destructive actions
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<AllSettingsResponse>('/api/settings');
      setData(res);
      setNameInput(res.profile.name);
      setAvatarDraft(res.profile.avatarDataUrl ?? null);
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
    void loadSettings();
  }, [loadSettings]);

  const clearBanners = () => {
    setStatusMessage(null);
    setErrorMessage(null);
  };

  const runDestructiveOrDirect = (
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

  // Profile handlers
  const isProfileDirty =
    data !== null &&
    (nameInput.trim() !== data.profile.name ||
      avatarDraft !== (data.profile.avatarDataUrl ?? null));

  const handleAvatarSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    clearBanners();
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setErrorMessage('Invalid image type. Please upload a PNG, JPEG, or WebP image.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setErrorMessage('Image size exceeds 512 KB. Please select a smaller image.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarDraft(reader.result);
      }
    };
    reader.onerror = () => {
      setErrorMessage('Failed to read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleDiscardProfile = () => {
    if (!data) return;
    clearBanners();
    setNameInput(data.profile.name);
    setAvatarDraft(data.profile.avatarDataUrl ?? null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setStatusMessage('Unsaved profile changes discarded.');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    clearBanners();
    setSavingProfile(true);
    try {
      const res = await apiFetch<{ message: string; profile: User }>(
        '/api/settings/profile',
        {
          method: 'PATCH',
          body: JSON.stringify({
            name: nameInput.trim(),
            avatarDataUrl: avatarDraft,
          }),
        }
      );
      setData((prev) => (prev ? { ...prev, profile: res.profile } : prev));
      updateLocalUser(res.profile);
      setNameInput(res.profile.name);
      setAvatarDraft(res.profile.avatarDataUrl ?? null);
      setStatusMessage(res.message);
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Unable to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  // Immediate DB-persisted preference updater
  const handlePrefChange = async (
    patch: Partial<Omit<UserSettings, 'id' | 'userId' | 'updatedAt'>>,
    toast: string
  ) => {
    clearBanners();
    setSavingPref(true);
    try {
      const updated = await savePreferences(patch);
      setData((prev) => (prev ? { ...prev, settings: updated } : prev));
      setStatusMessage(toast);
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Failed to save setting.');
    } finally {
      setSavingPref(false);
    }
  };

  // Security handlers
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearBanners();
    setSavingPassword(true);
    try {
      const res = await apiFetch<{ message: string; passwordUpdatedAt: string }>(
        '/api/settings/change-password',
        {
          method: 'POST',
          body: JSON.stringify({
            currentPassword,
            newPassword,
            confirmPassword,
          }),
        }
      );
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      await loadSettings();
      setStatusMessage(res.message);
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Unable to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRevokeSession = async (session: ActiveSessionInfo) => {
    clearBanners();
    setBusySessionId(session.id);
    try {
      const res = await apiFetch<{ message: string; revokedCurrent: boolean }>(
        `/api/settings/sessions/${encodeURIComponent(session.id)}`,
        { method: 'DELETE' }
      );
      if (res.revokedCurrent) {
        await logout();
        navigate('/login', { replace: true });
        return;
      }
      await loadSettings();
      setStatusMessage(res.message);
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Unable to revoke session.');
    } finally {
      setBusySessionId(null);
    }
  };

  const handleLogoutAllSessions = async () => {
    clearBanners();
    setLoggingOutAll(true);
    try {
      await apiFetch('/api/settings/logout-all', { method: 'POST' });
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Unable to sign out all sessions.'
      );
      setLoggingOutAll(false);
    }
  };

  // Notification center handlers inside Settings -> Notifications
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
    setStatusMessage('All notifications marked as read.');
  };

  const unreadNotifications =
    data?.notifications.filter((n) => !n.isRead).length ?? 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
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
        {/* Left Settings Categories */}
        <div className="lg:col-span-4 flex flex-col gap-2">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  clearBanners();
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

        {/* Right Settings Panel */}
        <div className="lg:col-span-8 rounded-[20px] cs-card-surface p-6">
          {loading && !data ? (
            <div className="py-16 text-center text-xs text-[var(--text-secondary)]">
              Loading account settings...
            </div>
          ) : (
            <>
              {/* 1. PROFILE SETTINGS */}
              {activeTab === 'PROFILE' && data && (
                <form onSubmit={handleSaveProfile} className="space-y-5">
                  <div className="pb-3 border-b border-[var(--border-subtle)]">
                    <h2 className="text-base font-bold text-[var(--text-primary)]">
                      Profile Settings
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      Manage your authenticated display name and profile avatar persisted in SQLite.
                    </p>
                  </div>

                  {/* Avatar & Identity Card */}
                  <div className="cs-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      {avatarDraft ? (
                        <img
                          src={avatarDraft}
                          alt={nameInput || data.profile.name}
                          className="w-14 h-14 rounded-full object-cover border border-[var(--border-subtle)] shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-full cs-btn-primary font-extrabold text-lg flex items-center justify-center shrink-0">
                          {(nameInput || data.profile.name).charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-bold text-[var(--text-primary)]">
                          {nameInput || data.profile.name}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {data.profile.email}
                        </p>
                        <span className="inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full cs-card-surface text-[var(--accent)]">
                          {data.profile.role}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        aria-label="Upload avatar image"
                        onChange={handleAvatarSelected}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 cs-btn-secondary text-xs font-medium px-3 py-2 rounded-xl cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Upload Avatar
                      </button>
                      {avatarDraft && (
                        <button
                          type="button"
                          onClick={() => setAvatarDraft(null)}
                          className="inline-flex items-center gap-1 cs-btn-secondary text-xs font-medium px-3 py-2 rounded-xl cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] -mt-2">
                    Accepted avatar formats: PNG, JPEG, or WebP up to 512 KB.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="profile-name"
                        className="block text-xs font-medium text-[var(--text-primary)] mb-1.5"
                      >
                        Display Name
                      </label>
                      <input
                        id="profile-name"
                        type="text"
                        required
                        minLength={2}
                        maxLength={80}
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        className="w-full cs-input rounded-xl px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
                        Authenticated Email
                      </label>
                      <input
                        type="email"
                        disabled
                        value={data.profile.email}
                        className="w-full cs-input rounded-xl px-3.5 py-2.5 text-sm opacity-70 cursor-not-allowed"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Account created:{' '}
                      <strong>
                        {data.profile.createdAt
                          ? formatDate(data.profile.createdAt)
                          : 'N/A'}
                      </strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!isProfileDirty || savingProfile}
                        onClick={handleDiscardProfile}
                        className="cs-btn-secondary disabled:opacity-40 text-xs font-medium px-4 py-2.5 rounded-xl cursor-pointer"
                      >
                        Discard Changes
                      </button>
                      <button
                        type="submit"
                        disabled={!isProfileDirty || savingProfile}
                        className="cs-btn-primary disabled:opacity-40 text-xs font-medium px-5 py-2.5 rounded-xl cursor-pointer"
                      >
                        {savingProfile ? 'Saving...' : 'Save Profile'}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* 2. APPEARANCE (REAL LIGHT / DARK / SYSTEM THEMES) */}
              {activeTab === 'APPEARANCE' && (
                <div className="space-y-5">
                  <div className="pb-3 border-b border-[var(--border-subtle)]">
                    <h2 className="text-base font-bold text-[var(--text-primary)]">
                      Appearance &amp; Theme
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      Switch between Light, Dark, and System-synchronized themes across the entire CoreShift workspace, charts, diagrams, and login screen.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    {(
                      [
                        {
                          id: 'light' as ThemePreference,
                          title: 'Light',
                          desc: 'Crisp #F5F6F8 canvas, #FFFFFF shell, and #111111 sidebar.',
                          icon: Sun,
                          swatches: ['#F5F6F8', '#FFFFFF', '#111111', '#2563EB'],
                        },
                        {
                          id: 'dark' as ThemePreference,
                          title: 'Dark',
                          desc: 'Low-glare #101114 canvas, #181A1F surface, and #090A0C sidebar.',
                          icon: Moon,
                          swatches: ['#101114', '#181A1F', '#090A0C', '#3B82F6'],
                        },
                        {
                          id: 'system' as ThemePreference,
                          title: 'System',
                          desc: `Follows OS preference (currently ${resolvedTheme}).`,
                          icon: Laptop,
                          swatches: ['#F5F6F8', '#181A1F', '#2B2E35', '#3B82F6'],
                        },
                      ] as const
                    ).map((opt) => {
                      const Icon = opt.icon;
                      const selected = themePreference === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={savingPref}
                          onClick={() =>
                            void handlePrefChange(
                              { theme: opt.id },
                              `Theme updated to ${opt.title}.`
                            )
                          }
                          aria-pressed={selected}
                          className={`text-left rounded-2xl p-4 border transition-all cursor-pointer disabled:opacity-60 ${
                            selected
                              ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/25 cs-card-surface'
                              : 'cs-card hover:border-[var(--border-subtle)]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                              <Icon className="w-4 h-4 text-[var(--accent)]" />
                              {opt.title}
                            </span>
                            {selected && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent)] text-white">
                                Active
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[var(--text-secondary)] mt-2 leading-relaxed">
                            {opt.desc}
                          </p>
                          <div className="flex items-center gap-1.5 mt-3">
                            {opt.swatches.map((hex) => (
                              <span
                                key={hex}
                                className="w-4 h-4 rounded-full border border-[var(--border-subtle)]"
                                style={{ backgroundColor: hex }}
                                title={hex}
                              />
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="cs-card rounded-2xl p-4 text-xs text-[var(--text-secondary)]">
                    Active theme token set:{' '}
                    <strong className="text-[var(--text-primary)] uppercase">
                      {resolvedTheme}
                    </strong>{' '}
                    (preference:{' '}
                    <strong className="text-[var(--text-primary)]">{themePreference}</strong>).
                    Persisted in SQLite and preserved across logout/login.
                  </div>
                </div>
              )}

              {/* 3. SECURITY SETTINGS */}
              {activeTab === 'SECURITY' && data && (
                <div className="space-y-6">
                  <div className="pb-3 border-b border-[var(--border-subtle)]">
                    <h2 className="text-base font-bold text-[var(--text-primary)]">
                      Security &amp; Session Management
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      Change your bcrypt-hashed password (automatically invalidates prior sessions) and manage active sessions.
                    </p>
                  </div>

                  {/* Security Posture Summary */}
                  <div className="cs-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="text-[10px] uppercase font-bold text-[var(--text-secondary)]">
                        Last Password Change
                      </p>
                      <p className="font-semibold text-[var(--text-primary)] mt-1">
                        {data.profile.passwordUpdatedAt
                          ? formatDateTime(data.profile.passwordUpdatedAt)
                          : 'Initial Seeded Credential'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-bold text-[var(--text-secondary)]">
                        Session &amp; CSRF Protection
                      </p>
                      <p className="font-semibold text-[var(--text-primary)] mt-1">
                        HTTP-Only HMAC Cookie + X-CSRF-Token
                      </p>
                    </div>
                  </div>

                  {/* Change Password Form */}
                  <form onSubmit={handleChangePassword} className="space-y-3.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Change Password
                    </h3>
                    <div>
                      <label
                        htmlFor="current-password"
                        className="block text-xs font-medium text-[var(--text-primary)] mb-1"
                      >
                        Current Password
                      </label>
                      <input
                        id="current-password"
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full cs-input rounded-xl px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="new-password"
                          className="block text-xs font-medium text-[var(--text-primary)] mb-1"
                        >
                          New Password (min 8 chars)
                        </label>
                        <input
                          id="new-password"
                          type="password"
                          required
                          minLength={8}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full cs-input rounded-xl px-3.5 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="confirm-password"
                          className="block text-xs font-medium text-[var(--text-primary)] mb-1"
                        >
                          Confirm New Password
                        </label>
                        <input
                          id="confirm-password"
                          type="password"
                          required
                          minLength={8}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="w-full cs-input rounded-xl px-3.5 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={savingPassword}
                        className="cs-btn-primary disabled:opacity-60 text-xs font-medium px-5 py-2.5 rounded-xl cursor-pointer"
                      >
                        {savingPassword ? 'Updating...' : 'Update Password'}
                      </button>
                    </div>
                  </form>

                  {/* Active Sessions List */}
                  <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                          Active Sessions ({data.activeSessions.length})
                        </h3>
                      </div>
                      <button
                        type="button"
                        disabled={loggingOutAll}
                        onClick={() =>
                          runDestructiveOrDirect(
                            'Logout from All Sessions?',
                            'This will immediately revoke every active session including your current browser and redirect to Login.',
                            'Logout All Sessions',
                            handleLogoutAllSessions
                          )
                        }
                        className="inline-flex items-center gap-1.5 cs-btn-secondary text-xs font-medium px-3.5 py-2 rounded-xl cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        {loggingOutAll ? 'Signing Out...' : 'Logout from All Sessions'}
                      </button>
                    </div>

                    <div className="space-y-2">
                      {data.activeSessions.map((s) => (
                        <div
                          key={s.id}
                          className="cs-card rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[var(--text-primary)] truncate">
                                {s.userAgent.slice(0, 56)}
                              </span>
                              {s.isCurrent && (
                                <span
                                  className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                                  style={{
                                    backgroundColor: 'var(--badge-success-bg)',
                                    color: 'var(--badge-success-text)',
                                  }}
                                >
                                  Current Session
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                              IP: {s.ipAddress} &bull; Signed in: {formatDateTime(s.createdAt)} &bull; Expires:{' '}
                              {formatDate(s.expiresAt)}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={busySessionId === s.id}
                            onClick={() =>
                              runDestructiveOrDirect(
                                'Revoke Session?',
                                s.isCurrent
                                  ? 'Revoking your current session will sign you out immediately.'
                                  : 'This session will be terminated and require sign-in again.',
                                'Revoke Session',
                                () => handleRevokeSession(s)
                              )
                            }
                            className="cs-btn-secondary text-[11px] font-medium px-3 py-1.5 rounded-xl shrink-0 cursor-pointer"
                          >
                            {busySessionId === s.id ? 'Revoking...' : 'Revoke'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 4. NOTIFICATION PREFERENCES + IN-APP CENTRE */}
              {activeTab === 'NOTIFICATIONS' && data && (
                <div className="space-y-5">
                  <div className="pb-3 border-b border-[var(--border-subtle)]">
                    <h2 className="text-base font-bold text-[var(--text-primary)]">
                      Notification Preferences &amp; Centre
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      Control which migration, reconciliation, regression, risk, security, and product events generate in-app notifications. Saved immediately to SQLite.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        {
                          key: 'notifyMigrationComplete' as const,
                          title: 'Migration completion alerts',
                          desc: 'Notify when a parallel-run wave completes with 0 unexplained variance.',
                        },
                        {
                          key: 'notifyReconciliationMismatch' as const,
                          title: 'Reconciliation mismatch alerts',
                          desc: 'Alert when any >= 1 paisa discrepancy is flagged.',
                        },
                        {
                          key: 'notifyFailedRegression' as const,
                          title: 'Failed regression test alerts',
                          desc: 'Notify when a QA test case transitions to FAILED.',
                        },
                        {
                          key: 'notifyCriticalRisk' as const,
                          title: 'Critical risk alerts',
                          desc: 'Alert on new CRITICAL RMMM risks (e.g., retiring COBOL SMEs).',
                        },
                        {
                          key: 'notifySecurity' as const,
                          title: 'Security alerts',
                          desc: 'Notify on password changes and session invalidations.',
                        },
                        {
                          key: 'notifyProductStatus' as const,
                          title: 'Product migration status updates',
                          desc: 'Notify on synthetic fixture or product-slice updates.',
                        },
                      ] as const
                    ).map((item) => (
                      <label
                        key={item.key}
                        className="cs-card rounded-2xl p-3.5 flex items-start justify-between gap-3 cursor-pointer"
                      >
                        <div>
                          <p className="text-xs font-bold text-[var(--text-primary)]">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                            {item.desc}
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          disabled={savingPref}
                          checked={prefs[item.key]}
                          onChange={(e) =>
                            void handlePrefChange(
                              { [item.key]: e.target.checked },
                              `${item.title} ${e.target.checked ? 'enabled' : 'disabled'}.`
                            )
                          }
                          className="w-4 h-4 mt-0.5 accent-[var(--accent)] shrink-0"
                        />
                      </label>
                    ))}
                  </div>

                  {/* In-App Notification Feed */}
                  <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        In-App Notification History ({unreadNotifications} unread)
                      </h3>
                      {unreadNotifications > 0 && (
                        <button
                          type="button"
                          onClick={() => void handleMarkAllNotificationsRead()}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Mark all as read
                        </button>
                      )}
                    </div>

                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {data.notifications.length === 0 ? (
                        <p className="text-xs text-[var(--text-secondary)] py-4 text-center">
                          No notifications recorded yet.
                        </p>
                      ) : (
                        data.notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`cs-card rounded-2xl p-3 flex items-start justify-between gap-3 text-xs ${
                              n.isRead ? 'opacity-65' : ''
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full cs-card-surface text-[var(--accent)]">
                                  {n.category}
                                </span>
                                <span className="text-[10px] text-[var(--text-secondary)]">
                                  {formatDateTime(n.createdAt)}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  if (!n.isRead) void handleMarkNotificationRead(n.id);
                                  navigate(n.targetRoute);
                                }}
                                className="text-left mt-1 cursor-pointer hover:underline"
                              >
                                <p className="font-bold text-[var(--text-primary)]">{n.title}</p>
                              </button>
                              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                                {n.message}
                              </p>
                            </div>
                            {!n.isRead && (
                              <button
                                type="button"
                                onClick={() => void handleMarkNotificationRead(n.id)}
                                className="inline-flex items-center gap-1 cs-btn-secondary text-[10px] font-medium px-2.5 py-1 rounded-lg shrink-0 cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                Read
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 5. SYSTEM PREFERENCES */}
              {activeTab === 'SYSTEM' && (
                <div className="space-y-5">
                  <div className="pb-3 border-b border-[var(--border-subtle)]">
                    <h2 className="text-base font-bold text-[var(--text-primary)]">
                      System &amp; Operational Preferences
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      Configure locale-aware date/number formatting, landing route, chart range, table pagination, and destructive action confirmations.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label
                        htmlFor="pref-date-format"
                        className="block text-xs font-medium text-[var(--text-primary)] mb-1.5"
                      >
                        Date Format
                      </label>
                      <select
                        id="pref-date-format"
                        disabled={savingPref}
                        value={prefs.dateFormat}
                        onChange={(e) =>
                          void handlePrefChange(
                            { dateFormat: e.target.value as UserSettings['dateFormat'] },
                            'Date format updated.'
                          )
                        }
                        className="w-full cs-input rounded-xl px-3 py-2 text-xs font-medium"
                      >
                        <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                        <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                        <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="pref-number-format"
                        className="block text-xs font-medium text-[var(--text-primary)] mb-1.5"
                      >
                        Number Grouping
                      </label>
                      <select
                        id="pref-number-format"
                        disabled={savingPref}
                        value={prefs.numberFormat}
                        onChange={(e) =>
                          void handlePrefChange(
                            { numberFormat: e.target.value as UserSettings['numberFormat'] },
                            'Number formatting updated.'
                          )
                        }
                        className="w-full cs-input rounded-xl px-3 py-2 text-xs font-medium"
                      >
                        <option value="en-IN">Indian (9,00,000)</option>
                        <option value="en-US">International (900,000)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[var(--text-primary)] mb-1.5">
                        Currency Display
                      </label>
                      <input
                        type="text"
                        disabled
                        value="INR (₹ • Integer Paise)"
                        className="w-full cs-input rounded-xl px-3 py-2 text-xs font-medium opacity-75 cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="pref-landing"
                        className="block text-xs font-medium text-[var(--text-primary)] mb-1.5"
                      >
                        Default Landing Page
                      </label>
                      <select
                        id="pref-landing"
                        disabled={savingPref}
                        value={prefs.defaultLandingPage}
                        onChange={(e) =>
                          void handlePrefChange(
                            {
                              defaultLandingPage: e.target
                                .value as UserSettings['defaultLandingPage'],
                            },
                            'Default landing page updated.'
                          )
                        }
                        className="w-full cs-input rounded-xl px-3 py-2 text-xs font-medium"
                      >
                        <option value="/">Overview Dashboard</option>
                        <option value="/parallel-run">Parallel Run</option>
                        <option value="/accounts">Accounts &amp; Products</option>
                        <option value="/qa">Quality Assurance</option>
                        <option value="/architecture">Architecture</option>
                        <option value="/estimation">COCOMO Estimation</option>
                        <option value="/risk-management">Risk Management</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="pref-chart-range"
                        className="block text-xs font-medium text-[var(--text-primary)] mb-1.5"
                      >
                        Default Chart Time Range
                      </label>
                      <select
                        id="pref-chart-range"
                        disabled={savingPref}
                        value={prefs.defaultChartRange}
                        onChange={(e) =>
                          void handlePrefChange(
                            {
                              defaultChartRange: e.target
                                .value as UserSettings['defaultChartRange'],
                            },
                            'Default chart time range updated.'
                          )
                        }
                        className="w-full cs-input rounded-xl px-3 py-2 text-xs font-medium"
                      >
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                        <option value="waves">By Wave</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="pref-rows"
                        className="block text-xs font-medium text-[var(--text-primary)] mb-1.5"
                      >
                        Table Rows Per Page
                      </label>
                      <select
                        id="pref-rows"
                        disabled={savingPref}
                        value={prefs.tableRowsPerPage}
                        onChange={(e) =>
                          void handlePrefChange(
                            {
                              tableRowsPerPage: Number(
                                e.target.value
                              ) as UserSettings['tableRowsPerPage'],
                            },
                            'Table page size updated.'
                          )
                        }
                        className="w-full cs-input rounded-xl px-3 py-2 text-xs font-medium"
                      >
                        <option value={10}>10 rows</option>
                        <option value={15}>15 rows</option>
                        <option value={25}>25 rows</option>
                        <option value={50}>50 rows</option>
                      </select>
                    </div>
                  </div>

                  <label className="cs-card rounded-2xl p-4 flex items-center justify-between gap-4 cursor-pointer">
                    <div>
                      <p className="text-xs font-bold text-[var(--text-primary)]">
                        Confirm Before Destructive Actions
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        Prompt for confirmation before revoking sessions, logging out everywhere, or resetting preferences.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      disabled={savingPref}
                      checked={prefs.confirmDestructiveActions}
                      onChange={(e) =>
                        void handlePrefChange(
                          { confirmDestructiveActions: e.target.checked },
                          `Destructive confirmations ${e.target.checked ? 'enabled' : 'disabled'}.`
                        )
                      }
                      className="w-4 h-4 accent-[var(--accent)]"
                    />
                  </label>

                  <div className="cs-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
                    <div>
                      <p className="font-bold text-[var(--text-primary)]">
                        Live Locale Formatting Preview
                      </p>
                      <p className="text-[var(--text-secondary)] mt-1">
                        Accounts: <strong className="text-[var(--text-primary)]">{formatNumber(900000)}</strong> &bull; Ledger:{' '}
                        <strong className="text-[var(--text-primary)]">{formatCurrencyPaise(123456789)}</strong> &bull; Date:{' '}
                        <strong className="text-[var(--text-primary)]">{formatDate(new Date())}</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runDestructiveOrDirect(
                          'Reset Operational Preferences?',
                          'Restore Date Format, Number Grouping, Landing Page, Chart Range, Table Page Size, and Notifications to defaults.',
                          'Reset Preferences',
                          () =>
                            handlePrefChange(
                              {
                                theme: 'system',
                                notifyMigrationComplete: true,
                                notifyReconciliationMismatch: true,
                                notifyFailedRegression: true,
                                notifyCriticalRisk: true,
                                notifySecurity: true,
                                notifyProductStatus: true,
                                dateFormat: 'DD/MM/YYYY',
                                numberFormat: 'en-IN',
                                currencyDisplay: 'INR',
                                defaultLandingPage: '/',
                                defaultChartRange: 'weekly',
                                tableRowsPerPage: 15,
                                confirmDestructiveActions: true,
                              },
                              'System preferences restored to defaults.'
                            )
                        )
                      }
                      className="inline-flex items-center gap-1.5 cs-btn-secondary text-xs font-medium px-3.5 py-2 rounded-xl cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset Defaults
                    </button>
                  </div>
                </div>
              )}

              {/* 6. ABOUT CORESHIFT */}
              {activeTab === 'ABOUT' && (
                <div className="space-y-5">
                  <div className="pb-3 border-b border-[var(--border-subtle)]">
                    <h2 className="text-base font-bold text-[var(--text-primary)]">
                      About CoreShift
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      Academic Software Engineering &amp; Project Management Demonstration
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                    <div className="cs-card rounded-2xl p-4">
                      <p className="text-[11px] text-[var(--text-secondary)]">Product &amp; Version</p>
                      <p className="text-sm font-bold text-[var(--text-primary)] mt-1">
                        CoreShift v1.0.0
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                        Legacy Banking Migration &amp; Parallel-Run Reconciliation Workbench
                      </p>
                    </div>
                    <div className="cs-card rounded-2xl p-4">
                      <p className="text-[11px] text-[var(--text-secondary)]">Academic Context</p>
                      <p className="text-sm font-bold text-[var(--text-primary)] mt-1">
                        Case Study No. 13 • B.Tech CSE, Semester III
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                        Subject: Software Engineering &amp; Project Management
                      </p>
                    </div>
                    <div className="cs-card rounded-2xl p-4 sm:col-span-2">
                      <p className="text-[11px] text-[var(--text-secondary)]">Technology Stack</p>
                      <p className="text-xs font-semibold text-[var(--text-primary)] mt-1">
                        React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Mermaid, Node.js, Express, Zod, Prisma ORM, SQLite, bcrypt, Vitest
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[var(--border-subtle)] p-4 cs-card text-xs text-[var(--text-secondary)] leading-relaxed">
                    <strong className="text-[var(--text-primary)]">
                      Academic Simulation Disclaimer:
                    </strong>{' '}
                    CoreShift is an educational demonstration modeling the migration of a 1,200 KLOC COBOL core (900,000 accounts, 14 product types) to a 220 KLOC modern stack. All accounts, balances, and calculations are synthetic and never connect to real banking systems.
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 cs-card rounded-2xl p-4">
                    <div>
                      <p className="text-xs font-bold text-[var(--text-primary)]">
                        Project Documentation &amp; Architecture
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        Open SRS, Reengineering Plan, Parallel-Run Strategy, COCOMO Report, Cutover Runbook &amp; Syllabus Mapping.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => navigate('/architecture')}
                        className="cs-btn-secondary text-xs font-medium px-3.5 py-2.5 rounded-xl cursor-pointer"
                      >
                        Architecture
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('/documentation')}
                        className="inline-flex items-center gap-1.5 cs-btn-primary text-xs font-medium px-4 py-2.5 rounded-xl cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Open Docs
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Confirmation Modal for Destructive Actions */}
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

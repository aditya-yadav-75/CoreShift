import { LogOut } from 'lucide-react';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { usePreferences } from '../../context/PreferencesContext';
import { ApiError, apiFetch } from '../../services/api';
import type { ActiveSessionInfo, User } from '../../types';

interface Props {
  profile: User;
  activeSessions: ActiveSessionInfo[];
  onRefresh: () => Promise<void>;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
  confirmDestructive: (
    title: string,
    description: string,
    confirmLabel: string,
    action: () => Promise<void>
  ) => void;
}

export function SecuritySettingsPanel({
  profile,
  activeSessions,
  onRefresh,
  onStatus,
  onError,
  confirmDestructive,
}: Props) {
  const { logout } = useAuth();
  const { formatDate, formatDateTime } = usePreferences();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [busySessionId, setBusySessionId] = useState<string | null>(null);
  const [loggingOutAll, setLoggingOutAll] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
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
      await onRefresh();
      onStatus(res.message);
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Unable to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRevokeSession = async (session: ActiveSessionInfo) => {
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
      await onRefresh();
      onStatus(res.message);
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Unable to revoke session.');
    } finally {
      setBusySessionId(null);
    }
  };

  const handleLogoutAllSessions = async () => {
    setLoggingOutAll(true);
    try {
      await apiFetch('/api/settings/logout-all', { method: 'POST' });
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      onError(
        err instanceof ApiError ? err.message : 'Unable to sign out all sessions.'
      );
      setLoggingOutAll(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-3 border-b border-[var(--border-subtle)]">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          Security &amp; Session Management
        </h2>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Change your bcrypt-hashed password (automatically invalidates prior sessions) and manage active sessions.
        </p>
      </div>

      <div className="cs-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <p className="text-[10px] uppercase font-bold text-[var(--text-secondary)]">
            Last Password Change
          </p>
          <p className="font-semibold text-[var(--text-primary)] mt-1">
            {profile.passwordUpdatedAt
              ? formatDateTime(profile.passwordUpdatedAt)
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

      <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Active Sessions ({activeSessions.length})
          </h3>
          <button
            type="button"
            disabled={loggingOutAll}
            onClick={() =>
              confirmDestructive(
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
          {activeSessions.map((s) => (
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
                  confirmDestructive(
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
  );
}

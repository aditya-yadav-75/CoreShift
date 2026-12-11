import { Check, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePreferences } from '../../context/PreferencesContext';
import type { NotificationItem, UserSettings } from '../../types';

interface Props {
  notifications: NotificationItem[];
  savingPref: boolean;
  onChangePref: (
    patch: Partial<Omit<UserSettings, 'id' | 'userId' | 'updatedAt'>>,
    toast: string
  ) => Promise<void>;
  onMarkRead: (id: number) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
}

const NOTIFICATION_CATEGORIES = [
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
] as const;

export function NotificationsSettingsPanel({
  notifications,
  savingPref,
  onChangePref,
  onMarkRead,
  onMarkAllRead,
}: Props) {
  const { prefs, formatDateTime } = usePreferences();
  const navigate = useNavigate();
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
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
        {NOTIFICATION_CATEGORIES.map((item) => (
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
                void onChangePref(
                  { [item.key]: e.target.checked },
                  `${item.title} ${e.target.checked ? 'enabled' : 'disabled'}.`
                )
              }
              className="w-4 h-4 mt-0.5 accent-[var(--accent)] shrink-0"
            />
          </label>
        ))}
      </div>

      <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            In-App Notification History ({unreadCount} unread)
          </h3>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void onMarkAllRead()}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark all as read
            </button>
          )}
        </div>

        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {notifications.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)] py-4 text-center">
              No notifications recorded yet.
            </p>
          ) : (
            notifications.map((n) => (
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
                      if (!n.isRead) void onMarkRead(n.id);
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
                    onClick={() => void onMarkRead(n.id)}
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
  );
}

import {
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  FileText,
  LogOut,
  Search,
  Settings,
  Shield,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { apiFetch } from '../services/api';
import type { NotificationItem } from '../types';

interface SearchResult {
  type: string;
  title: string;
  subtitle: string;
  route: string;
}

const CATEGORY_LABELS: Record<NotificationItem['category'], string> = {
  MIGRATION_COMPLETE: 'Migration',
  RECONCILIATION_MISMATCH: 'Reconciliation',
  FAILED_REGRESSION: 'Regression',
  CRITICAL_RISK: 'Critical Risk',
  SECURITY: 'Security',
  PRODUCT_STATUS: 'Product Status',
};

export function TopUtilityBar() {
  const { user, logout } = useAuth();
  const { formatDateTime } = usePreferences();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await apiFetch<{
        notifications: NotificationItem[];
        unreadCount: number;
      }>('/api/notifications');
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch {
      // ignore if unauthenticated
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<{
      notifications: NotificationItem[];
      unreadCount: number;
    }>('/api/notifications')
      .then((res) => {
        if (!active) return;
        setNotifications(res.notifications);
        setUnreadCount(res.unreadCount);
      })
      .catch(() => {
        // ignore if unauthenticated
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
        setNotifOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      return;
    }
    const timer = setTimeout(() => {
      void apiFetch<{ results: SearchResult[] }>(
        `/api/dashboard/search?q=${encodeURIComponent(trimmed)}`
      )
        .then((res) => {
          setResults(res.results);
          setSearchOpen(true);
        })
        .catch(() => {
          setResults([]);
        });
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  const handleMarkRead = async (id: number) => {
    await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  };

  const handleMarkAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'POST' });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const displayName = user?.name ?? 'Aditya';

  return (
    <div ref={containerRef} className="flex items-center gap-3 w-full">
      {/* Search Box */}
      <div className="relative flex-1">
        <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            if (!val.trim()) {
              setResults([]);
              setSearchOpen(false);
            }
          }}
          onFocus={() => query.trim() && setSearchOpen(true)}
          placeholder="Search accounts, risks..."
          aria-label="Search accounts, risks, modules"
          className="w-full cs-input rounded-[12px] pl-10 pr-3.5 py-2 text-sm placeholder:text-[var(--text-secondary)] transition-colors"
        />

        {searchOpen && query.trim() && (
          <div className="absolute left-0 right-0 top-full mt-2 cs-card-surface rounded-2xl shadow-xl z-40 overflow-hidden">
            {results.length === 0 ? (
              <div className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                No matches found for &ldquo;{query}&rdquo;.
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)] max-h-64 overflow-y-auto">
                {results.map((r, idx) => (
                  <li key={`${r.title}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setQuery('');
                        navigate(r.route);
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-[var(--bg-secondary)] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[var(--text-primary)]">{r.title}</p>
                        <p className="text-[11px] text-[var(--text-secondary)]">{r.subtitle}</p>
                      </div>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
                        {r.type}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Notification Bell + In-App Notification Centre */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            const next = !notifOpen;
            setNotifOpen(next);
            setMenuOpen(false);
            if (next) void fetchNotifications();
          }}
          aria-label="Notifications"
          className="relative w-9 h-9 rounded-full hover:bg-[var(--bg-secondary)] flex items-center justify-center text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <Bell className="w-[18px] h-[18px]" strokeWidth={1.9} />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-[#EF4444] ring-2 ring-[var(--bg-surface)]" />
          )}
        </button>

        {notifOpen && (
          <div className="absolute right-0 top-full mt-2 w-96 cs-card-surface rounded-2xl shadow-xl z-40 p-3.5">
            <div className="flex items-center justify-between px-1 pb-2.5 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[var(--text-primary)]">
                  Notification Centre
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
                  {unreadCount} unread
                </span>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void handleMarkAllRead()}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark all read
                </button>
              )}
            </div>

            <div className="divide-y divide-[var(--border-subtle)] max-h-80 overflow-y-auto mt-1">
              {notifications.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)] py-6 text-center">
                  No notifications recorded.
                </p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`py-2.5 px-2 rounded-xl transition-colors ${
                      n.isRead ? 'opacity-70' : 'bg-[var(--bg-secondary)]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-secondary)] text-[var(--accent)]">
                        {CATEGORY_LABELS[n.category] ?? n.category}
                      </span>
                      <span className="text-[10px] text-[var(--text-secondary)]">
                        {formatDateTime(n.createdAt)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!n.isRead) void handleMarkRead(n.id);
                        setNotifOpen(false);
                        navigate(n.targetRoute);
                      }}
                      className="text-left w-full mt-1 cursor-pointer group"
                    >
                      <p className="text-xs font-semibold text-[var(--text-primary)] group-hover:underline">
                        {n.title}
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                        {n.message}
                      </p>
                    </button>
                    {!n.isRead && (
                      <div className="mt-1.5 flex justify-end">
                        <button
                          type="button"
                          onClick={() => void handleMarkRead(n.id)}
                          className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          Mark read
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 mt-1 border-t border-[var(--border-subtle)] flex justify-between items-center text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  navigate('/settings?tab=NOTIFICATIONS');
                }}
                className="text-[var(--accent)] font-medium hover:underline cursor-pointer"
              >
                Notification Preferences
              </button>
            </div>
          </div>
        )}
      </div>

      {/* User Avatar & Account Menu */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setMenuOpen((prev) => !prev);
            setNotifOpen(false);
          }}
          aria-label="Account menu"
          className="flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
        >
          {user?.avatarDataUrl ? (
            <img
              src={user.avatarDataUrl}
              alt={displayName}
              className="w-8 h-8 rounded-full object-cover border border-[var(--border-subtle)]"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] text-xs font-bold flex items-center justify-center">
              {displayName.charAt(0).toUpperCase()}
            </div>
          )}
          <ChevronDown className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
        </button>

        {menuOpen && (
          <div className="absolute right-0 top-full mt-2 w-60 cs-card-surface rounded-2xl shadow-xl z-40 p-3">
            <div className="pb-2.5 border-b border-[var(--border-subtle)]">
              <p className="text-xs font-bold text-[var(--text-primary)]">{displayName}</p>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">{user?.email}</p>
              <span className="inline-flex items-center gap-1 mt-1.5 text-[10px] font-medium px-2 py-0.5 rounded-full bg-[var(--bg-secondary)] text-[var(--text-primary)]">
                <Shield className="w-3 h-3 text-[var(--accent)]" />
                {user?.role ?? 'MIGRATION_ARCHITECT'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                navigate('/documentation');
              }}
              className="w-full mt-2 flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
              Documentation Centre
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                navigate('/settings');
              }}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
              Workspace Settings
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full mt-1 pt-2 border-t border-[var(--border-subtle)] flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
              Sign out of CoreShift
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

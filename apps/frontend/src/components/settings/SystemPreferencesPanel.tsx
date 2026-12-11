import { RotateCcw } from 'lucide-react';
import { usePreferences } from '../../context/PreferencesContext';
import type { UserSettings } from '../../types';

interface Props {
  savingPref: boolean;
  onChangePref: (
    patch: Partial<Omit<UserSettings, 'id' | 'userId' | 'updatedAt'>>,
    toast: string
  ) => Promise<void>;
  confirmDestructive: (
    title: string,
    description: string,
    confirmLabel: string,
    action: () => Promise<void>
  ) => void;
}

export function SystemPreferencesPanel({
  savingPref,
  onChangePref,
  confirmDestructive,
}: Props) {
  const { prefs, formatNumber, formatCurrencyPaise, formatDate } = usePreferences();

  return (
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
              void onChangePref(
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
              void onChangePref(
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
              void onChangePref(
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
              void onChangePref(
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
              void onChangePref(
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
            void onChangePref(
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
            Accounts:{' '}
            <strong className="text-[var(--text-primary)]">
              {formatNumber(900000)}
            </strong>{' '}
            &bull; Ledger:{' '}
            <strong className="text-[var(--text-primary)]">
              {formatCurrencyPaise('123456789')}
            </strong>{' '}
            &bull; Date:{' '}
            <strong className="text-[var(--text-primary)]">
              {formatDate(new Date())}
            </strong>
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            confirmDestructive(
              'Reset Operational Preferences?',
              'Restore Date Format, Number Grouping, Landing Page, Chart Range, Table Page Size, and Notifications to defaults.',
              'Reset Preferences',
              () =>
                onChangePref(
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
  );
}

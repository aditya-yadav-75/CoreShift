import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calculator,
  Clock,
  Database,
  FileText,
  GitCompare,
  Network,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ReconciliationTrendChart } from '../charts/ReconciliationTrendChart';
import {
  MigrationHealthIllustration,
  WelcomeEngineerIllustration,
} from '../components/Illustrations';
import { TopUtilityBar } from '../components/TopUtilityBar';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { apiFetch } from '../services/api';
import type { OverviewResponse } from '../types';

const ACTIVITY_ICONS: Record<string, typeof GitCompare> = {
  GitCompare,
  AlertTriangle,
  Database,
  Calculator,
  Network,
};

type ActivityTab = 'ALL' | 'RECENT' | 'CRITICAL' | 'COMPLETED';

export function OverviewPage() {
  const { user } = useAuth();
  const { prefs, formatNumber } = usePreferences();
  const navigate = useNavigate();

  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActivityTab>('ALL');
  const [waveIndex, setWaveIndex] = useState(0);
  const [period, setPeriod] = useState<'weekly' | 'monthly' | 'waves'>(
    prefs.defaultChartRange
  );
  const [chartMetric, setChartMetric] = useState<'matchRate' | 'discrepancyCount'>('matchRate');

  useEffect(() => {
    setPeriod(prefs.defaultChartRange);
  }, [prefs.defaultChartRange]);

  const displayName = user?.name ?? 'Aditya';

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    apiFetch<OverviewResponse>(`/api/dashboard/overview?period=${period}`)
      .then((res) => {
        if (mounted) {
          setData(res);
          setError(null);
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Failed to load dashboard overview.');
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [period]);

  if (loading && !data) {
    return (
      <div className="flex-1 flex items-center justify-center py-20 text-sm text-[var(--text-secondary)]">
        Loading CoreShift migration overview...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex-1 flex items-center justify-center py-20">
        <div
          className="rounded-2xl border px-6 py-4 text-sm"
          style={{
            backgroundColor: 'var(--badge-danger-bg)',
            color: 'var(--badge-danger-text)',
            borderColor: 'var(--badge-danger-border)',
          }}
        >
          {error}
        </div>
      </div>
    );
  }

  if (!data) return null;

  const currentWave = data.waves[waveIndex % data.waves.length];
  const filteredActivities =
    activeTab === 'ALL'
      ? data.activities
      : data.activities.filter((a) => a.category === activeTab);

  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - ((currentWave?.progressPercent ?? 0) / 100) * circumference;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 flex-1 items-start">
      {/* LEFT COLUMN */}
      <div className="lg:col-span-7 flex flex-col gap-5">
        {/* Welcome Banner */}
        <section className="relative cs-card rounded-[20px] px-7 py-6 flex items-center justify-between overflow-visible">
          <div className="max-w-[65%] z-10">
            <h1 className="text-[26px] sm:text-[28px] font-bold text-[var(--text-primary)] tracking-tight leading-tight">
              Hello, {displayName}!
            </h1>
            <p className="text-sm text-[var(--text-muted)] mt-1.5">
              Welcome to CoreShift. Here&rsquo;s your migration overview.
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-3.5">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full cs-card-surface text-[11px] font-medium text-[var(--text-primary)]">
                {formatNumber(data.kpis.totalUniverseAccounts)} Accounts
              </span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full cs-card-surface text-[11px] font-medium text-[var(--text-primary)]">
                {formatNumber(data.kpis.legacyKloc)} &rarr; {data.kpis.modernKloc} KLOC ({data.kpis.locReductionPercent}%)
              </span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full cs-card-surface text-[11px] font-medium text-[var(--text-primary)]">
                {data.kpis.productTypes} Products
              </span>
            </div>
          </div>

          <div className="hidden sm:block -my-6 -mr-2 shrink-0">
            <WelcomeEngineerIllustration />
          </div>
        </section>

        {/* Active Spotlight Strip + Prev/Next */}
        {currentWave && (
          <div className="flex items-center gap-3">
            <div className="flex-1 cs-card rounded-[18px] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-full cs-card-surface flex items-center justify-center shrink-0">
                  <GitCompare className="w-[18px] h-[18px] text-[var(--text-primary)]" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                    {currentWave.title}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] truncate">
                    {currentWave.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3.5 shrink-0">
                <div className="relative w-10 h-10 flex items-center justify-center">
                  <svg className="w-10 h-10 -rotate-90" viewBox="0 0 40 40">
                    <circle
                      cx="20"
                      cy="20"
                      r={radius}
                      fill="none"
                      stroke="var(--border-subtle)"
                      strokeWidth="3"
                    />
                    <circle
                      cx="20"
                      cy="20"
                      r={radius}
                      fill="none"
                      stroke="var(--text-primary)"
                      strokeWidth="3"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute text-[10px] font-bold text-[var(--text-primary)]">
                    {currentWave.progressPercent}%
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(currentWave.route)}
                  className="cs-btn-primary text-xs font-medium px-4 py-2 rounded-[10px] cursor-pointer"
                >
                  Continue
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                aria-label="Previous migration wave"
                onClick={() =>
                  setWaveIndex((prev) => (prev - 1 + data.waves.length) % data.waves.length)
                }
                className="w-9 h-9 rounded-full border border-[var(--text-primary)] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--btn-primary-bg)] hover:text-[var(--btn-primary-text)] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next migration wave"
                onClick={() => setWaveIndex((prev) => (prev + 1) % data.waves.length)}
                className="w-9 h-9 rounded-full border border-[var(--text-primary)] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--btn-primary-bg)] hover:text-[var(--btn-primary-text)] transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Migration Activities Section */}
        <section className="flex flex-col gap-3.5 mt-1">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[19px] font-bold text-[var(--text-primary)]">
                Migration Activities
              </h2>
              <button
                type="button"
                onClick={() => navigate('/documentation')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                Documentation Centre
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-5 mt-2.5">
              {(
                [
                  { id: 'ALL', label: 'All Activities' },
                  { id: 'RECENT', label: 'Recent' },
                  { id: 'CRITICAL', label: 'Critical' },
                  { id: 'COMPLETED', label: 'Completed' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`text-xs transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'font-bold text-[var(--text-primary)]'
                      : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {filteredActivities.length === 0 ? (
              <div className="cs-card rounded-2xl p-6 text-center text-xs text-[var(--text-secondary)]">
                No migration activities in this category.
              </div>
            ) : (
              filteredActivities.map((act) => {
                const Icon = ACTIVITY_ICONS[act.iconName] ?? GitCompare;
                return (
                  <div
                    key={act.id}
                    className="cs-card hover:bg-[var(--bg-card-hover)] transition-colors rounded-[16px] px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-xl cs-card-surface flex items-center justify-center shrink-0">
                        <Icon className="w-[18px] h-[18px] text-[var(--text-primary)]" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-[var(--text-primary)] truncate">
                          {act.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)] truncate">
                          {act.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="hidden sm:flex items-center gap-4 shrink-0 text-[11px] text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[var(--text-primary)]" />
                        {act.durationStr}
                      </span>
                      <span className="inline-flex items-center gap-1.5 min-w-[78px]">
                        <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
                        {act.scoreStr}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(act.targetRoute)}
                      className="cs-btn-primary text-xs font-medium px-3.5 py-2 rounded-[10px] shrink-0 cursor-pointer"
                    >
                      Inspect
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* RIGHT COLUMN */}
      <div className="lg:col-span-5 flex flex-col gap-5">
        <TopUtilityBar />

        {/* Two Compact KPI Cards */}
        <div className="grid grid-cols-2 gap-4">
          <div className="cs-card rounded-[18px] px-5 py-4 flex items-center gap-3.5">
            <span className="text-[28px] sm:text-[32px] font-extrabold text-[var(--text-primary)] tracking-tight leading-none">
              {(data.kpis.accountsReconciled / 1000).toFixed(0)}k
            </span>
            <div className="text-[11px] text-[var(--text-muted)] leading-tight">
              <p className="font-medium text-[var(--text-primary)]">Accounts</p>
              <p>Reconciled</p>
              <p className="text-[10px] text-[var(--text-secondary)] mt-0.5">
                of {formatNumber(data.kpis.totalUniverseAccounts)}
              </p>
            </div>
          </div>

          <div className="cs-card rounded-[18px] px-5 py-4 flex items-center gap-3.5">
            <span className="text-[28px] sm:text-[32px] font-extrabold text-[var(--text-primary)] tracking-tight leading-none">
              {data.kpis.activeTestRuns}
            </span>
            <div className="text-[11px] text-[var(--text-muted)] leading-tight">
              <p className="font-medium text-[var(--text-primary)]">Active</p>
              <p>Test Runs</p>
              <p className="text-[10px] text-[var(--text-secondary)] mt-0.5">
                {data.kpis.syntheticSampleCount} synthetic
              </p>
            </div>
          </div>
        </div>

        {/* Your Statistics + Reconciliation Trend */}
        <section className="flex flex-col">
          <h2 className="text-[19px] font-bold text-[var(--text-primary)]">
            Your Statistics
          </h2>
          <div className="flex items-center justify-between gap-2 mt-2.5 mb-2">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setChartMetric('matchRate')}
                className={`text-xs cursor-pointer transition-colors ${
                  chartMetric === 'matchRate'
                    ? 'font-bold text-[var(--text-primary)]'
                    : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Reconciliation Trend
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('discrepancyCount')}
                className={`text-xs cursor-pointer transition-colors ${
                  chartMetric === 'discrepancyCount'
                    ? 'font-bold text-[var(--text-primary)]'
                    : 'font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Discrepancy Stats
              </button>
            </div>

            <select
              aria-label="Statistics period"
              value={period}
              onChange={(e) => setPeriod(e.target.value as 'weekly' | 'monthly' | 'waves')}
              className="cs-input rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer"
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="waves">By Wave</option>
            </select>
          </div>

          <ReconciliationTrendChart
            data={data.reconciliationTrend}
            metricMode={chartMetric}
          />
        </section>

        {/* Bottom-Right Migration Health Card */}
        <section className="cs-card rounded-[20px] p-5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Migration Health
              </h3>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full cs-card-surface text-[var(--accent)]">
                {data.migrationHealth.status}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-1.5 leading-relaxed">
              {data.migrationHealth.summary}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-3.5">
              <button
                type="button"
                onClick={() => navigate('/architecture')}
                className="cs-btn-primary text-xs font-medium px-3.5 py-2 rounded-[10px] cursor-pointer"
              >
                View Strategy
              </button>
              <button
                type="button"
                onClick={() => navigate('/documentation')}
                className="inline-flex items-center gap-1.5 cs-btn-secondary text-xs font-medium px-3 py-2 rounded-[10px] cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                Documentation
              </button>
              <span className="text-[11px] text-[var(--text-secondary)]">
                DRE: {data.kpis.drePercent}%
              </span>
            </div>
          </div>

          <MigrationHealthIllustration />
        </section>
      </div>
    </div>
  );
}

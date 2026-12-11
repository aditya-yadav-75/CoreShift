import { AlertTriangle, Plus, X } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TopUtilityBar } from '../components/TopUtilityBar';
import { useTheme } from '../context/ThemeContext';
import { apiFetch } from '../services/api';
import type { QaDashboardData } from '../types';

export function QaPage() {
  const { resolvedTheme } = useTheme();
  const [data, setData] = useState<QaDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showDefectModal, setShowDefectModal] = useState(false);
  const [defTitle, setDefTitle] = useState('');
  const [defSeverity, setDefSeverity] = useState<'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'>('HIGH');
  const [defPhase, setDefPhase] = useState<'PRE_RELEASE' | 'POST_RELEASE'>('PRE_RELEASE');
  const [defModule, setDefModule] = useState('Parallel Run');
  const [defDesc, setDefDesc] = useState('');

  const loadQa = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<QaDashboardData>('/api/qa');
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load QA metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<QaDashboardData>('/api/qa')
      .then((res) => {
        if (!active) return;
        setData(res);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load QA metrics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleTest = async (id: number, current: string) => {
    const next = current === 'PASSED' ? 'FAILED' : 'PASSED';
    await apiFetch(`/api/qa/test-cases/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    await loadQa();
  };

  const handleDefectStatus = async (id: number, status: string) => {
    await apiFetch(`/api/qa/defects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadQa();
  };

  const handleCreateDefect = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/qa/defects', {
      method: 'POST',
      body: JSON.stringify({
        title: defTitle,
        severity: defSeverity,
        phase: defPhase,
        moduleName: defModule,
        description: defDesc,
      }),
    });
    setShowDefectModal(false);
    setDefTitle('');
    setDefDesc('');
    await loadQa();
  };

  if (loading && !data) {
    return (
      <div className="py-16 text-center text-sm text-[var(--text-secondary)]">
        Loading QA workbench...
      </div>
    );
  }
  if (!data) return null;

  const { facts, derived } = data.caseStudyMetrics;
  const barPrimary = resolvedTheme === 'dark' ? '#F4F4F5' : '#111111';
  const barAccent = resolvedTheme === 'dark' ? '#3B82F6' : '#2563EB';

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
            Module IV • Verification, Validation &amp; Defect Metrics
          </span>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
            Software Quality Assurance &amp; Testing
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Case Study benchmark metrics (310 pre-release, 48 post-release in 220 KLOC) + interactive test &amp; defect tracker.
          </p>
        </div>
        <div className="w-full lg:w-[380px]">
          <TopUtilityBar />
        </div>
      </div>

      {error && (
        <div
          className="rounded-xl border px-4 py-2 text-xs"
          style={{
            backgroundColor: 'var(--badge-danger-bg)',
            color: 'var(--badge-danger-text)',
            borderColor: 'var(--badge-danger-border)',
          }}
        >
          {error}
        </div>
      )}

      {/* Case Study Derived Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="cs-card rounded-[20px] p-5">
          <p className="text-xs text-[var(--text-secondary)]">Pre-Release Defect Density</p>
          <p className="text-3xl font-extrabold text-[var(--text-primary)] mt-1">
            {derived.preReleaseDefectDensity}{' '}
            <span className="text-xs font-medium text-[var(--text-secondary)]">defects/KLOC</span>
          </p>
          <p className="text-[11px] font-mono text-[var(--text-muted)] mt-2">
            {facts.preReleaseDefects} / {facts.modernKloc} KLOC = {derived.preReleaseDefectDensity}
          </p>
        </div>

        <div className="cs-card rounded-[20px] p-5">
          <p className="text-xs text-[var(--text-secondary)]">Post-Release Defect Density</p>
          <p className="text-3xl font-extrabold text-[var(--text-primary)] mt-1">
            {derived.postReleaseDefectDensity}{' '}
            <span className="text-xs font-medium text-[var(--text-secondary)]">defects/KLOC</span>
          </p>
          <p className="text-[11px] font-mono text-[var(--text-muted)] mt-2">
            {facts.postReleaseDefects} / {facts.modernKloc} KLOC = {derived.postReleaseDefectDensity}
          </p>
        </div>

        <div className="cs-card rounded-[20px] p-5">
          <p className="text-xs text-[var(--text-secondary)]">Defect Removal Efficiency (DRE)</p>
          <p className="text-3xl font-extrabold text-[var(--accent)] mt-1">
            {derived.defectRemovalEfficiencyPercent}%
          </p>
          <p className="text-[11px] font-mono text-[var(--text-muted)] mt-2">
            310 / (310 + 48) &times; 100 = {derived.defectRemovalEfficiencyPercent}%
          </p>
        </div>
      </div>

      {/* Banking Acceptability Verdict */}
      <div
        className="rounded-2xl border p-4 flex items-start gap-3"
        style={{
          backgroundColor: 'var(--badge-warning-bg)',
          borderColor: 'var(--badge-warning-border)',
        }}
      >
        <AlertTriangle
          className="w-5 h-5 shrink-0 mt-0.5"
          style={{ color: 'var(--badge-warning-text)' }}
        />
        <div className="text-xs">
          <p className="font-bold text-[var(--text-primary)]">
            Banking Acceptability Verdict: Conditional Gate Required
          </p>
          <p className="text-[var(--text-muted)] mt-1 leading-relaxed">
            {derived.acceptabilityRationale}
          </p>
        </div>
      </div>

      {/* Testing Coverage Chart + Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 cs-card rounded-[20px] p-5">
          <h2 className="text-sm font-bold text-[var(--text-primary)] mb-3">
            V&amp;V Coverage by Testing Level
          </h2>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.byLevel}>
                <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
                <XAxis
                  dataKey="level"
                  tick={{ fontSize: 10, fill: 'var(--chart-tick)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: 'var(--chart-tick)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '12px',
                    color: 'var(--text-primary)',
                  }}
                />
                <Bar dataKey="passed" name="Passed" fill={barPrimary} radius={[6, 6, 0, 0]} />
                <Bar dataKey="failed" name="Failed" fill={barAccent} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-3 text-center text-xs">
            {data.byTechnique.map((t) => (
              <div key={t.technique} className="cs-card-surface rounded-xl p-2">
                <p className="text-[10px] text-[var(--text-secondary)]">
                  {t.technique.replace('_', ' ')}
                </p>
                <p className="font-bold text-[var(--text-primary)]">
                  {t.passed}/{t.total} pass
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Test Cases Table */}
        <div className="lg:col-span-7 rounded-[20px] cs-card-surface overflow-hidden">
          <div className="px-5 py-3 cs-card flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Test Case Execution Matrix ({data.summary.passedTests}/{data.summary.totalTestCases} Passed)
            </h2>
            <span className="text-[11px] text-[var(--text-secondary)]">Click status to toggle</span>
          </div>
          <div className="overflow-x-auto max-h-[280px]">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">ID</th>
                  <th className="py-2.5 px-3 font-semibold">Test Case</th>
                  <th className="py-2.5 px-3 font-semibold">Level / Type</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {data.testCases.map((tc) => (
                  <tr key={tc.id} className="hover:bg-[var(--bg-secondary)]/60">
                    <td className="py-2.5 px-4 font-mono font-bold text-[var(--text-primary)]">
                      {tc.code}
                    </td>
                    <td className="py-2.5 px-3">
                      <p className="font-medium text-[var(--text-primary)]">{tc.title}</p>
                      <p className="text-[10px] text-[var(--text-secondary)]">{tc.assertionSummary}</p>
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-[var(--text-muted)]">
                      {tc.testLevel} • {tc.technique.replace('_', ' ')}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => void handleToggleTest(tc.id, tc.status)}
                        className="px-2.5 py-1 rounded-full text-[10px] font-semibold cursor-pointer"
                        style={{
                          backgroundColor:
                            tc.status === 'PASSED'
                              ? 'var(--badge-success-bg)'
                              : 'var(--badge-danger-bg)',
                          color:
                            tc.status === 'PASSED'
                              ? 'var(--badge-success-text)'
                              : 'var(--badge-danger-text)',
                        }}
                      >
                        {tc.status}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Defect Tracker */}
      <section className="rounded-[20px] cs-card-surface overflow-hidden">
        <div className="px-5 py-3.5 cs-card flex items-center justify-between">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Tracked Migration Defects ({data.defects.length})
          </h2>
          <button
            type="button"
            onClick={() => setShowDefectModal(true)}
            className="inline-flex items-center gap-1.5 cs-btn-primary text-xs font-medium px-3.5 py-1.5 rounded-xl cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Defect
          </button>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {data.defects.map((d) => (
            <div key={d.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                    {d.code}
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full cs-card text-[var(--text-primary)]">
                    {d.severity}
                  </span>
                  <span
                    className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                    style={{
                      backgroundColor: 'var(--badge-info-bg)',
                      color: 'var(--badge-info-text)',
                    }}
                  >
                    {d.phase}
                  </span>
                </div>
                <p className="text-xs font-semibold text-[var(--text-primary)] mt-1">{d.title}</p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">{d.description}</p>
              </div>
              <select
                aria-label={`Status for ${d.code}`}
                value={d.status}
                onChange={(e) => void handleDefectStatus(d.id, e.target.value)}
                className="cs-input rounded-lg px-2.5 py-1.5 text-xs font-medium shrink-0"
              >
                <option value="OPEN">OPEN</option>
                <option value="IN_REVIEW">IN_REVIEW</option>
                <option value="RESOLVED">RESOLVED</option>
                <option value="VERIFIED">VERIFIED</option>
              </select>
            </div>
          ))}
        </div>
      </section>

      {showDefectModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateDefect}
            className="cs-card-surface rounded-[24px] max-w-md w-full p-6 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
              <h3 className="text-base font-bold text-[var(--text-primary)]">Log QA Defect</h3>
              <button
                type="button"
                onClick={() => setShowDefectModal(false)}
                className="text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              required
              placeholder="Defect title"
              value={defTitle}
              onChange={(e) => setDefTitle(e.target.value)}
              className="w-full cs-input rounded-xl px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={defSeverity}
                onChange={(e) => setDefSeverity(e.target.value as typeof defSeverity)}
                className="cs-input rounded-xl px-3 py-2 text-xs"
              >
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
              <select
                value={defPhase}
                onChange={(e) => setDefPhase(e.target.value as typeof defPhase)}
                className="cs-input rounded-xl px-3 py-2 text-xs"
              >
                <option value="PRE_RELEASE">PRE_RELEASE</option>
                <option value="POST_RELEASE">POST_RELEASE</option>
              </select>
            </div>
            <input
              required
              placeholder="Module"
              value={defModule}
              onChange={(e) => setDefModule(e.target.value)}
              className="w-full cs-input rounded-xl px-3 py-2 text-xs"
            />
            <textarea
              required
              rows={3}
              placeholder="Detailed description"
              value={defDesc}
              onChange={(e) => setDefDesc(e.target.value)}
              className="w-full cs-input rounded-xl px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="w-full cs-btn-primary text-xs font-medium py-2.5 rounded-xl cursor-pointer"
            >
              Save Defect
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

import { Calculator, Info } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { TopUtilityBar } from '../components/TopUtilityBar';
import { usePreferences } from '../context/PreferencesContext';
import { apiFetch } from '../services/api';
import type { EstimationResponse } from '../types';

export function EstimationPage() {
  const { formatNumber } = usePreferences();
  const [data, setData] = useState<EstimationResponse | null>(null);
  const [customKloc, setCustomKloc] = useState('220');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEstimation = useCallback(async (klocVal?: string) => {
    setLoading(true);
    try {
      const q = klocVal ? `?customKloc=${encodeURIComponent(klocVal)}` : '';
      const res = await apiFetch<EstimationResponse>(`/api/estimation/cocomo${q}`);
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid KLOC value.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<EstimationResponse>(`/api/estimation/cocomo?customKloc=${encodeURIComponent('220')}`)
      .then((res) => {
        if (!active) return;
        setData(res);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Invalid KLOC value.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading && !data) {
    return (
      <div className="py-16 text-center text-sm text-[var(--text-secondary)]">
        Loading COCOMO calculator...
      </div>
    );
  }
  if (!data) return null;

  const activeSim = data.customSimulation ?? data.modernTarget;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
            Module V • Basic COCOMO (Semi-Detached Mode)
          </span>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
            Project Effort &amp; Staffing Estimation
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Comparing Legacy {formatNumber(1200)} KLOC vs Target {formatNumber(220)} KLOC ({data.facts.locReductionPercent}% LOC reduction).
          </p>
        </div>
        <div className="w-full lg:w-[380px]">
          <TopUtilityBar />
        </div>
      </div>

      {/* Explicit Theoretical Disclaimer */}
      <div
        className="rounded-2xl border p-4 flex items-start gap-3"
        style={{
          backgroundColor: 'var(--badge-info-bg)',
          borderColor: 'var(--badge-info-border)',
        }}
      >
        <Info className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5" />
        <p className="text-xs text-[var(--text-primary)] leading-relaxed">
          <strong>Planning Notice:</strong> {data.disclaimer}
        </p>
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

      {/* Formula + Interactive Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 cs-card rounded-[20px] p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[var(--accent)]" />
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Interactive Basic COCOMO Calculator
              </h2>
            </div>
            <div className="mt-3 cs-card-surface rounded-xl p-3 font-mono text-xs space-y-1 text-[var(--text-primary)]">
              <p>Mode: Semi-Detached (a=3.0, b=1.12, c=2.5, d=0.35)</p>
              <p>Effort = 3.0 &times; (KLOC)^1.12</p>
              <p>Duration = 2.5 &times; (Effort)^0.35</p>
              <p>Avg Staffing = Effort / Duration</p>
            </div>

            <div className="mt-4">
              <label
                htmlFor="kloc-input"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Adjust System Size (KLOC)
              </label>
              <div className="flex gap-2">
                <input
                  id="kloc-input"
                  type="number"
                  min="1"
                  max="10000"
                  step="1"
                  value={customKloc}
                  onChange={(e) => setCustomKloc(e.target.value)}
                  className="flex-1 cs-input rounded-xl px-3.5 py-2 text-sm font-semibold"
                />
                <button
                  type="button"
                  onClick={() => void fetchEstimation(customKloc)}
                  className="cs-btn-primary text-xs font-medium px-4 py-2 rounded-xl cursor-pointer"
                >
                  Recalculate
                </button>
              </div>
              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCustomKloc('220');
                    void fetchEstimation('220');
                  }}
                  className="text-[11px] px-2.5 py-1 rounded-lg cs-btn-secondary cursor-pointer"
                >
                  Preset: 220 KLOC (Target)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomKloc('1200');
                    void fetchEstimation('1200');
                  }}
                  className="text-[11px] px-2.5 py-1 rounded-lg cs-btn-secondary cursor-pointer"
                >
                  Preset: 1,200 KLOC (Legacy)
                </button>
              </div>
            </div>
          </div>

          <div className="cs-card-surface rounded-xl p-3.5 text-xs">
            <p className="font-bold text-[var(--text-primary)]">
              Intermediate Steps ({formatNumber(activeSim.kloc)} KLOC)
            </p>
            <p className="font-mono text-[var(--text-muted)] mt-1">
              ({activeSim.kloc})^1.12 = {activeSim.intermediate.klocPowerB}
            </p>
            <p className="font-mono text-[var(--text-muted)]">
              ({activeSim.effortPersonMonths})^0.35 = {activeSim.intermediate.effortPowerD}
            </p>
          </div>
        </div>

        {/* Comparison Cards */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-[20px] cs-card-surface p-5">
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full cs-card text-[var(--text-primary)]">
              Active Calculation ({formatNumber(activeSim.kloc)} KLOC)
            </span>
            <h3 className="text-lg font-bold text-[var(--text-primary)] mt-2">
              {activeSim.kloc === 220 ? 'Target Modern Core' : 'Custom KLOC Scenario'}
            </h3>
            <div className="mt-4 space-y-3">
              <div className="cs-card rounded-xl p-3">
                <p className="text-[11px] text-[var(--text-secondary)]">Effort (Person-Months)</p>
                <p className="text-2xl font-extrabold text-[var(--text-primary)]">
                  {formatNumber(activeSim.effortPersonMonths)} PM
                </p>
              </div>
              <div className="cs-card rounded-xl p-3">
                <p className="text-[11px] text-[var(--text-secondary)]">Development Duration</p>
                <p className="text-2xl font-extrabold text-[var(--text-primary)]">
                  {activeSim.developmentTimeMonths} Months
                </p>
              </div>
              <div className="cs-card rounded-xl p-3">
                <p className="text-[11px] text-[var(--text-secondary)]">Average Staffing</p>
                <p className="text-2xl font-extrabold text-[var(--accent)]">
                  {activeSim.averageStaffing} Engineers
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[20px] cs-card-surface p-5">
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full cs-card text-[var(--text-secondary)]">
              Legacy Reference ({formatNumber(1200)} KLOC)
            </span>
            <h3 className="text-lg font-bold text-[var(--text-primary)] mt-2">
              COBOL 1989–2004 Baseline
            </h3>
            <div className="mt-4 space-y-3">
              <div className="cs-card rounded-xl p-3">
                <p className="text-[11px] text-[var(--text-secondary)]">Theoretical Effort</p>
                <p className="text-2xl font-extrabold text-[var(--text-primary)]">
                  {formatNumber(data.legacyBaseline.effortPersonMonths)} PM
                </p>
              </div>
              <div className="cs-card rounded-xl p-3">
                <p className="text-[11px] text-[var(--text-secondary)]">Theoretical Duration</p>
                <p className="text-2xl font-extrabold text-[var(--text-primary)]">
                  {data.legacyBaseline.developmentTimeMonths} Months
                </p>
              </div>
              <div className="cs-card rounded-xl p-3">
                <p className="text-[11px] text-[var(--text-secondary)]">LOC Reduction Ratio</p>
                <p className="text-2xl font-extrabold text-[var(--text-primary)]">
                  {data.facts.locReductionPercent}% Smaller
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Board Explanation: LOC-Ratio Fallacy */}
      <section className="cs-card rounded-[20px] p-5">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          Executive Board Note: Why 81.67% Fewer Lines Does Not Mean ~82% Less Work
        </h2>
        <ul className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
          {data.locRatioFallacyReasons.map((reason, idx) => (
            <li
              key={idx}
              className="cs-card-surface rounded-xl p-3.5 text-xs text-[var(--text-muted)] leading-relaxed"
            >
              <strong className="text-[var(--text-primary)] mr-1.5">0{idx + 1}.</strong>
              {reason}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

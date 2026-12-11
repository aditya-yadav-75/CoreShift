import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Play,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { TopUtilityBar } from '../components/TopUtilityBar';
import { usePreferences } from '../context/PreferencesContext';
import { apiFetch, apiUrl, parseRupeesToPaiseString } from '../services/api';
import type {
  BankingProduct,
  BatchDetail,
  BatchSummary,
  ReconciliationRow,
} from '../types';

interface SingleSimulationResult {
  status: string;
  errorCategory: string;
  explanation: string;
  authorizedRuleApplied: boolean;
  legacy: {
    interestPaise: string;
    penaltyPaise: string;
    eodPaise: string;
    eodFormatted: string;
    appliedDayBasis: number;
    appliedRounding: string;
    ruleTrace: string[];
  };
  modern: {
    interestPaise: string;
    penaltyPaise: string;
    eodPaise: string;
    eodFormatted: string;
    appliedDayBasis: number;
    appliedRounding: string;
    ruleTrace: string[];
  };
  diffPaise: {
    interest: string;
    penalty: string;
    eod: string;
  };
}

export function ParallelRunPage() {
  const { prefs, formatCurrencyPaise, formatDateTime, formatNumber } = usePreferences();

  const [batches, setBatches] = useState<BatchSummary[]>([]);
  const [products, setProducts] = useState<BankingProduct[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<BatchDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [executing, setExecuting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [simulateQuirks, setSimulateQuirks] = useState(true);
  const [allowAuthorizedRounding, setAllowAuthorizedRounding] = useState(false);
  const [runProductFilter, setRunProductFilter] = useState('');

  const [filterProduct, setFilterProduct] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [page, setPage] = useState(1);
  const [inspectRow, setInspectRow] = useState<ReconciliationRow | null>(null);

  const [simPrincipalRs, setSimPrincipalRs] = useState('2934.60');
  const [simRateBps, setSimRateBps] = useState('375');
  const [simDays, setSimDays] = useState('30');
  const [simMinBalRs, setSimMinBalRs] = useState('0');
  const [simPenaltyRs, setSimPenaltyRs] = useState('0');
  const [simStatus, setSimStatus] = useState<'ACTIVE' | 'DORMANT' | 'OVERDRAWN' | 'FROZEN' | 'CLOSED'>('ACTIVE');
  const [simQuirk, setSimQuirk] = useState('NONE');
  const [simResult, setSimResult] = useState<SingleSimulationResult | null>(null);
  const [simLoading, setSimLoading] = useState(false);

  const loadBatchDetail = useCallback(async (batchId: number) => {
    const res = await apiFetch<{ batch: BatchDetail }>(
      `/api/parallel-run/batches/${batchId}`
    );
    setSelectedBatch(res.batch);
    setPage(1);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ batches: BatchSummary[] }>('/api/parallel-run/batches'),
      apiFetch<{ products: BankingProduct[] }>('/api/accounts/products'),
    ])
      .then(async ([batchRes, prodRes]) => {
        if (!active) return;
        setBatches(batchRes.batches);
        setProducts(prodRes.products);
        if (batchRes.batches[0]) {
          const detailRes = await apiFetch<{ batch: BatchDetail }>(
            `/api/parallel-run/batches/${batchRes.batches[0].id}`
          );
          if (active) {
            setSelectedBatch(detailRes.batch);
            setPage(1);
          }
        }
        if (active) setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load parallel-run data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRunComparison = async () => {
    setExecuting(true);
    setError(null);
    try {
      const res = await apiFetch<{ batch: BatchDetail }>('/api/parallel-run/execute', {
        method: 'POST',
        body: JSON.stringify({
          productCode: runProductFilter || undefined,
          simulateQuirks,
          allowAuthorizedRounding,
          batchName: simulateQuirks
            ? 'Parallel Run (With COBOL Quirks Active)'
            : 'Parallel Run (Post-Remediation Parity Check)',
        }),
      });
      setSelectedBatch(res.batch);
      setPage(1);
      const listRes = await apiFetch<{ batches: BatchSummary[] }>('/api/parallel-run/batches');
      setBatches(listRes.batches);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Parallel run failed.');
    } finally {
      setExecuting(false);
    }
  };

  const handleSingleSimulate = async () => {
    setSimLoading(true);
    setError(null);
    try {
      const principalPaise = parseRupeesToPaiseString(simPrincipalRs);
      const minBalancePaise = parseRupeesToPaiseString(simMinBalRs);
      const penaltyAmountPaise = parseRupeesToPaiseString(simPenaltyRs);

      const res = await apiFetch<{ simulation: SingleSimulationResult }>(
        '/api/parallel-run/simulate-single',
        {
          method: 'POST',
          body: JSON.stringify({
            principalPaise,
            annualRateBps: Number(simRateBps || '0'),
            accrualDays: Number(simDays || '30'),
            minBalancePaise,
            penaltyAmountPaise,
            accountStatus: simStatus,
            roundingPolicy: 'HALF_EVEN',
            hasLegacyQuirk: simQuirk !== 'NONE',
            legacyQuirkCode: simQuirk === 'NONE' ? null : simQuirk,
            simulateQuirks: true,
            allowAuthorizedRounding,
          }),
        }
      );
      setSimResult(res.simulation);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Simulation error.');
    } finally {
      setSimLoading(false);
    }
  };

  const filteredRows =
    selectedBatch?.results.filter((r) => {
      if (filterProduct !== 'ALL' && r.productCode !== filterProduct) return false;
      if (filterStatus !== 'ALL' && r.status !== filterStatus) return false;
      return true;
    }) ?? [];

  const pageSize = prefs.tableRowsPerPage;
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="flex flex-col gap-5">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
            Module II • Dual-Engine Shadow Testing
          </span>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
            Parallel-Run Testing &amp; Reconciliation
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Independent Legacy COBOL vs Modern CoreShift engines in exact integer paise. Zero unexplained variance tolerance.
          </p>
        </div>
        <div className="w-full lg:w-[380px]">
          <TopUtilityBar />
        </div>
      </div>

      {error && (
        <div
          className="rounded-xl border px-4 py-2.5 text-xs"
          style={{
            backgroundColor: 'var(--badge-danger-bg)',
            color: 'var(--badge-danger-text)',
            borderColor: 'var(--badge-danger-border)',
          }}
        >
          {error}
        </div>
      )}

      {/* Control Bar */}
      <div className="cs-card rounded-[20px] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={simulateQuirks}
              onChange={(e) => setSimulateQuirks(e.target.checked)}
              className="accent-[var(--accent)] rounded"
            />
            Simulate Undocumented COBOL Quirks
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={allowAuthorizedRounding}
              onChange={(e) => setAllowAuthorizedRounding(e.target.checked)}
              className="accent-[var(--accent)] rounded"
            />
            Apply Authorized Rule RBI-RND-01 (1p Midpoint)
          </label>

          <select
            aria-label="Scope product for run"
            value={runProductFilter}
            onChange={(e) => setRunProductFilter(e.target.value)}
            className="cs-input rounded-xl px-3 py-2 text-xs"
          >
            <option value="">All 14 Products (Stratified + P14 Census)</option>
            {products.map((p) => (
              <option key={p.code} value={p.code}>
                {p.code} — {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {selectedBatch && (
            <a
              href={apiUrl(`/api/parallel-run/batches/${selectedBatch.id}/report`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 cs-btn-secondary text-xs font-medium px-3.5 py-2.5 rounded-xl"
            >
              <Download className="w-3.5 h-3.5" />
              Export Report
            </a>
          )}

          <button
            type="button"
            disabled={executing}
            onClick={handleRunComparison}
            className="inline-flex items-center gap-1.5 cs-btn-primary disabled:opacity-60 text-xs font-medium px-4 py-2.5 rounded-xl cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            {executing ? 'Running Engines...' : 'Run Comparison'}
          </button>
        </div>
      </div>

      {/* Batch Selector & KPI Strip */}
      {selectedBatch && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div className="cs-card rounded-2xl p-4">
            <p className="text-[11px] text-[var(--text-secondary)]">Active Batch</p>
            <select
              aria-label="Select parallel run batch"
              value={selectedBatch.id}
              onChange={(e) => void loadBatchDetail(Number(e.target.value))}
              className="mt-1 w-full cs-input rounded-lg px-2 py-1 text-xs font-bold"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.batchCode} ({b.mismatchCount} err)
                </option>
              ))}
            </select>
            <p className="text-[10px] text-[var(--text-secondary)] mt-1">
              {formatNumber(selectedBatch.totalChecked)} accts &bull; {formatDateTime(selectedBatch.createdAt)}
            </p>
          </div>

          <div className="cs-card rounded-2xl p-4">
            <p className="text-[11px] text-[var(--text-secondary)]">Exact 0p Matches</p>
            <p className="text-2xl font-extrabold text-[var(--text-primary)] mt-1">
              {formatNumber(selectedBatch.matchedCount)}
            </p>
            <p
              className="text-[11px] font-medium mt-0.5"
              style={{ color: 'var(--badge-success-text)' }}
            >
              {selectedBatch.matchRatePercent}% parity
            </p>
          </div>

          <div className="cs-card rounded-2xl p-4">
            <p className="text-[11px] text-[var(--text-secondary)]">Authorized Rounding</p>
            <p className="text-2xl font-extrabold text-[var(--accent)] mt-1">
              {formatNumber(selectedBatch.authorizedVarianceCount)}
            </p>
            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              Rule RBI-RND-01
            </p>
          </div>

          <div className="cs-card rounded-2xl p-4">
            <p className="text-[11px] text-[var(--text-secondary)]">Flagged Mismatches</p>
            <p
              className="text-2xl font-extrabold mt-1"
              style={{
                color:
                  selectedBatch.mismatchCount > 0
                    ? 'var(--badge-danger-text)'
                    : 'var(--badge-success-text)',
              }}
            >
              {formatNumber(selectedBatch.mismatchCount)}
            </p>
            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              0p unexplained rule
            </p>
          </div>

          <div className="cs-card rounded-2xl p-4 col-span-2 lg:col-span-1">
            <p className="text-[11px] text-[var(--text-secondary)]">Net Ledger Variance</p>
            <p className="text-lg font-extrabold text-[var(--text-primary)] mt-1 truncate">
              {formatCurrencyPaise(selectedBatch.totalDiffPaise)}
            </p>
            <p className="text-[10px] text-[var(--text-secondary)] mt-0.5">
              {selectedBatch.totalDiffPaise} paise net
            </p>
          </div>
        </div>
      )}

      {/* Interactive Single-Account Simulator */}
      <section className="rounded-[20px] cs-card-surface p-5">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[var(--accent)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Interactive Single-Account What-If Simulator (Live Dual Engines)
            </h2>
          </div>
          <span className="text-[11px] text-[var(--text-secondary)]">
            Test 1-paisa rounding midpoints &amp; legacy quirks
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <div>
            <label className="block text-[10px] font-medium text-[var(--text-secondary)] mb-1">
              Principal (INR ₹)
            </label>
            <input
              type="number"
              step="0.01"
              value={simPrincipalRs}
              onChange={(e) => setSimPrincipalRs(e.target.value)}
              className="w-full cs-input rounded-lg px-2.5 py-1.5 text-xs font-medium"
            />
          </div>
          <div>
            <label className="block text-[10px] font-medium text-[var(--text-secondary)] mb-1">
              Rate (bps, 400=4%)
            </label>
            <input
              type="number"
              value={simRateBps}
              onChange={(e) => setSimRateBps(e.target.value)}
              className="w-full cs-input rounded-lg px-2.5 py-1.5 text-xs font-medium"
            />
          </div>
          <div>
            <label className="block text-[10px] font-medium text-[var(--text-secondary)] mb-1">
              Days
            </label>
            <input
              type="number"
              value={simDays}
              onChange={(e) => setSimDays(e.target.value)}
              className="w-full cs-input rounded-lg px-2.5 py-1.5 text-xs font-medium"
            />
          </div>
          <div>
            <label className="block text-[10px] font-medium text-[var(--text-secondary)] mb-1">
              Min Bal (₹)
            </label>
            <input
              type="number"
              value={simMinBalRs}
              onChange={(e) => setSimMinBalRs(e.target.value)}
              className="w-full cs-input rounded-lg px-2.5 py-1.5 text-xs font-medium"
            />
          </div>
          <div>
            <label className="block text-[10px] font-medium text-[var(--text-secondary)] mb-1">
              Penalty (₹)
            </label>
            <input
              type="number"
              value={simPenaltyRs}
              onChange={(e) => setSimPenaltyRs(e.target.value)}
              className="w-full cs-input rounded-lg px-2.5 py-1.5 text-xs font-medium"
            />
          </div>
          <div>
            <label className="block text-[10px] font-medium text-[var(--text-secondary)] mb-1">
              Legacy Quirk
            </label>
            <select
              value={simQuirk}
              onChange={(e) => setSimQuirk(e.target.value)}
              className="w-full cs-input rounded-lg px-2 py-1.5 text-xs font-medium"
            >
              <option value="NONE">None (Rounding Check)</option>
              <option value="COBOL_DIV_TRUNCATE">1994 Truncate Patch</option>
              <option value="COBOL_360_BASIS">1996 360-Day Basis</option>
              <option value="INCLUSIVE_MIN_BAL_BUG">1998 &lt;= Min Bal Bug</option>
              <option value="DORMANT_ACCRUAL_LEAK">1999 Dormant 1d Leak</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="button"
              disabled={simLoading}
              onClick={handleSingleSimulate}
              className="w-full cs-btn-primary text-xs font-medium py-2 rounded-lg cursor-pointer"
            >
              {simLoading ? 'Computing...' : 'Simulate'}
            </button>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-3 text-[11px] text-[var(--text-secondary)]">
          <span>Status:</span>
          {(['ACTIVE', 'DORMANT', 'OVERDRAWN', 'FROZEN'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setSimStatus(st)}
              className={`px-2 py-0.5 rounded-md cursor-pointer ${
                simStatus === st ? 'cs-btn-primary' : 'cs-card text-[var(--text-secondary)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {simResult && (
          <div className="mt-4 rounded-2xl cs-card p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="cs-card-surface rounded-xl p-3">
              <p className="font-bold text-[var(--text-primary)]">Legacy COBOL Output</p>
              <p className="mt-1 text-[var(--text-muted)]">
                Interest: <strong>{simResult.legacy.interestPaise}p</strong> • Penalty:{' '}
                <strong>{simResult.legacy.penaltyPaise}p</strong>
              </p>
              <p className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">
                EOD: {formatCurrencyPaise(simResult.legacy.eodPaise)}
              </p>
              <p className="text-[10px] text-[var(--text-secondary)] mt-1">
                {simResult.legacy.ruleTrace.join(' | ')}
              </p>
            </div>

            <div className="cs-card-surface rounded-xl p-3">
              <p className="font-bold text-[var(--text-primary)]">Modern CoreShift Output</p>
              <p className="mt-1 text-[var(--text-muted)]">
                Interest: <strong>{simResult.modern.interestPaise}p</strong> • Penalty:{' '}
                <strong>{simResult.modern.penaltyPaise}p</strong>
              </p>
              <p className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">
                EOD: {formatCurrencyPaise(simResult.modern.eodPaise)}
              </p>
              <p className="text-[10px] text-[var(--text-secondary)] mt-1">
                {simResult.modern.ruleTrace.join(' | ')}
              </p>
            </div>

            <div className="cs-card-surface rounded-xl p-3">
              <p className="font-bold text-[var(--text-primary)]">
                Reconciliation:{' '}
                <span
                  style={{
                    color:
                      simResult.status === 'MATCHED'
                        ? 'var(--badge-success-text)'
                        : simResult.status === 'AUTHORIZED_ROUNDING'
                        ? 'var(--accent)'
                        : 'var(--badge-danger-text)',
                  }}
                >
                  {simResult.status}
                </span>
              </p>
              <p className="mt-1 text-[var(--text-muted)]">
                EOD Diff: <strong>{simResult.diffPaise.eod} paise</strong> ({simResult.errorCategory})
              </p>
              <p className="text-[11px] text-[var(--text-secondary)] mt-1 leading-snug">
                {simResult.explanation}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Results Table Filters & Paginated Grid */}
      <section className="rounded-[20px] cs-card-surface overflow-hidden">
        <div className="px-5 py-3.5 cs-card flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Field-by-Field Reconciliation Ledger ({formatNumber(filteredRows.length)} rows)
          </h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter results by product"
              value={filterProduct}
              onChange={(e) => {
                setFilterProduct(e.target.value);
                setPage(1);
              }}
              className="cs-input rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Products</option>
              {products.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.code}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter results by status"
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
              className="cs-input rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Statuses</option>
              <option value="MISMATCH">Mismatches Only</option>
              <option value="AUTHORIZED_ROUNDING">Authorized Rounding</option>
              <option value="MATCHED">Exact Matched</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-[var(--text-secondary)]">
            Loading ledger comparisons...
          </div>
        ) : pagedRows.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--text-secondary)]">
            No reconciliation records match the selected filters.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto max-h-[420px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-[var(--bg-surface)] sticky top-0 border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Account</th>
                    <th className="py-3 px-3 font-semibold">Product</th>
                    <th className="py-3 px-3 font-semibold">Legacy EOD</th>
                    <th className="py-3 px-3 font-semibold">Modern EOD</th>
                    <th className="py-3 px-3 font-semibold">Diff (Paise)</th>
                    <th className="py-3 px-3 font-semibold">Status</th>
                    <th className="py-3 px-3 font-semibold">Category</th>
                    <th className="py-3 px-4 font-semibold text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {pagedRows.map((row) => (
                    <tr key={row.id} className="hover:bg-[var(--bg-secondary)]/60">
                      <td className="py-2.5 px-4 font-semibold text-[var(--text-primary)]">
                        {row.accountNumber}
                        {row.isBoundaryCase && (
                          <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded cs-card text-[var(--text-secondary)]">
                            Edge
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--text-secondary)]">{row.productCode}</td>
                      <td className="py-2.5 px-3 font-mono">{formatCurrencyPaise(row.legacyEodPaise)}</td>
                      <td className="py-2.5 px-3 font-mono">{formatCurrencyPaise(row.modernEodPaise)}</td>
                      <td
                        className="py-2.5 px-3 font-mono font-bold"
                        style={{
                          color:
                            row.diffEodPaise !== '0'
                              ? 'var(--badge-danger-text)'
                              : 'var(--badge-success-text)',
                        }}
                      >
                        {BigInt(row.diffEodPaise) > 0n
                          ? `+${row.diffEodPaise}`
                          : row.diffEodPaise}
                        p
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold"
                          style={{
                            backgroundColor:
                              row.status === 'MATCHED'
                                ? 'var(--badge-success-bg)'
                                : row.status === 'AUTHORIZED_ROUNDING'
                                ? 'var(--badge-info-bg)'
                                : 'var(--badge-danger-bg)',
                            color:
                              row.status === 'MATCHED'
                                ? 'var(--badge-success-text)'
                                : row.status === 'AUTHORIZED_ROUNDING'
                                ? 'var(--badge-info-text)'
                                : 'var(--badge-danger-text)',
                          }}
                        >
                          {row.status === 'MATCHED' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <AlertCircle className="w-3 h-3" />
                          )}
                          {row.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-[var(--text-secondary)]">{row.errorCategory}</td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setInspectRow(row)}
                          className="inline-flex items-center gap-1 cs-btn-primary px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Bar (Respects Settings -> tableRowsPerPage) */}
            <div className="px-5 py-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>
                Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filteredRows.length)} of{' '}
                {formatNumber(filteredRows.length)} ({pageSize}/page)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, Math.min(p, totalPages) - 1))}
                  className="cs-btn-secondary disabled:opacity-40 px-2.5 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Prev
                </button>
                <span className="font-semibold text-[var(--text-primary)]">
                  Page {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, Math.min(p, totalPages) + 1))}
                  className="cs-btn-secondary disabled:opacity-40 px-2.5 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Account Reconciliation Detail Modal */}
      {inspectRow && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="cs-card-surface rounded-[24px] max-w-xl w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  {inspectRow.accountNumber} — {inspectRow.productName}
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  {inspectRow.holderLabel} • Status: {inspectRow.accountStatus}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectRow(null)}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-secondary)] text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="cs-card rounded-xl p-3">
                <span className="text-[var(--text-secondary)]">Opening Principal:</span>{' '}
                <strong className="text-[var(--text-primary)]">
                  {formatCurrencyPaise(inspectRow.principalPaise)}
                </strong>
                {inspectRow.boundaryNote && (
                  <p className="text-[11px] text-[var(--accent)] mt-1">{inspectRow.boundaryNote}</p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 text-center cs-card rounded-xl p-3">
                <div>
                  <p className="text-[10px] text-[var(--text-secondary)]">Field</p>
                  <p className="font-semibold mt-1">Interest</p>
                  <p className="font-semibold mt-1">Penalty</p>
                  <p className="font-semibold mt-1">EOD Balance</p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--text-secondary)]">Legacy (Paise)</p>
                  <p className="font-mono mt-1">{inspectRow.legacyInterestPaise}p</p>
                  <p className="font-mono mt-1">{inspectRow.legacyPenaltyPaise}p</p>
                  <p className="font-mono font-bold mt-1">{inspectRow.legacyEodPaise}p</p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--text-secondary)]">Modern (Paise)</p>
                  <p className="font-mono mt-1">{inspectRow.modernInterestPaise}p</p>
                  <p className="font-mono mt-1">{inspectRow.modernPenaltyPaise}p</p>
                  <p className="font-mono font-bold mt-1">{inspectRow.modernEodPaise}p</p>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] p-3">
                <p className="font-semibold text-[var(--text-primary)]">
                  Audit Diagnosis ({inspectRow.status} • {inspectRow.errorCategory})
                </p>
                <p className="text-[var(--text-secondary)] mt-1 leading-relaxed">
                  {inspectRow.explanation}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

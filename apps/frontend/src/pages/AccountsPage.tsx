import { CheckCircle2, ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { TopUtilityBar } from '../components/TopUtilityBar';
import { usePreferences } from '../context/PreferencesContext';
import { apiFetch, parseRupeesToPaiseString } from '../services/api';
import type { BankingProduct, SyntheticAccount } from '../types';

export function AccountsPage() {
  const { prefs, formatNumber, formatCurrencyPaise, formatDate } = usePreferences();

  const [products, setProducts] = useState<BankingProduct[]>([]);
  const [totalAggregate, setTotalAggregate] = useState(900000);
  const [p14Ok, setP14Ok] = useState(true);
  const [accounts, setAccounts] = useState<SyntheticAccount[]>([]);
  const [selectedProduct, setSelectedProduct] = useState('ALL');
  const [boundaryOnly, setBoundaryOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newAcctNo, setNewAcctNo] = useState('');
  const [newProductId, setNewProductId] = useState<number>(1);
  const [newHolder, setNewHolder] = useState('SYNTH-EDGE-DEMO');
  const [newPrincipalRs, setNewPrincipalRs] = useState('1000.00');
  const [newStatus, setNewStatus] = useState('ACTIVE');
  const [newNote, setNewNote] = useState('Custom viva boundary demonstration');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, acctRes] = await Promise.all([
        apiFetch<{
          totalAggregateAccounts: number;
          product14InvariantMet: boolean;
          products: BankingProduct[];
        }>('/api/accounts/products'),
        apiFetch<{ accounts: SyntheticAccount[] }>(
          `/api/accounts?${new URLSearchParams({
            ...(selectedProduct !== 'ALL' ? { productCode: selectedProduct } : {}),
            ...(boundaryOnly ? { boundaryOnly: 'true' } : {}),
          }).toString()}`
        ),
      ]);
      setProducts(prodRes.products);
      setTotalAggregate(prodRes.totalAggregateAccounts);
      setP14Ok(prodRes.product14InvariantMet);
      setAccounts(acctRes.accounts);
      if (prodRes.products[0] && newProductId === 1) {
        setNewProductId(prodRes.products[0].id);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load products and accounts.');
    } finally {
      setLoading(false);
    }
  }, [selectedProduct, boundaryOnly, newProductId]);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{
        totalAggregateAccounts: number;
        product14InvariantMet: boolean;
        products: BankingProduct[];
      }>('/api/accounts/products'),
      apiFetch<{ accounts: SyntheticAccount[] }>(
        `/api/accounts?${new URLSearchParams({
          ...(selectedProduct !== 'ALL' ? { productCode: selectedProduct } : {}),
          ...(boundaryOnly ? { boundaryOnly: 'true' } : {}),
        }).toString()}`
      ),
    ])
      .then(([prodRes, acctRes]) => {
        if (!active) return;
        setProducts(prodRes.products);
        setTotalAggregate(prodRes.totalAggregateAccounts);
        setP14Ok(prodRes.product14InvariantMet);
        setAccounts(acctRes.accounts);
        setNewProductId((prev) =>
          prev === 1 && prodRes.products[0] ? prodRes.products[0].id : prev
        );
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load products and accounts.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedProduct, boundaryOnly]);

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/accounts', {
        method: 'POST',
        body: JSON.stringify({
          productId: newProductId,
          accountNumber: newAcctNo.toUpperCase(),
          holderLabel: newHolder,
          principalPaise: parseRupeesToPaiseString(newPrincipalRs),
          accrualDays: 30,
          status: newStatus,
          isBoundaryCase: true,
          boundaryNote: newNote,
        }),
      });
      setShowAddModal(false);
      setNewAcctNo('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create synthetic account.');
    }
  };

  const pageSize = prefs.tableRowsPerPage;
  const totalPages = Math.max(1, Math.ceil(accounts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedAccounts = accounts.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
            Module III • Stratified Universe &amp; Synthetic Fixtures
          </span>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
            Accounts &amp; 14 Banking Product Types
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            All records below are <strong>synthetic educational fixtures</strong> modeling the {formatNumber(900000)}-account cooperative bank universe.
          </p>
        </div>
        <div className="w-full lg:w-[380px]">
          <TopUtilityBar />
        </div>
      </div>

      {/* Case Study Invariant Verification Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="cs-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[var(--text-secondary)]">Universe Aggregate</p>
            <p className="text-2xl font-extrabold text-[var(--text-primary)]">
              {formatNumber(totalAggregate)}
            </p>
          </div>
          <CheckCircle2 className="w-5 h-5" style={{ color: 'var(--badge-success-text)' }} />
        </div>

        <div className="cs-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[var(--text-secondary)]">Product Types Configured</p>
            <p className="text-2xl font-extrabold text-[var(--text-primary)]">{products.length}</p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full cs-card-surface text-[var(--text-primary)]">
            Stratified
          </span>
        </div>

        <div className="cs-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[var(--text-secondary)]">Product 14 Census Invariant</p>
            <p className="text-2xl font-extrabold text-[var(--text-primary)]">
              {p14Ok ? '30 / 30' : 'Check'}
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full cs-card-surface text-[var(--accent)]">
            100% Sampled
          </span>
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

      {/* 14 Product Types Table */}
      <section className="rounded-[20px] cs-card-surface overflow-hidden">
        <div className="px-5 py-3.5 cs-card flex items-center justify-between">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            14 Product Types &amp; Sampling Distribution
          </h2>
          <span className="text-[11px] text-[var(--text-secondary)]">
            Click a product code to filter synthetic fixtures below
          </span>
        </div>

        <div className="overflow-x-auto max-h-[300px]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[var(--bg-surface)] sticky top-0 border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Code</th>
                <th className="py-2.5 px-3 font-semibold">Product Name</th>
                <th className="py-2.5 px-3 font-semibold text-right">Universe Count</th>
                <th className="py-2.5 px-3 font-semibold text-right">Synthetic Fixtures</th>
                <th className="py-2.5 px-3 font-semibold text-right">Rate (p.a.)</th>
                <th className="py-2.5 px-3 font-semibold text-right">Min Bal</th>
                <th className="py-2.5 px-3 font-semibold text-right">Penalty</th>
                <th className="py-2.5 px-4 font-semibold">Policy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {products.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => setSelectedProduct(p.code)}
                  className={`cursor-pointer transition-colors ${
                    selectedProduct === p.code
                      ? 'bg-[var(--accent)]/10'
                      : 'hover:bg-[var(--bg-secondary)]/70'
                  }`}
                >
                  <td className="py-2.5 px-4 font-bold text-[var(--text-primary)]">{p.code}</td>
                  <td className="py-2.5 px-3 font-medium text-[var(--text-primary)]">
                    {p.name}
                    {p.code === 'PROD-14' && (
                      <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded cs-btn-primary">
                        100% Census
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono">
                    {formatNumber(p.aggregateAccountCount)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-[var(--accent)]">
                    {formatNumber(p.syntheticSampleCount)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono">{p.annualRatePercent}%</td>
                  <td className="py-2.5 px-3 text-right font-mono">
                    {formatCurrencyPaise(p.minBalancePaise)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono">
                    {formatCurrencyPaise(p.penaltyAmountPaise)}
                  </td>
                  <td className="py-2.5 px-4 text-[var(--text-secondary)]">{p.roundingPolicy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Representative Synthetic Accounts */}
      <section className="rounded-[20px] cs-card-surface overflow-hidden">
        <div className="px-5 py-3.5 cs-card flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Synthetic Account Fixtures ({formatNumber(accounts.length)})
            </h2>
            <select
              aria-label="Filter synthetic accounts by product"
              value={selectedProduct}
              onChange={(e) => {
                setSelectedProduct(e.target.value);
                setPage(1);
              }}
              className="cs-input rounded-lg px-2.5 py-1 text-xs"
            >
              <option value="ALL">All 14 Products</option>
              {products.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.code} ({p.syntheticSampleCount})
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={boundaryOnly}
                onChange={(e) => {
                  setBoundaryOnly(e.target.checked);
                  setPage(1);
                }}
                className="accent-[var(--accent)]"
              />
              Boundary &amp; Edge Cases Only
            </label>
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 cs-btn-primary text-xs font-medium px-3.5 py-2 rounded-xl cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Synthetic Account
          </button>
        </div>

        {loading ? (
          <div className="p-6 text-center text-xs text-[var(--text-secondary)]">
            Loading synthetic fixtures...
          </div>
        ) : pagedAccounts.length === 0 ? (
          <div className="p-6 text-center text-xs text-[var(--text-secondary)]">
            No synthetic accounts match filters.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto max-h-[340px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-[var(--bg-surface)] sticky top-0 border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Account ID</th>
                    <th className="py-2.5 px-3 font-semibold">Synthetic Label</th>
                    <th className="py-2.5 px-3 font-semibold">Product</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Principal</th>
                    <th className="py-2.5 px-3 font-semibold">Last Accrual</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                    <th className="py-2.5 px-4 font-semibold">Edge / Quirk Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {pagedAccounts.map((a) => (
                    <tr key={a.id} className="hover:bg-[var(--bg-secondary)]/60">
                      <td className="py-2.5 px-4 font-mono font-bold text-[var(--text-primary)]">
                        {a.accountNumber}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--text-secondary)]">{a.holderLabel}</td>
                      <td className="py-2.5 px-3 font-medium">{a.productCode}</td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {formatCurrencyPaise(a.principalPaise)}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--text-secondary)]">
                        {formatDate(a.lastInterestDate)}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold cs-card text-[var(--text-primary)]">
                          {a.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-[var(--text-secondary)]">
                        {a.legacyQuirkCode && (
                          <span
                            className="mr-1.5 px-1.5 py-0.5 rounded text-[10px] font-semibold"
                            style={{
                              backgroundColor: 'var(--badge-warning-bg)',
                              color: 'var(--badge-warning-text)',
                            }}
                          >
                            {a.legacyQuirkCode}
                          </span>
                        )}
                        {a.boundaryNote ?? 'Standard stratified sample'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-5 py-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>
                Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, accounts.length)} of{' '}
                {formatNumber(accounts.length)} ({pageSize}/page)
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

      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateAccount}
            className="cs-card-surface rounded-[24px] max-w-md w-full p-6 shadow-2xl space-y-3.5"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Add Synthetic Test Account
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Product</label>
              <select
                value={newProductId}
                onChange={(e) => setNewProductId(Number(e.target.value))}
                className="w-full cs-input rounded-xl px-3 py-2 text-xs"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Account Identifier</label>
              <input
                required
                placeholder="SYN-DEMO-999"
                value={newAcctNo}
                onChange={(e) => setNewAcctNo(e.target.value)}
                className="w-full cs-input rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Principal (INR ₹)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={newPrincipalRs}
                  onChange={(e) => setNewPrincipalRs(e.target.value)}
                  className="w-full cs-input rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Status</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full cs-input rounded-xl px-3 py-2 text-xs"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="DORMANT">DORMANT</option>
                  <option value="OVERDRAWN">OVERDRAWN</option>
                  <option value="FROZEN">FROZEN</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Synthetic Holder Label</label>
              <input
                required
                value={newHolder}
                onChange={(e) => setNewHolder(e.target.value)}
                className="w-full cs-input rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Boundary Note</label>
              <input
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                className="w-full cs-input rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full cs-btn-primary text-xs font-medium py-2.5 rounded-xl cursor-pointer"
            >
              Create Synthetic Fixture
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

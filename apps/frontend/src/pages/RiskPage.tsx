import { AlertTriangle, Plus, Users, X } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { TopUtilityBar } from '../components/TopUtilityBar';
import { usePreferences } from '../context/PreferencesContext';
import { apiFetch } from '../services/api';
import type { KnowledgeCaptureTask, RiskItem } from '../types';

export function RiskPage() {
  const { formatDate } = usePreferences();
  const [risks, setRisks] = useState<RiskItem[]>([]);
  const [ktTasks, setKtTasks] = useState<KnowledgeCaptureTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<RiskItem['category']>('INTEGRATION');
  const [prob, setProb] = useState(3);
  const [impact, setImpact] = useState(4);
  const [owner, setOwner] = useState('Tech Lead');
  const [mitigation, setMitigation] = useState('');
  const [monitoring, setMonitoring] = useState('');
  const [contingency, setContingency] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{
        risks: RiskItem[];
        knowledgeTasks: KnowledgeCaptureTask[];
      }>('/api/risks');
      setRisks(res.risks);
      setKtTasks(res.knowledgeTasks);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<{
      risks: RiskItem[];
      knowledgeTasks: KnowledgeCaptureTask[];
    }>('/api/risks')
      .then((res) => {
        if (!active) return;
        setRisks(res.risks);
        setKtTasks(res.knowledgeTasks);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRiskStatus = async (id: number, status: string) => {
    await apiFetch(`/api/risks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadAll();
  };

  const handleKtToggle = async (id: number, current: string) => {
    const next =
      current === 'URGENT'
        ? 'IN_PROGRESS'
        : current === 'IN_PROGRESS'
        ? 'COMPLETED'
        : 'URGENT';
    await apiFetch(`/api/risks/knowledge-capture/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    await loadAll();
  };

  const handleCreateRisk = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/risks', {
      method: 'POST',
      body: JSON.stringify({
        title,
        category,
        probability: prob,
        impact,
        owner,
        mitigationPlan: mitigation,
        monitoringMetric: monitoring,
        contingencyPlan: contingency,
      }),
    });
    setShowAdd(false);
    setTitle('');
    setMitigation('');
    setMonitoring('');
    setContingency('');
    await loadAll();
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
            Module V • RMMM &amp; Retiring SME Continuity
          </span>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
            Risk Management &amp; Knowledge Capture
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Ranked RMMM register prioritizing the retirement of 2 of 4 legacy COBOL experts, financial divergence, and 02:00 AM cutover.
          </p>
        </div>
        <div className="w-full lg:w-[380px]">
          <TopUtilityBar />
        </div>
      </div>

      {/* Special Spotlight: Retiring COBOL Experts Knowledge Capture */}
      <section
        className="rounded-[20px] border p-5"
        style={{
          backgroundColor: 'var(--badge-danger-bg)',
          borderColor: 'var(--badge-danger-border)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4" style={{ color: 'var(--badge-danger-text)' }} />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Urgent SME Knowledge-Capture Plan (4 Legacy Experts — 2 Retiring Next Year)
            </h2>
          </div>
          <span className="text-[11px] text-[var(--text-secondary)]">
            Click status badge to advance handover state
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {ktTasks.map((kt) => {
            const formattedTarget = /^\d{4}-\d{2}-\d{2}$/.test(kt.targetRetirementDate)
              ? formatDate(kt.targetRetirementDate)
              : kt.targetRetirementDate;
            return (
              <div
                key={kt.id}
                className="cs-card-surface rounded-2xl p-3.5 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--text-primary)]">
                      {kt.expertCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleKtToggle(kt.id, kt.status)}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full cursor-pointer"
                      style={{
                        backgroundColor:
                          kt.status === 'COMPLETED'
                            ? 'var(--badge-success-bg)'
                            : kt.status === 'IN_PROGRESS'
                            ? 'var(--badge-info-bg)'
                            : 'var(--badge-danger-bg)',
                        color:
                          kt.status === 'COMPLETED'
                            ? 'var(--badge-success-text)'
                            : kt.status === 'IN_PROGRESS'
                            ? 'var(--badge-info-text)'
                            : 'var(--badge-danger-text)',
                      }}
                    >
                      {kt.status}
                    </button>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">{kt.expertRole}</p>
                  <p className="text-xs font-medium text-[var(--text-primary)] mt-2">{kt.topic}</p>
                </div>
                <div className="flex items-center justify-between text-[10px] text-[var(--text-secondary)] pt-2 border-t border-[var(--border-subtle)]">
                  <span>Target: {formattedTarget}</span>
                  <span className="font-mono">{kt.artifactRef}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* RMMM Risk Register */}
      <section className="rounded-[20px] cs-card-surface overflow-hidden">
        <div className="px-5 py-3.5 cs-card flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[var(--text-primary)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              RMMM Risk Register ({risks.length} Ranked Risks)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 cs-btn-primary text-xs font-medium px-3.5 py-1.5 rounded-xl cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Risk
          </button>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-[var(--text-secondary)]">
            Loading RMMM register...
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {risks.map((r) => (
              <div key={r.id} className="p-5 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                      {r.code}
                    </span>
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor:
                          r.priority === 'CRITICAL'
                            ? 'var(--badge-danger-bg)'
                            : 'var(--badge-warning-bg)',
                        color:
                          r.priority === 'CRITICAL'
                            ? 'var(--badge-danger-text)'
                            : 'var(--badge-warning-text)',
                      }}
                    >
                      {r.priority} (Score {r.riskScore} = P{r.probability}&times;I{r.impact})
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full cs-card text-[var(--text-secondary)]">
                      {r.category}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Owner: {r.owner}
                    </span>
                    <select
                      aria-label={`Risk status for ${r.code}`}
                      value={r.status}
                      onChange={(e) => void handleRiskStatus(r.id, e.target.value)}
                      className="cs-input rounded-lg px-2.5 py-1 text-xs font-medium"
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="MITIGATING">MITIGATING</option>
                      <option value="MONITORING">MONITORING</option>
                      <option value="CONTROLLED">CONTROLLED</option>
                    </select>
                  </div>
                </div>

                <h3 className="text-sm font-bold text-[var(--text-primary)]">{r.title}</h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="cs-card rounded-xl p-3">
                    <p className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">
                      Mitigation
                    </p>
                    <p className="text-[var(--text-primary)] mt-1 leading-relaxed">
                      {r.mitigationPlan}
                    </p>
                  </div>
                  <div className="cs-card rounded-xl p-3">
                    <p className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">
                      Monitoring
                    </p>
                    <p className="text-[var(--text-primary)] mt-1 leading-relaxed">
                      {r.monitoringMetric}
                    </p>
                  </div>
                  <div className="cs-card rounded-xl p-3">
                    <p className="text-[10px] font-bold uppercase text-[var(--text-secondary)]">
                      Management / Contingency
                    </p>
                    <p className="text-[var(--text-primary)] mt-1 leading-relaxed">
                      {r.contingencyPlan}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateRisk}
            className="cs-card-surface rounded-[24px] max-w-lg w-full p-6 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Add RMMM Risk Entry
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              required
              placeholder="Risk title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full cs-input rounded-xl px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RiskItem['category'])}
                className="cs-input rounded-xl px-2.5 py-2 text-xs"
              >
                <option value="KNOWLEDGE_LOSS">KNOWLEDGE_LOSS</option>
                <option value="FINANCIAL_DIVERGENCE">FINANCIAL_DIVERGENCE</option>
                <option value="CUTOVER">CUTOVER</option>
                <option value="DATA_MIGRATION">DATA_MIGRATION</option>
                <option value="SECURITY">SECURITY</option>
                <option value="INTEGRATION">INTEGRATION</option>
              </select>
              <input
                type="number"
                min={1}
                max={5}
                value={prob}
                onChange={(e) => setProb(Number(e.target.value))}
                placeholder="Prob (1-5)"
                className="cs-input rounded-xl px-3 py-2 text-xs"
              />
              <input
                type="number"
                min={1}
                max={5}
                value={impact}
                onChange={(e) => setImpact(Number(e.target.value))}
                placeholder="Impact (1-5)"
                className="cs-input rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <input
              required
              placeholder="Risk owner"
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              className="w-full cs-input rounded-xl px-3 py-2 text-xs"
            />
            <textarea
              required
              rows={2}
              placeholder="Mitigation plan"
              value={mitigation}
              onChange={(e) => setMitigation(e.target.value)}
              className="w-full cs-input rounded-xl px-3 py-2 text-xs"
            />
            <input
              required
              placeholder="Monitoring metric"
              value={monitoring}
              onChange={(e) => setMonitoring(e.target.value)}
              className="w-full cs-input rounded-xl px-3 py-2 text-xs"
            />
            <textarea
              required
              rows={2}
              placeholder="Contingency plan"
              value={contingency}
              onChange={(e) => setContingency(e.target.value)}
              className="w-full cs-input rounded-xl px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="w-full cs-btn-primary text-xs font-medium py-2.5 rounded-xl cursor-pointer"
            >
              Add to Risk Register
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

import { Code2, GitBranch, Layers } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MermaidDiagram } from '../components/MermaidDiagram';
import { TopUtilityBar } from '../components/TopUtilityBar';
import { apiFetch } from '../services/api';
import type { DiagramItem } from '../types';

const STRANGLER_PHASES = [
  {
    step: '01',
    title: 'Reverse Engineering',
    detail: 'Parse 1,200 KLOC COBOL AST/copybooks and interview 4 SMEs (2 retiring) to recover hidden 1989–2004 rules.',
  },
  {
    step: '02',
    title: 'Strangler API Gateway',
    detail: 'Place a routing facade in front of COBOL so read/payment traffic shifts incrementally by product slice.',
  },
  {
    step: '03',
    title: 'Shadow Parallel Run',
    detail: 'Mirror live inputs to Legacy COBOL & Modern CoreShift engines; enforce 0-paisa unexplained variance.',
  },
  {
    step: '04',
    title: 'Gradual Cutover & Retirement',
    detail: 'Promote verified modules at 02:00 AM IST with instant rollback triggers; retire legacy COBOL slices safely.',
  },
];

export function ArchitecturePage() {
  const [diagrams, setDiagrams] = useState<DiagramItem[]>([]);
  const [selectedSlug, setSelectedSlug] = useState('strangler-fig');
  const [showSource, setShowSource] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ diagrams: DiagramItem[] }>('/api/architecture')
      .then((res) => {
        setDiagrams(res.diagrams);
        if (res.diagrams[0]) setSelectedSlug(res.diagrams[0].slug);
      })
      .finally(() => setLoading(false));
  }, []);

  const activeDiagram = diagrams.find((d) => d.slug === selectedSlug) ?? diagrams[0];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
            Module III • Strangler-Fig &amp; UML Specifications
          </span>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
            System Architecture &amp; UML Centre
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Incremental Strangler-Fig migration path (avoiding high-risk big-bang cutover) with 7 live UML &amp; architecture diagrams.
          </p>
        </div>
        <div className="w-full lg:w-[380px]">
          <TopUtilityBar />
        </div>
      </div>

      {/* Strangler-Fig Strategy Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {STRANGLER_PHASES.map((p) => (
          <div key={p.step} className="cs-card rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full cs-card-surface text-[var(--accent)]">
                Phase {p.step}
              </span>
              <GitBranch className="w-4 h-4 text-[var(--text-secondary)]" />
            </div>
            <h2 className="text-sm font-bold text-[var(--text-primary)] mt-2.5">{p.title}</h2>
            <p className="text-[11px] text-[var(--text-muted)] mt-1 leading-relaxed">{p.detail}</p>
          </div>
        ))}
      </div>

      {/* Diagram Picker + Renderer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 flex flex-col gap-2">
          <h2 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2 mb-1">
            <Layers className="w-4 h-4 text-[var(--accent)]" />
            UML &amp; Architecture Diagrams ({diagrams.length})
          </h2>
          {diagrams.map((d) => {
            const active = activeDiagram?.slug === d.slug;
            return (
              <button
                key={d.slug}
                type="button"
                onClick={() => setSelectedSlug(d.slug)}
                className={`text-left p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                  active
                    ? 'cs-btn-primary border-transparent'
                    : 'cs-card text-[var(--text-primary)] hover:border-[var(--border-subtle)]'
                }`}
              >
                <span
                  className={`text-[10px] font-semibold uppercase tracking-wide ${
                    active ? 'text-[var(--accent)]' : 'text-[var(--accent)]'
                  }`}
                >
                  {d.umlType}
                </span>
                <p className="text-xs font-bold mt-0.5">{d.title}</p>
                <p
                  className={`text-[11px] mt-1 leading-snug ${
                    active ? 'opacity-80' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {d.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 rounded-[20px] cs-card-surface p-5 flex flex-col">
          {loading ? (
            <div className="py-20 text-center text-xs text-[var(--text-secondary)]">
              Loading diagrams...
            </div>
          ) : activeDiagram ? (
            <>
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                <div>
                  <span className="text-[10px] font-semibold text-[var(--accent)]">
                    {activeDiagram.umlType} • docs/diagrams/{activeDiagram.filename}
                  </span>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {activeDiagram.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSource((s) => !s)}
                  className="inline-flex items-center gap-1.5 cs-btn-secondary text-xs font-medium px-3 py-1.5 rounded-xl cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  {showSource ? 'View Diagram' : 'Mermaid Source'}
                </button>
              </div>

              <div className="mt-4 flex-1 flex items-center justify-center min-h-[380px] cs-card rounded-2xl p-4">
                {showSource ? (
                  <pre className="w-full text-xs font-mono cs-card-surface p-4 rounded-xl overflow-x-auto text-[var(--text-primary)]">
                    {activeDiagram.source}
                  </pre>
                ) : (
                  <MermaidDiagram chart={activeDiagram.source} title={activeDiagram.title} />
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

import { FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function AboutCoreShiftPanel() {
  const navigate = useNavigate();

  return (
    <div className="space-y-5">
      <div className="pb-3 border-b border-[var(--border-subtle)]">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          About CoreShift
        </h2>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Academic Software Engineering &amp; Project Management Demonstration
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
        <div className="cs-card rounded-2xl p-4">
          <p className="text-[11px] text-[var(--text-secondary)]">Product &amp; Version</p>
          <p className="text-sm font-bold text-[var(--text-primary)] mt-1">
            CoreShift v1.0.0
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-1">
            Legacy Banking Migration &amp; Parallel-Run Reconciliation Workbench
          </p>
        </div>
        <div className="cs-card rounded-2xl p-4">
          <p className="text-[11px] text-[var(--text-secondary)]">Academic Context</p>
          <p className="text-sm font-bold text-[var(--text-primary)] mt-1">
            Case Study No. 13 • B.Tech CSE, Semester III
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-1">
            Subject: Software Engineering &amp; Project Management
          </p>
        </div>
        <div className="cs-card rounded-2xl p-4 sm:col-span-2">
          <p className="text-[11px] text-[var(--text-secondary)]">Technology Stack</p>
          <p className="text-xs font-semibold text-[var(--text-primary)] mt-1">
            React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Mermaid, Node.js, Express, Zod, Prisma ORM, SQLite, bcrypt, Vitest
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] p-4 cs-card text-xs text-[var(--text-secondary)] leading-relaxed">
        <strong className="text-[var(--text-primary)]">
          Academic Simulation Disclaimer:
        </strong>{' '}
        CoreShift is an educational demonstration modeling the migration of a 1,200 KLOC COBOL core (900,000 aggregate accounts across 14 product types, tested via ~96 representative synthetic fixtures including 30/30 Product 14 census) to a 220 KLOC modern stack. All accounts, balances, and calculations are synthetic and never connect to real banking systems.
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 cs-card rounded-2xl p-4">
        <div>
          <p className="text-xs font-bold text-[var(--text-primary)]">
            Project Documentation &amp; Architecture
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
            Open SRS, Reengineering Plan, Parallel-Run Strategy, COCOMO Report, Cutover Runbook &amp; Syllabus Mapping.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => navigate('/architecture')}
            className="cs-btn-secondary text-xs font-medium px-3.5 py-2.5 rounded-xl cursor-pointer"
          >
            Architecture
          </button>
          <button
            type="button"
            onClick={() => navigate('/documentation')}
            className="inline-flex items-center gap-1.5 cs-btn-primary text-xs font-medium px-4 py-2.5 rounded-xl cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            Open Docs
          </button>
        </div>
      </div>
    </div>
  );
}

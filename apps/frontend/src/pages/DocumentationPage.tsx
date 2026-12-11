import { Download, FileText, Printer } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { TopUtilityBar } from '../components/TopUtilityBar';
import { apiFetch } from '../services/api';
import type { DocItem } from '../types';

function MarkdownRenderer({ markdown }: { markdown: string }) {
  const lines = markdown.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? '';

    if (line.trim().startsWith('|') && i + 1 < lines.length && lines[i + 1]?.includes('---')) {
      const headers = line
        .split('|')
        .map((c) => c.trim())
        .filter(Boolean);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('|')) {
        const cols = (lines[i] ?? '')
          .split('|')
          .map((c) => c.trim())
          .filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
        rows.push(cols);
        i += 1;
      }
      elements.push(
        <div
          key={`tbl-${i}`}
          className="my-4 overflow-x-auto rounded-xl border border-[var(--border-subtle)]"
        >
          <table className="w-full text-left border-collapse text-xs">
            <thead className="cs-card text-[var(--text-primary)]">
              <tr>
                {headers.map((h, idx) => (
                  <th
                    key={idx}
                    className="py-2.5 px-3 font-bold border-b border-[var(--border-subtle)]"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {rows.map((r, rIdx) => (
                <tr key={rIdx} className="hover:bg-[var(--bg-secondary)]/50">
                  {r.map((cell, cIdx) => (
                    <td key={cIdx} className="py-2 px-3 text-[var(--text-muted)]">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    if (line.trim().startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !(lines[i] ?? '').trim().startsWith('```')) {
        codeLines.push(lines[i] ?? '');
        i += 1;
      }
      i += 1;
      elements.push(
        <pre
          key={`pre-${i}`}
          className="my-3 rounded-xl cs-card border border-[var(--border-subtle)] p-3.5 text-[11px] font-mono overflow-x-auto text-[var(--text-primary)]"
        >
          {codeLines.join('\n')}
        </pre>
      );
      continue;
    }

    if (line.startsWith('# ')) {
      elements.push(
        <h1 key={`h1-${i}`} className="text-xl font-bold text-[var(--text-primary)] mt-4 mb-2">
          {line.slice(2)}
        </h1>
      );
    } else if (line.startsWith('## ')) {
      elements.push(
        <h2
          key={`h2-${i}`}
          className="text-base font-bold text-[var(--text-primary)] mt-5 mb-2 pb-1 border-b border-[var(--border-subtle)]"
        >
          {line.slice(3)}
        </h2>
      );
    } else if (line.startsWith('### ')) {
      elements.push(
        <h3 key={`h3-${i}`} className="text-sm font-bold text-[var(--text-primary)] mt-3.5 mb-1">
          {line.slice(4)}
        </h3>
      );
    } else if (line.startsWith('> ')) {
      elements.push(
        <blockquote
          key={`bq-${i}`}
          className="my-2.5 border-l-2 border-[var(--accent)] cs-card px-3.5 py-2 text-xs text-[var(--text-muted)] rounded-r-xl"
        >
          {line.slice(2)}
        </blockquote>
      );
    } else if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
      elements.push(
        <li
          key={`li-${i}`}
          className="ml-5 list-disc text-xs text-[var(--text-muted)] my-1 leading-relaxed"
        >
          {line.trim().slice(2)}
        </li>
      );
    } else if (/^\d+\.\s/.test(line.trim())) {
      elements.push(
        <li
          key={`oli-${i}`}
          className="ml-5 list-decimal text-xs text-[var(--text-muted)] my-1 leading-relaxed"
        >
          {line.trim().replace(/^\d+\.\s/, '')}
        </li>
      );
    } else if (line.trim() !== '') {
      elements.push(
        <p key={`p-${i}`} className="text-xs text-[var(--text-muted)] my-1.5 leading-relaxed">
          {line}
        </p>
      );
    }

    i += 1;
  }

  return <div>{elements}</div>;
}

export function DocumentationPage() {
  const [docs, setDocs] = useState<DocItem[]>([]);
  const [selectedSlug, setSelectedSlug] = useState('srs');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ documents: DocItem[] }>('/api/docs')
      .then((res) => {
        setDocs(res.documents);
        if (res.documents[0]) setSelectedSlug(res.documents[0].slug);
      })
      .finally(() => setLoading(false));
  }, []);

  const activeDoc = docs.find((d) => d.slug === selectedSlug) ?? docs[0];

  const handleDownload = () => {
    if (!activeDoc) return;
    const blob = new Blob([activeDoc.content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeDoc.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
            Case Study Deliverables &amp; SEPM Syllabus Mapping
          </span>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
            Documentation Centre
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Official SRS, Reengineering Plan, Parallel-Run Test Strategy, Estimation Report, Recovered Requirements, Cutover Runbook, Risk Register &amp; Syllabus Mapping.
          </p>
        </div>
        <div className="w-full lg:w-[380px]">
          <TopUtilityBar />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 flex flex-col gap-2">
          {docs.map((doc) => {
            const active = activeDoc?.slug === doc.slug;
            return (
              <button
                key={doc.slug}
                type="button"
                onClick={() => setSelectedSlug(doc.slug)}
                className={`text-left p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                  active
                    ? 'cs-btn-primary border-transparent'
                    : 'cs-card text-[var(--text-primary)] hover:border-[var(--border-subtle)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold text-[var(--accent)]">
                    {doc.category}
                  </span>
                  <FileText className="w-3.5 h-3.5 opacity-70" />
                </div>
                <p className="text-xs font-bold mt-1">{doc.title}</p>
                <p
                  className={`text-[11px] mt-1 leading-snug ${
                    active ? 'opacity-80' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {doc.summary}
                </p>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 rounded-[20px] cs-card-surface p-6 flex flex-col min-h-[540px]">
          {loading ? (
            <div className="py-20 text-center text-xs text-[var(--text-secondary)]">
              Loading documentation...
            </div>
          ) : activeDoc ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
                <div>
                  <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                    docs/{activeDoc.filename}
                  </span>
                  <h2 className="text-lg font-bold text-[var(--text-primary)]">
                    {activeDoc.title}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1.5 cs-btn-primary text-xs font-medium px-3.5 py-2 rounded-xl cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download .md
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 cs-btn-secondary text-xs font-medium px-3 py-2 rounded-xl cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print
                  </button>
                </div>
              </div>

              <div className="mt-4 overflow-y-auto max-h-[640px] pr-2">
                <MarkdownRenderer markdown={activeDoc.content} />
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

import mermaid from 'mermaid';
import { useEffect, useId, useState } from 'react';
import { useTheme } from '../context/ThemeContext';

interface MermaidDiagramProps {
  chart: string;
  title?: string;
}

export function MermaidDiagram({ chart, title }: MermaidDiagramProps) {
  const { resolvedTheme } = useTheme();
  const uid = useId().replace(/:/g, '');
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const render = async () => {
      try {
        setError(null);
        mermaid.initialize({
          startOnLoad: false,
          theme: resolvedTheme === 'dark' ? 'dark' : 'neutral',
          securityLevel: 'strict',
          fontFamily: 'Inter, sans-serif',
        });
        const { svg: rendered } = await mermaid.render(`mmd-${uid}-${Date.now()}`, chart);
        if (active) {
          setSvg(rendered);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to render Mermaid diagram.');
        }
      }
    };
    void render();
    return () => {
      active = false;
    };
  }, [chart, uid, resolvedTheme]);

  if (error) {
    return (
      <div
        className="rounded-xl border p-4 text-xs"
        style={{
          backgroundColor: 'var(--badge-danger-bg)',
          color: 'var(--badge-danger-text)',
          borderColor: 'var(--badge-danger-border)',
        }}
      >
        <p className="font-semibold">Diagram syntax notice{title ? ` (${title})` : ''}</p>
        <p className="mt-1">{error}</p>
        <pre className="mt-2 text-[11px] bg-[var(--bg-surface)] text-[var(--text-primary)] p-2 rounded border border-[var(--border-subtle)] overflow-x-auto">
          {chart}
        </pre>
      </div>
    );
  }

  return (
    <div
      className="w-full overflow-x-auto flex justify-center py-2 [&_svg]:max-w-full [&_svg]:h-auto"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

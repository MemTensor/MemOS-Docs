'use client';

import { useEffect, useId, useState } from 'react';
import { useTheme } from 'next-themes';

export function Mermaid({ chart, label }: { chart: string; label: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const { resolvedTheme } = useTheme();
  const [diagram, setDiagram] = useState('');

  useEffect(() => {
    let cancelled = false;
    import('mermaid').then(async ({ default: mermaid }) => {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: resolvedTheme === 'dark' ? 'dark' : 'neutral',
      });
      const { svg } = await mermaid.render('diagram-' + id + '-' + (resolvedTheme ?? 'initial'), chart);
      if (!cancelled) setDiagram(svg);
    }).catch(() => {
      if (!cancelled) setDiagram('');
    });
    return () => { cancelled = true; };
  }, [chart, id, resolvedTheme]);

  return (
    <figure className="mermaid-diagram" aria-label={label}>
      {diagram ? <div dangerouslySetInnerHTML={{ __html: diagram }} /> : <pre>{chart}</pre>}
    </figure>
  );
}

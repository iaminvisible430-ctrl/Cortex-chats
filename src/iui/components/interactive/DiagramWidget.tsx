import React, { useMemo } from 'react';

interface DiagramWidgetProps {
  title?: string;
  code?: string;
  language?: string;
}

function sanitizeSvgMarkup(raw: string): string {
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .trim();
}

interface ParsedFlowNode {
  id: string;
  label: string;
  shape: 'rect' | 'round' | 'diamond';
  level: number;
}

interface ParsedFlowEdge {
  from: string;
  to: string;
  label: string;
}

function parseMermaidDiagram(raw: string) {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('%%'));
  const first = (lines[0] || '').toLowerCase();

  if (first.startsWith('pie')) {
    const entries: Array<{ label: string; value: number }> = [];
    let chartTitle = '';
    for (let i = 1; i < lines.length; i++) {
      const t = lines[i].match(/^title\s+(.+)/i);
      if (t) {
        chartTitle = t[1].trim();
        continue;
      }
      const m = lines[i].match(/^"([^"]+)"\s*:\s*([0-9.]+)/);
      if (m) entries.push({ label: m[1], value: parseFloat(m[2]) || 0 });
    }
    return { kind: 'pie' as const, chartTitle, entries };
  }

  const isLR = /\b(lr|rl)\b/i.test(first);
  const nodes = new Map<string, ParsedFlowNode>();
  const edges: ParsedFlowEdge[] = [];

  const parseNodeToken = (tok: string): ParsedFlowNode => {
    const t = tok.trim();
    const m = t.match(/^([A-Za-z0-9_-]+)\s*(?:\[([^\]]+)\]|\(([^)]+)\)|\{([^}]+)\}|"([^"]+)")?$/);
    if (!m) {
      if (!nodes.has(t)) nodes.set(t, { id: t, label: t, shape: 'rect', level: 0 });
      return nodes.get(t)!;
    }
    const id = m[1];
    const label = (m[2] || m[3] || m[4] || m[5] || id).replace(/^"|"$/g, '').trim();
    const shape: ParsedFlowNode['shape'] = m[4] ? 'diamond' : m[3] ? 'round' : 'rect';
    if (!nodes.has(id)) nodes.set(id, { id, label, shape, level: 0 });
    else if (m[2] || m[3] || m[4]) nodes.get(id)!.label = label;
    return nodes.get(id)!;
  };

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (/^(subgraph|end|style|classDef|class|linkStyle)\b/i.test(line)) continue;
    const edgeMatch = line.match(/^(.+?)\s*(?:-->|---|==>|\.->|-\.->)(?:\|([^|]+)\|)?\s*(.+)$/);
    if (edgeMatch) {
      const a = parseNodeToken(edgeMatch[1]);
      const edgeLabel = edgeMatch[2] ? edgeMatch[2].trim() : '';
      const b = parseNodeToken(edgeMatch[3]);
      edges.push({ from: a.id, to: b.id, label: edgeLabel });
    }
  }

  if (nodes.size === 0) {
    return { kind: 'raw' as const, raw };
  }

  for (let pass = 0; pass < nodes.size + 2; pass++) {
    edges.forEach((e) => {
      const u = nodes.get(e.from);
      const v = nodes.get(e.to);
      if (u && v && v.level <= u.level) v.level = Math.min(nodes.size, u.level + 1);
    });
  }

  const levels: ParsedFlowNode[][] = [];
  nodes.forEach((n) => {
    if (!levels[n.level]) levels[n.level] = [];
    levels[n.level].push(n);
  });

  const nodeW = isLR ? 120 : 136;
  const nodeH = 40;
  const gapX = isLR ? 48 : 24;
  const gapY = isLR ? 20 : 42;
  const pad = 20;
  const maxCross = Math.max(1, ...levels.map((l) => l.length));
  const totalW = isLR
    ? pad * 2 + levels.length * nodeW + Math.max(0, levels.length - 1) * gapX
    : pad * 2 + maxCross * nodeW + Math.max(0, maxCross - 1) * gapX;
  const totalH = isLR
    ? pad * 2 + maxCross * nodeH + Math.max(0, maxCross - 1) * gapY
    : pad * 2 + levels.length * nodeH + Math.max(0, levels.length - 1) * gapY;

  const pos: Record<string, { x: number; y: number }> = {};
  levels.forEach((lvl, li) => {
    lvl.forEach((n, ni) => {
      if (isLR) {
        const colH = lvl.length * nodeH + (lvl.length - 1) * gapY;
        pos[n.id] = { x: pad + li * (nodeW + gapX), y: (totalH - colH) / 2 + ni * (nodeH + gapY) };
      } else {
        const rowW = lvl.length * nodeW + (lvl.length - 1) * gapX;
        pos[n.id] = { x: (totalW - rowW) / 2 + ni * (nodeW + gapX), y: pad + li * (nodeH + gapY) };
      }
    });
  });

  return {
    kind: 'flow' as const,
    isLR,
    nodes: Array.from(nodes.values()),
    edges,
    pos,
    nodeW,
    nodeH,
    totalW,
    totalH,
  };
}

export const DiagramWidget: React.FC<DiagramWidgetProps> = ({
  title,
  code = '',
  language = 'mermaid',
}) => {
  const isSvg = language.toLowerCase() === 'svg' || /^<svg[\s>]/i.test(code.trim());

  const cleanSvg = useMemo(() => (isSvg ? sanitizeSvgMarkup(code) : ''), [isSvg, code]);
  const parsed = useMemo(() => (!isSvg ? parseMermaidDiagram(code) : null), [isSvg, code]);

  if (!code.trim()) return null;

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/75 p-4 text-[var(--foreground)]">
      {title && title !== 'Diagram' && title !== 'Vector Graphic' && (
        <div className="mb-3 text-[13px] font-semibold text-[var(--foreground)]">{title}</div>
      )}

      {isSvg ? (
        <div
          className="flex items-center justify-center overflow-x-auto [&_svg]:max-w-full [&_svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: cleanSvg }}
        />
      ) : parsed?.kind === 'pie' ? (
        <div className="space-y-3">
          {parsed.chartTitle && (
            <div className="text-[13px] font-semibold">{parsed.chartTitle}</div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-6">
            <svg width="160" height="160" viewBox="0 0 160 160">
              {(() => {
                const total = parsed.entries.reduce((s, e) => s + e.value, 0) || 1;
                const colors = ['#10B981', '#38BDF8', '#F59E0B', '#FB7185', '#A78BFA', '#FB923C'];
                let angle = -Math.PI / 2;
                const cx = 80;
                const cy = 80;
                const r = 64;
                return parsed.entries.map((e, idx) => {
                  const slice = (e.value / total) * Math.PI * 2;
                  const x1 = cx + r * Math.cos(angle);
                  const y1 = cy + r * Math.sin(angle);
                  angle += slice;
                  const x2 = cx + r * Math.cos(angle);
                  const y2 = cy + r * Math.sin(angle);
                  const large = slice > Math.PI ? 1 : 0;
                  return (
                    <path
                      key={idx}
                      d={`M${cx},${cy} L${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 ${large},1 ${x2.toFixed(1)},${y2.toFixed(1)} Z`}
                      fill={colors[idx % colors.length]}
                      stroke="var(--surface)"
                      strokeWidth="2"
                    />
                  );
                });
              })()}
            </svg>
            <div className="flex flex-col gap-1.5 min-w-[140px] text-[12px]">
              {parsed.entries.map((e, idx) => {
                const total = parsed.entries.reduce((s, x) => s + x.value, 0) || 1;
                const colors = ['#10B981', '#38BDF8', '#F59E0B', '#FB7185', '#A78BFA', '#FB923C'];
                const pct = Math.round((e.value / total) * 100);
                return (
                  <div key={idx} className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: colors[idx % colors.length] }}
                    />
                    <span className="flex-1 truncate">{e.label}</span>
                    <span className="font-mono text-[var(--muted)] tabular-nums">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : parsed?.kind === 'flow' ? (
        <div className="overflow-x-auto">
          <svg
            width="100%"
            viewBox={`0 0 ${parsed.totalW} ${parsed.totalH}`}
            className="max-h-[360px]"
          >
            <defs>
              <marker
                id="iui-flow-arr"
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
              >
                <path d="M0,1 L7,4 L0,7 Z" fill="var(--accent)" />
              </marker>
            </defs>

            {parsed.edges.map((e, i) => {
              const a = parsed.pos[e.from];
              const b = parsed.pos[e.to];
              if (!a || !b) return null;
              const x1 = parsed.isLR ? a.x + parsed.nodeW : a.x + parsed.nodeW / 2;
              const y1 = parsed.isLR ? a.y + parsed.nodeH / 2 : a.y + parsed.nodeH;
              const x2 = parsed.isLR ? b.x - 2 : b.x + parsed.nodeW / 2;
              const y2 = parsed.isLR ? b.y + parsed.nodeH / 2 : b.y - 2;
              const mx = (x1 + x2) / 2;
              const my = (y1 + y2) / 2;
              return (
                <g key={`edge-${i}`}>
                  <path
                    d={`M${x1},${y1} L${x2},${y2}`}
                    stroke="var(--accent)"
                    strokeWidth="1.5"
                    fill="none"
                    markerEnd="url(#iui-flow-arr)"
                    opacity="0.85"
                  />
                  {e.label && (
                    <>
                      <rect
                        x={mx - 26}
                        y={my - 9}
                        width="52"
                        height="18"
                        rx="4"
                        fill="var(--surface)"
                        stroke="var(--border)"
                      />
                      <text
                        x={mx}
                        y={my + 3}
                        textAnchor="middle"
                        fontSize="9.5"
                        fill="var(--muted)"
                      >
                        {e.label.slice(0, 12)}
                      </text>
                    </>
                  )}
                </g>
              );
            })}

            {parsed.nodes.map((n, idx) => {
              const p = parsed.pos[n.id];
              const isStart = idx === 0;
              const rx = n.shape === 'round' ? 20 : n.shape === 'diamond' ? 10 : 8;
              const label = n.label.length > 18 ? `${n.label.slice(0, 17)}…` : n.label;
              return (
                <g key={n.id}>
                  <rect
                    x={p.x}
                    y={p.y}
                    width={parsed.nodeW}
                    height={parsed.nodeH}
                    rx={rx}
                    fill={isStart ? 'var(--accent)' : 'var(--background)'}
                    stroke={isStart ? 'var(--accent)' : 'var(--border)'}
                    strokeWidth="1.2"
                  />
                  <text
                    x={p.x + parsed.nodeW / 2}
                    y={p.y + parsed.nodeH / 2 + 4}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight="500"
                    fill={isStart ? 'var(--background)' : 'var(--foreground)'}
                  >
                    {label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      ) : (
        <pre className="m-0 whitespace-pre-wrap font-mono text-[12px] text-[var(--muted)]">
          {code}
        </pre>
      )}
    </div>
  );
};

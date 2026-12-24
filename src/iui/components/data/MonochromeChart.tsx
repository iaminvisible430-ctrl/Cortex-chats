import React, { useId, useMemo, useState } from 'react';
import { IUI_CHART_MONOCHROME_SERIES } from '../../themes/tokens';
import {
  evaluateExpression,
  interpolateTemplate,
} from '../../runtime/capabilities/expressionEngine';

export interface ChartDatum {
  label: string;
  value: number | string;
  series?: string;
}

export interface ChartSeriesFormula {
  xVar?: string;
  from?: number | string;
  to?: number | string;
  step?: number | string;
  labelFormat?: string;
  formula: string;
}

const VIBRANT_MULTI_PALETTE = [
  '#3B82F6', // Blue (English)
  '#8B5CF6', // Violet / Purple (Mandarin)
  '#F97316', // Orange (Hindi)
  '#10B981', // Emerald (Spanish)
  '#EF4444', // Red / Coral (Arabic)
  '#F59E0B', // Golden Amber (French)
  '#EC4899', // Pink (Bengali)
  '#6366F1', // Indigo / Slate Blue (Portuguese)
  '#06B6D4', // Cyan (Indonesian)
  '#A855F7', // Purple (Urdu)
  '#14B8A6', // Teal
  '#F43F5E', // Rose
];

interface MonochromeChartProps {
  type?: 'bar' | 'horizontalBar' | 'horizontal-bar' | 'ranking' | 'line' | 'area' | 'donut' | 'pie';
  orientation?: 'vertical' | 'horizontal';
  title?: string;
  subtitle?: string;
  badge?: string;
  footnote?: string;
  data?: ChartDatum[];
  series?: ChartSeriesFormula;
  state?: Record<string, any>;
  unit?: string;
  prefix?: string;
  accent?: 'mono' | 'emerald' | 'green' | 'blue' | 'amber' | 'rose' | 'multi' | 'rainbow';
  colors?: string[];
  showPeak?: boolean;
  borderless?: boolean;
  height?: number;
  legend?: string | boolean;
}

function formatCompactAxisTick(val: number): string {
  if (!Number.isFinite(val)) return '∞';
  const abs = Math.abs(val);
  if (abs === 0) return '0';
  if (abs >= 1e15) return val.toExponential(1);
  if (abs >= 1e12) return `${Number((val / 1e12).toFixed(1))}T`;
  if (abs >= 1e9) return `${Number((val / 1e9).toFixed(1))}B`;
  if (abs >= 1e6) return `${Number((val / 1e6).toFixed(1))}M`;
  if (abs >= 1e3) return `${Math.round(val / 1e3)}k`;
  return String(Math.round(val));
}

export const MonochromeChart: React.FC<MonochromeChartProps> = ({
  type = 'bar',
  orientation,
  title,
  subtitle,
  badge,
  footnote,
  data = [],
  series,
  state = {},
  unit = '',
  prefix = '',
  accent = 'mono',
  colors,
  showPeak = false,
  borderless = false,
  height = 176,
  legend,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const gradId = useId().replace(/:/g, '');

  const resolvedPrefix = prefix || (unit === '$' ? '$' : '');
  const resolvedSuffix = unit && unit !== '$' ? unit : '';

  const safeData = useMemo(() => {
    if (series && typeof series.formula === 'string' && series.formula.trim()) {
      const xVar = series.xVar || 'i';
      const fromNum = Number(
        typeof series.from === 'string'
          ? evaluateExpression(series.from, state)
          : series.from ?? 0
      );
      const toNum = Number(
        typeof series.to === 'string'
          ? evaluateExpression(series.to, state)
          : series.to ?? 10
      );
      const start = Number.isFinite(fromNum) ? fromNum : 0;
      const end = Number.isFinite(toNum) ? Math.max(start, toNum) : start + 10;
      const span = end - start;
      const rawStep = series.step
        ? Number(
            typeof series.step === 'string'
              ? evaluateExpression(series.step, state)
              : series.step
          )
        : span > 24
        ? Math.ceil(span / 24)
        : 1;
      const step = Number.isFinite(rawStep) && rawStep > 0 ? rawStep : 1;

      const generated: Array<{ label: string; value: number }> = [];
      for (let x = start; x <= end + 1e-9 && generated.length < 32; x += step) {
        const cleanX = Math.abs(x % 1) < 1e-9 ? Math.round(x) : Number(x.toFixed(2));
        const localState = { ...state, [xVar]: cleanX };
        const rawVal = evaluateExpression(series.formula, localState);
        const val = Number.isFinite(Number(rawVal)) ? Number(rawVal) : 0;
        const label = series.labelFormat
          ? interpolateTemplate(series.labelFormat, localState)
          : `${cleanX}`;
        generated.push({ label, value: val });
      }
      // Guarantee final endpoint exactness if step didn't land on `end`
      if (
        generated.length > 0 &&
        span > 0 &&
        Math.abs(Number(generated[generated.length - 1].label.replace(/[^0-9.-]/g, '')) - end) > 0.01
      ) {
        const cleanEnd = Math.abs(end % 1) < 1e-9 ? Math.round(end) : Number(end.toFixed(2));
        const localState = { ...state, [xVar]: cleanEnd };
        const rawVal = evaluateExpression(series.formula, localState);
        const val = Number.isFinite(Number(rawVal)) ? Number(rawVal) : 0;
        const label = series.labelFormat
          ? interpolateTemplate(series.labelFormat, localState)
          : `${cleanEnd}`;
        generated.push({ label, value: val });
      }
      return generated;
    }

    return Array.isArray(data)
      ? data
          .slice(0, 28)
          .map((d) => {
            const rawLabel =
              typeof d?.label === 'string' ? interpolateTemplate(d.label, state) : String(d?.label ?? '');
            const rawVal =
              typeof d?.value === 'string'
                ? evaluateExpression(
                    d.value.startsWith('{{') && d.value.endsWith('}}')
                      ? d.value.slice(2, -2)
                      : d.value,
                    state
                  )
                : d?.value;
            return {
              label: rawLabel,
              value: Number.isFinite(Number(rawVal)) ? Number(rawVal) : 0,
            };
          })
          .filter((d) => d.label)
      : [];
  }, [data, series, state]);

  if (safeData.length === 0) {
    return (
      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-[12px] text-[var(--muted)]">
        No chart data provided.
      </div>
    );
  }

  const finiteVals = safeData.map((d) => (Number.isFinite(d.value) ? Math.max(0, d.value) : 0));
  const maxVal = Math.max(...finiteVals, 1);
  const totalVal = finiteVals.reduce((sum, v) => sum + v, 0) || 1;
  const activeDatum = hoveredIdx !== null ? safeData[hoveredIdx] : null;
  const lastDatum = safeData[safeData.length - 1];

  const isEmerald = accent === 'emerald' || accent === 'green';
  const strokeColor = isEmerald
    ? '#22C55E'
    : accent === 'blue'
    ? '#38BDF8'
    : accent === 'amber'
    ? '#F59E0B'
    : accent === 'rose'
    ? '#FB7185'
    : 'var(--foreground)';

  const formatVal = (v: number) => {
    if (!Number.isFinite(v)) return `${resolvedPrefix}∞${resolvedSuffix}`;
    const abs = Math.abs(v);
    let num: string;
    if (abs >= 1e15) {
      num = v.toExponential(2);
    } else if (abs >= 1000 || resolvedPrefix === '$') {
      num = Math.round(v).toLocaleString('en-US');
    } else {
      num = String(Number(v.toFixed(2)));
    }
    return `${resolvedPrefix}${num}${resolvedSuffix}`;
  };

  const titleText = typeof title === 'string' ? interpolateTemplate(title, state) : undefined;
  const subtitleText = typeof subtitle === 'string' ? interpolateTemplate(subtitle, state) : undefined;
  const badgeText = typeof badge === 'string' ? interpolateTemplate(badge, state) : undefined;
  const footnoteText = typeof footnote === 'string' ? interpolateTemplate(footnote, state) : undefined;

  return (
    <div
      className={`min-w-0 max-w-full ${
        borderless
          ? 'py-1'
          : 'rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 sm:p-3.5'
      } text-[var(--foreground)]`}
    >
      {(titleText || subtitleText || badgeText || activeDatum) && (
        <div className="mb-2 flex items-start justify-between gap-2 min-w-0">
          <div className="min-w-0 flex-1 space-y-0.5">
            {titleText && (
              <h4 className="text-[13.5px] sm:text-[14px] font-semibold text-[var(--foreground)] truncate">
                {titleText}
              </h4>
            )}
            {subtitleText && (
              <p className="text-[11.5px] text-[var(--muted)] truncate">{subtitleText}</p>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0 max-w-[55%] overflow-x-auto">
            {activeDatum && (
              <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-mono tabular-nums whitespace-nowrap">
                <span className="text-[var(--muted)]">{activeDatum.label}: </span>
                <span className="font-semibold text-[var(--foreground)]">
                  {formatVal(activeDatum.value)}
                </span>
              </div>
            )}
            {badgeText && !activeDatum && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${
                  isEmerald
                    ? 'border border-emerald-500/25 bg-emerald-500/12 text-emerald-700 dark:text-[#4ADE80]'
                    : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]'
                }`}
              >
                {badgeText}
              </span>
            )}
          </div>
        </div>
      )}

      {type === 'donut' || type === 'pie' ? (
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-around">
          <svg
            viewBox="0 0 180 180"
            className="h-[124px] w-[124px] sm:h-[138px] sm:w-[138px] shrink-0"
            role="img"
            aria-label={titleText || 'Proportional chart'}
          >
            {(() => {
              let cumulative = 0;
              const radius = 64;
              const strokeWidth = type === 'donut' ? 24 : 64;
              const circ = 2 * Math.PI * (type === 'donut' ? radius : 32);
              return safeData.map((d, idx) => {
                const frac = Math.max(0, d.value) / totalVal;
                const dash = frac * circ;
                const offset = -cumulative * circ;
                cumulative += frac;
                const isActive = hoveredIdx === idx;
                return (
                  <circle
                    key={`${d.label}-${idx}`}
                    cx="90"
                    cy="90"
                    r={type === 'donut' ? radius : 32}
                    fill="none"
                    stroke={IUI_CHART_MONOCHROME_SERIES[idx % IUI_CHART_MONOCHROME_SERIES.length]}
                    strokeWidth={isActive ? strokeWidth + 4 : strokeWidth}
                    strokeDasharray={`${dash} ${circ}`}
                    strokeDashoffset={offset}
                    transform="rotate(-90 90 90)"
                    className="cursor-pointer transition-all duration-150"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  />
                );
              });
            })()}
            {type === 'donut' && (
              <text
                x="90"
                y="95"
                textAnchor="middle"
                fill="var(--foreground)"
                className="text-[14px] font-medium font-mono"
              >
                {activeDatum ? formatVal(activeDatum.value) : formatVal(totalVal)}
              </text>
            )}
          </svg>

          <ul className="w-full max-w-[240px] space-y-1 text-[11.5px]">
            {safeData.map((d, idx) => {
              const pct = ((Math.max(0, d.value) / totalVal) * 100).toFixed(0);
              return (
                <li
                  key={`${d.label}-${idx}`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className={`flex items-center justify-between rounded px-2 py-0.5 cursor-pointer transition-colors ${
                    hoveredIdx === idx ? 'bg-[var(--surface-secondary)]' : 'hover:bg-[var(--surface)]'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="h-2 w-2 rounded-xs shrink-0 border border-[var(--border)]"
                      style={{
                        backgroundColor:
                          IUI_CHART_MONOCHROME_SERIES[idx % IUI_CHART_MONOCHROME_SERIES.length],
                      }}
                    />
                    <span className="truncate text-[var(--foreground)]">{d.label}</span>
                  </span>
                  <span className="font-mono text-[var(--muted)] ml-2">{pct}%</span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : type === 'line' || type === 'area' ? (
        <div className="w-full max-w-full overflow-x-auto pb-1">
          <svg
            viewBox={`0 0 420 ${height}`}
            className="w-full max-w-full h-auto overflow-hidden"
            role="img"
            aria-label={titleText || 'Growth chart'}
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity={isEmerald ? 0.28 : 0.14} />
                <stop offset="100%" stopColor={strokeColor} stopOpacity={0.02} />
              </linearGradient>
            </defs>

            {(() => {
              const tickFractions = [0, 0.25, 0.5, 0.75, 1];
              const tickLabels = tickFractions.map((t) => {
                const tickVal = maxVal * t;
                return maxVal >= 1000 ? formatCompactAxisTick(tickVal) : String(Math.round(tickVal));
              });
              const maxTickChars = Math.max(...tickLabels.map((l) => l.length), 2);
              const padL = Math.max(44, Math.min(84, maxTickChars * 6 + 14));
              const padR = 14;
              const padT = showPeak || isEmerald ? 22 : 12;
              const padB = 26;
              const w = 420 - padL - padR;
              const h = height - padT - padB;
              const pts = safeData.map((d, idx) => {
                const safeV = Number.isFinite(d.value) ? Math.max(0, d.value) : maxVal;
                const x =
                  safeData.length === 1
                    ? padL + w / 2
                    : padL + (idx / (safeData.length - 1)) * w;
                const y = padT + h - (safeV / maxVal) * h;
                return { x, y, ...d, idx };
              });

              const linePath = pts
                .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
                .join(' ');
              const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + h).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + h).toFixed(1)} Z`;

              const lastPt = pts[pts.length - 1];
              const firstPt = pts[0];
              const sparseXLabels = pts.length > 6;

              return (
                <>
                  {tickFractions.map((t, idx) => {
                    const y = padT + h - t * h;
                    return (
                      <g key={t}>
                        <line
                          x1={padL}
                          x2={padL + w}
                          y1={y}
                          y2={y}
                          stroke="var(--border)"
                          strokeOpacity={t === 0 ? 0.65 : 0.75}
                          strokeWidth="1"
                          strokeDasharray={t === 0 ? undefined : '3 4'}
                        />
                        <text
                          x={padL - 8}
                          y={y + 3.5}
                          textAnchor="end"
                          fill="var(--muted)"
                          fontSize="10"
                          className="tabular-nums"
                        >
                          {tickLabels[idx]}
                        </text>
                      </g>
                    );
                  })}

                  {type === 'area' && <path d={areaPath} fill={`url(#${gradId})`} />}

                  <path
                    d={linePath}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth="2.6"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />

                  {/* Zero baseline start dot & endpoint dot */}
                  <circle
                    cx={firstPt.x}
                    cy={padT + h}
                    r={3.5}
                    fill={strokeColor}
                  />
                  <circle
                    cx={lastPt.x}
                    cy={lastPt.y}
                    r={4.5}
                    fill={strokeColor}
                  />

                  {(showPeak || isEmerald) && (
                    <text
                      x={Math.max(padL + 40, lastPt.x)}
                      y={Math.max(13, lastPt.y - 10)}
                      textAnchor="end"
                      fill={isEmerald ? '#4ADE80' : strokeColor}
                      fontSize="12"
                      fontWeight="600"
                      className="tabular-nums"
                    >
                      {formatVal(lastDatum.value)}
                    </text>
                  )}

                  {pts.map((p) => {
                    const active = hoveredIdx === p.idx;
                    const showLabel = !sparseXLabels || p.idx === 0 || p.idx === pts.length - 1;
                    return (
                      <g
                        key={`${p.label}-${p.idx}`}
                        onMouseEnter={() => setHoveredIdx(p.idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        className="cursor-pointer"
                      >
                        <rect
                          x={p.x - w / Math.max(safeData.length * 2, 2)}
                          y={padT}
                          width={w / Math.max(safeData.length, 1)}
                          height={h}
                          fill="transparent"
                        />
                        {active && (
                          <circle
                            cx={p.x}
                            cy={p.y}
                            r={4.5}
                            fill="var(--background)"
                            stroke={strokeColor}
                            strokeWidth="2"
                          />
                        )}
                        {showLabel && (
                          <text
                            x={p.x}
                            y={height - 6}
                            textAnchor={
                              p.idx === 0
                                ? 'start'
                                : p.idx === pts.length - 1
                                ? 'end'
                                : 'middle'
                            }
                            fill="var(--muted)"
                            fontSize="10.5"
                            className="tabular-nums"
                          >
                            {p.label.slice(0, 9)}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </>
              );
            })()}
          </svg>
        </div>
      ) : (() => {
        const isHorizontal =
          type === 'horizontalBar' ||
          type === 'horizontal-bar' ||
          type === 'ranking' ||
          orientation === 'horizontal' ||
          (type === 'bar' && orientation !== 'vertical' && safeData.length >= 5 && !series);

        if (isHorizontal) {
          const rowHeight = 36;
          const padT = 14;
          const padB = 34;
          const hBarH = Math.max(height, safeData.length * rowHeight + padT + padB);
          const maxLabelChars = Math.max(...safeData.map((d) => d.label.length), 4);
          const padL = Math.min(150, Math.max(90, maxLabelChars * 7.5 + 16));
          const padR = 110;
          const chartW = 600;
          const w = chartW - padL - padR;

          const tickFractions = [0, 0.25, 0.5, 0.75, 1];
          const tickLabels = tickFractions.map((t) => formatCompactAxisTick(maxVal * t));

          return (
            <div className="w-full max-w-full overflow-x-auto pb-1">
              <svg
                viewBox={`0 0 ${chartW} ${hBarH}`}
                className="w-full max-w-full h-auto overflow-hidden"
                role="img"
                aria-label={titleText || 'Horizontal ranking chart'}
              >
                {/* Vertical grid lines */}
                {tickFractions.map((t, idx) => {
                  const x = padL + t * w;
                  return (
                    <g key={t}>
                      <line
                        x1={x}
                        x2={x}
                        y1={padT - 4}
                        y2={padT + safeData.length * rowHeight}
                        stroke="var(--border)"
                        strokeWidth="1"
                        strokeDasharray={t === 0 ? undefined : '3 3'}
                        opacity={0.65}
                      />
                      <text
                        x={x}
                        y={hBarH - 12}
                        textAnchor="middle"
                        fill="var(--muted)"
                        fontSize="10"
                        className="font-mono tabular-nums"
                      >
                        {tickLabels[idx]}
                      </text>
                    </g>
                  );
                })}

                {/* Bars & labels */}
                {safeData.map((d, idx) => {
                  const barColor =
                    colors && colors[idx % colors.length]
                      ? colors[idx % colors.length]
                      : accent === 'multi' || accent === 'rainbow' || isHorizontal
                      ? VIBRANT_MULTI_PALETTE[idx % VIBRANT_MULTI_PALETTE.length]
                      : strokeColor;

                  const y = padT + idx * rowHeight;
                  const barH = 18;
                  const barW = Math.max(3, (Math.max(0, d.value) / maxVal) * w);
                  const active = hoveredIdx === idx;

                  return (
                    <g
                      key={`${d.label}-${idx}`}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className="cursor-pointer"
                    >
                      {/* Left Y-axis label */}
                      <text
                        x={padL - 10}
                        y={y + 13}
                        textAnchor="end"
                        fill="var(--foreground)"
                        fontSize="11.5"
                        fontWeight={active ? '600' : '500'}
                        className="select-none"
                      >
                        {d.label.length > 22 ? `${d.label.slice(0, 21)}…` : d.label}
                      </text>

                      {/* Subtle background track */}
                      <rect
                        x={padL}
                        y={y}
                        width={w}
                        height={barH}
                        rx={4}
                        fill="var(--surface-secondary)"
                        opacity={0.4}
                      />

                      {/* Colored bar */}
                      <rect
                        x={padL}
                        y={y}
                        width={barW}
                        height={barH}
                        rx={4}
                        fill={barColor}
                        opacity={hoveredIdx === null || active ? 1 : 0.45}
                        className="transition-all duration-200"
                      />

                      {/* Value label on the right */}
                      <text
                        x={padL + barW + 8}
                        y={y + 13}
                        fill="var(--muted)"
                        fontSize="11"
                        fontWeight="600"
                        className="font-mono tabular-nums"
                      >
                        {formatVal(d.value)}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Bottom legend footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 mt-1 border-t border-[var(--border)] text-[11px] text-[var(--muted)]">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: '#3B82F6' }} />
                  <span>{unit ? `${unit}` : 'Values'}</span>
                </div>
                <span>Highest to lowest · Total ranking</span>
              </div>
            </div>
          );
        }

        // Standard vertical bar chart
        const tickFractions = [0, 0.5, 1];
        const tickLabels = tickFractions.map((t) =>
          maxVal >= 1000 ? formatCompactAxisTick(maxVal * t) : String(Math.round(maxVal * t))
        );
        const maxTickChars = Math.max(...tickLabels.map((l) => l.length), 2);
        const padL = Math.max(40, Math.min(84, maxTickChars * 6 + 12));
        const padR = 10;
        const padT = 12;
        const padB = 26;
        const w = 420 - padL - padR;
        const h = height - padT - padB;
        const slotW = w / safeData.length;
        const barW = Math.min(40, Math.max(12, slotW * 0.6));

        return (
          <div className="w-full max-w-full overflow-x-auto pb-1">
            <svg
              viewBox={`0 0 420 ${height}`}
              className="w-full max-w-full h-auto overflow-hidden"
              role="img"
              aria-label={titleText || 'Bar chart'}
            >
              {tickFractions.map((t, idx) => {
                const y = padT + h - t * h;
                return (
                  <g key={t}>
                    <line
                      x1={padL}
                      x2={padL + w}
                      y1={y}
                      y2={y}
                      stroke="var(--border)"
                      strokeWidth="1"
                      strokeDasharray={t === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={padL - 6}
                      y={y + 3.5}
                      textAnchor="end"
                      fill="var(--muted)"
                      fontSize="9.5"
                      className="font-mono"
                    >
                      {tickLabels[idx]}
                    </text>
                  </g>
                );
              })}

              {safeData.map((d, idx) => {
                const barColor =
                  colors && colors[idx % colors.length]
                    ? colors[idx % colors.length]
                    : accent === 'multi' || accent === 'rainbow'
                    ? VIBRANT_MULTI_PALETTE[idx % VIBRANT_MULTI_PALETTE.length]
                    : strokeColor;

                const barH = (Math.max(0, d.value) / maxVal) * h;
                const x = padL + idx * slotW + (slotW - barW) / 2;
                const y = padT + h - barH;
                const active = hoveredIdx === idx;
                return (
                  <g
                    key={`${d.label}-${idx}`}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={Math.max(barH, 2)}
                      rx={3}
                      fill={barColor}
                      fillOpacity={active ? 1 : 0.78}
                      className="transition-all duration-150"
                    />
                    <text
                      x={x + barW / 2}
                      y={height - 8}
                      textAnchor="middle"
                      fill="var(--muted)"
                      fontSize="9.5"
                    >
                      {d.label.slice(0, 8)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        );
      })()}

      {footnoteText && (
        <p className="mt-1.5 text-[11px] text-[var(--muted)]">{footnoteText}</p>
      )}
    </div>
  );
};

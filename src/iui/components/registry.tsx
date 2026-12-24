import React, { useEffect, useMemo, useState } from 'react';
import katex from 'katex';
import { Check, ChevronDown, ChevronRight, Search, X } from 'lucide-react';
import { CompiledIUINode } from '../core/protocol/types';
import { IUIIcon } from '../icons/iconRegistry';
import {
  evaluateCondition,
  evaluateExpression,
  interpolateTemplate,
} from '../runtime/capabilities/expressionEngine';
import {
  IUIComponentErrorBoundary,
  useIUIRuntime,
} from '../runtime/state/runtimeContext';
import { InlineImage } from '../images/InlineImage';
import { MonochromeChart } from './data/MonochromeChart';
import {
  CalculatorWidget,
  CounterWidget,
  TimerWidget,
} from './utility/UtilityWidgets';
import {
  AccordionWidget,
  ActionBarWidget,
  FlashcardWidget,
  QuizWidget,
  StatWidget,
  StepsWidget,
} from './interactive/InteractiveWidgets';
import {
  ComparisonWidget,
  HeroWidget,
  QuoteWidget,
  TimelineWidget,
} from './interactive/EditorialWidgets';
import {
  ColorSwatchWidget,
  contrastInkForHex,
  GalleryWidget,
  KeyValueWidget,
  resolveSafeColorHex,
} from './interactive/RichMediaWidgets';
import {
  ColorEngineWidget,
  JsArtWidget,
} from './interactive/DesignArtWidgets';
import { Explorer3DWidget } from './interactive/Explorer3DWidgets';
import { OrgLogosWidget } from './interactive/OrgLogoWidget';
import {
  InteractiveTimelineWidget,
  JourneyListWidget,
  MetricBarsWidget,
  ProfileCardWidget,
  VerdictCardWidget,
  VersusCardsWidget,
} from './interactive/ComparisonEditorialWidgets';
import { RouteMapWidget } from './interactive/MapWidgets';
import {
  MediaListWidget,
  PromptBuilderWidget,
  StatGroupWidget,
} from './interactive/ItineraryPromptWidgets';
import { SplitBarWidget } from './interactive/ReactiveWidgets';
import { DiagramWidget } from './interactive/DiagramWidget';
import { useTheme } from '../../contexts/ThemeContext';
import { resolveIUIDesign } from '../design/designSystem';
import { sanitizeExternalHref, sanitizeImageUrl } from '../security/securityBoundary';
import {
  CachedImageItem,
  fetchEntityImages,
  getCachedImagesSync,
  markImageUrlFailed,
} from '../images/imageCache';

const GAP_MAP: Record<string, string> = {
  none: 'gap-0',
  xs: 'gap-1',
  sm: 'gap-2',
  md: 'gap-2.5 sm:gap-3',
  lg: 'gap-3 sm:gap-4',
};

const PAD_MAP: Record<string, string> = {
  none: 'p-0',
  xs: 'p-1.5',
  sm: 'p-2.5',
  md: 'p-3 sm:p-3.5',
  lg: 'p-3.5 sm:p-4',
};

function renderMathSafe(formula: string, displayMode: boolean): string {
  try {
    return katex.renderToString(formula, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    });
  } catch {
    return '';
  }
}

const InteractiveList: React.FC<{
  title?: string;
  items: any[];
  checkable?: boolean;
  state: Record<string, any>;
  children?: React.ReactNode;
}> = ({ title, items, checkable = false, state, children }) => {
  const [checkedMap, setCheckedMap] = useState<Record<number, boolean>>(() => {
    const init: Record<number, boolean> = {};
    items.forEach((item, idx) => {
      if (item && typeof item === 'object' && item.checked) init[idx] = true;
    });
    return init;
  });

  const isCheckable =
    checkable || items.some((it) => it && typeof it === 'object' && typeof it.checked === 'boolean');
  const doneCount = items.reduce((acc, _it, idx) => acc + (checkedMap[idx] ? 1 : 0), 0);
  const pct = items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] overflow-hidden">
      {(title || isCheckable) && (
        <div className="border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[12px]">
            <span className="font-medium text-[var(--foreground)] truncate">
              {title || 'Checklist'}
            </span>
            {isCheckable && (
              <span className="font-mono text-[11px] text-[var(--muted)] shrink-0">
                {doneCount}/{items.length}
              </span>
            )}
          </div>
          {isCheckable && (
            <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--surface-secondary)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
                style={{ width: `${pct}%` }}
              />
            </div>
          )}
        </div>
      )}

      <ul className="divide-y divide-[var(--border)]">
        {items.map((item: any, idx: number) => {
          const obj = typeof item === 'object' && item ? item : { title: String(item) };
          const done = Boolean(checkedMap[idx]);
          return (
            <li
              key={idx}
              onClick={
                isCheckable
                  ? () => setCheckedMap((prev) => ({ ...prev, [idx]: !prev[idx] }))
                  : undefined
              }
              className={`flex items-start gap-2 px-3 py-2 text-[12.5px] transition-colors ${
                isCheckable ? 'cursor-pointer hover:bg-[var(--surface)]' : ''
              }`}
            >
              {isCheckable ? (
                <span
                  role="checkbox"
                  aria-checked={done}
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                    done
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--background)]'
                      : 'border-[var(--border)] bg-[var(--background)]'
                  }`}
                >
                  {done && <Check className="h-2.5 w-2.5" strokeWidth={2.5} />}
                </span>
              ) : obj.icon ? (
                <IUIIcon name={obj.icon} size={14} className="mt-0.5 text-[var(--muted)]" />
              ) : null}

              <div className="min-w-0 flex-1">
                <div
                  className={`font-medium leading-snug ${
                    done ? 'line-through text-[var(--muted)]' : 'text-[var(--foreground)]'
                  }`}
                >
                  {interpolateTemplate(String(obj.title ?? ''), state)}
                </div>
                {obj.description && (
                  <div className="text-[11.5px] leading-snug text-[var(--muted)]">
                    {interpolateTemplate(String(obj.description), state)}
                  </div>
                )}
              </div>
              {obj.value !== undefined && (
                <span className="font-mono text-[11.5px] text-[var(--foreground)] shrink-0">
                  {interpolateTemplate(String(obj.value), state)}
                </span>
              )}
            </li>
          );
        })}
        {children}
      </ul>
    </div>
  );
};

const HEX_TOKEN_RE = /(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})\b/g;

function renderTableCell(cell: string): React.ReactNode {
  if (!cell || !cell.includes('#')) return cell;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const re = new RegExp(HEX_TOKEN_RE.source, 'g');
  while ((match = re.exec(cell)) !== null) {
    if (match.index > lastIndex) {
      parts.push(cell.slice(lastIndex, match.index));
    }
    const hex = match[1].toUpperCase();
    parts.push(
      <span
        key={`${hex}-${match.index}`}
        className="inline-flex items-center gap-1.5 rounded-md bg-[var(--surface-secondary)] px-1.5 py-0.5 font-mono text-[11.5px] font-medium text-[var(--foreground)] align-middle"
      >
        <span
          className="inline-block h-2.5 w-2.5 rounded-full border border-black/15 dark:border-white/20 shrink-0"
          style={{ backgroundColor: hex }}
          aria-hidden="true"
        />
        <span>{hex}</span>
      </span>
    );
    lastIndex = match.index + match[0].length;
  }
  if (parts.length === 0) return cell;
  if (lastIndex < cell.length) {
    parts.push(cell.slice(lastIndex));
  }
  return parts;
}

interface GenerateRowsConfig {
  rowVar?: string;
  from?: number | string;
  to?: number | string;
  step?: number | string;
  maxRows?: number;
  cells: string[];
}

const COLUMN_COLOR_CLASSES: Record<string, string> = {
  green: 'font-medium text-emerald-600 dark:text-[#4ADE80] tabular-nums',
  emerald: 'font-medium text-emerald-600 dark:text-[#4ADE80] tabular-nums',
  blue: 'font-medium text-sky-600 dark:text-[#38BDF8] tabular-nums',
  amber: 'font-medium text-amber-600 dark:text-[#FBBF24] tabular-nums',
  rose: 'font-medium text-rose-600 dark:text-[#FB7185] tabular-nums',
};

const CardHeroBanner: React.FC<{
  query?: string;
  src?: string;
  alt: string;
  caption?: string;
}> = ({ query, src, alt, caption }) => {
  const directSrc = sanitizeImageUrl(src);
  const trimmedQuery = typeof query === 'string' ? query.trim() : '';
  const [fetched, setFetched] = useState<CachedImageItem[]>(() =>
    !directSrc && trimmedQuery ? getCachedImagesSync(trimmedQuery) || [] : []
  );
  const [loading, setLoading] = useState<boolean>(
    Boolean(!directSrc && trimmedQuery && getCachedImagesSync(trimmedQuery) === null)
  );
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [directFailed, setDirectFailed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    setCandidateIdx(0);
    setDirectFailed(false);
    if (directSrc || !trimmedQuery) {
      setLoading(false);
      return;
    }
    const cached = getCachedImagesSync(trimmedQuery);
    if (cached && cached.length > 0) {
      setFetched(cached);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    fetchEntityImages(trimmedQuery, 6, controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) setFetched(list);
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [directSrc, trimmedQuery]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen]);

  const useDirect = Boolean(directSrc && !directFailed);
  const img: CachedImageItem | null = useDirect
    ? { src: directSrc!, alt, attribution: caption }
    : fetched[candidateIdx] || null;

  if (loading && !img) {
    return (
      <div className="aspect-[16/10] sm:aspect-[2/1] max-h-[260px] w-full rounded-xl bg-slate-200/75 dark:bg-white/[0.06] animate-pulse" />
    );
  }

  if (!img) return null;

  const rawPill = caption || img.attribution;
  const pillLabel = rawPill
    ? rawPill
        .replace(/\s*·\s*(flickr|openverse)/i, '')
        .replace(/^https?:\/\//i, '')
        .replace(/^www\./i, '')
        .trim()
    : '';

  return (
    <>
      <div className="group relative aspect-[16/10] sm:aspect-[2/1] max-h-[270px] w-full overflow-hidden rounded-xl bg-slate-200/60 dark:bg-white/[0.04]">
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label={`View photo of ${alt}`}
          className="block h-full w-full cursor-pointer focus:outline-none"
        >
          <img
            src={img.src}
            alt={img.alt || alt}
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => {
              if (useDirect) {
                setDirectFailed(true);
              } else {
                markImageUrlFailed(img.src);
                setCandidateIdx((i) => i + 1);
              }
            }}
            className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.025]"
          />
        </button>
        {pillLabel && (
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 max-w-[72%] truncate rounded-full bg-black/70 px-2.5 py-0.5 text-[11px] font-medium text-white/95 backdrop-blur-md">
            {pillLabel}
          </span>
        )}
      </div>

      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/92 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-w-4xl flex-col items-center gap-2.5"
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close photo"
              className="absolute -top-2 -right-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={img.src}
              alt={img.alt || alt}
              className="max-h-[80vh] w-auto max-w-full rounded-xl object-contain"
            />
            <div className="text-[12px] text-white/75 text-center">
              {alt}
              {img.attribution ? ` · ${img.attribution}` : ''}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

const InteractiveButton: React.FC<{
  labelText: React.ReactNode;
  ariaLabel?: string;
  disabled?: boolean;
  icon?: string;
  variant: string;
  isFull: boolean;
  isPill: boolean;
  isCopyAction: boolean;
  onClick: () => void;
}> = ({
  labelText,
  ariaLabel,
  disabled,
  icon,
  variant,
  isFull,
  isPill,
  isCopyAction,
  onClick,
}) => {
  const [copied, setCopied] = useState(false);

  const btnClass =
    variant === 'primary'
      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--background)] hover:opacity-90'
      : variant === 'ghost'
      ? 'border-transparent bg-transparent text-[var(--foreground)] hover:bg-[var(--surface-secondary)]'
      : variant === 'outline'
      ? 'border-[var(--border)] bg-transparent text-[var(--foreground)] hover:bg-[var(--surface-secondary)]'
      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-secondary)]';

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={() => {
        onClick();
        if (isCopyAction) {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        }
      }}
      className={`inline-flex items-center justify-center gap-2 border font-medium transition-all cursor-pointer active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/35 ${
        isFull ? 'w-full py-2.5 px-4 text-[13px]' : 'px-3 py-1.5 text-[12px]'
      } ${isPill ? 'rounded-full' : 'rounded-lg'} ${btnClass}`}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0" strokeWidth={2.2} />
      ) : icon ? (
        <IUIIcon name={icon} size={14} />
      ) : null}
      <span>{copied ? 'Copied!' : labelText}</span>
    </button>
  );
};

const InteractiveTable: React.FC<{
  title?: string;
  subtitle?: string;
  columns?: string[];
  rows?: Array<Record<string, any> | any[]>;
  generateRows?: GenerateRowsConfig;
  columnColors?: Array<string | null | undefined>;
  state?: Record<string, any>;
  searchable?: boolean;
  highlightMax?: boolean;
  hideHeader?: boolean;
  variant?: 'default' | 'clean';
  maxHeight?: number;
}> = ({
  title,
  subtitle,
  columns = [],
  rows = [],
  generateRows,
  columnColors,
  state = {},
  searchable = true,
  highlightMax = false,
  hideHeader = false,
  variant = 'default',
  maxHeight,
}) => {
  const [query, setQuery] = useState('');
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortAsc, setSortAsc] = useState(true);

  const normalizedCols = useMemo(() => {
    if (columns.length > 0) return columns.map(String);
    if (rows.length > 0 && !Array.isArray(rows[0]) && typeof rows[0] === 'object' && rows[0]) {
      return Object.keys(rows[0]);
    }
    return [];
  }, [columns, rows]);

  const normalizedRows = useMemo(() => {
    if (generateRows && Array.isArray(generateRows.cells) && generateRows.cells.length > 0) {
      const rowVar = generateRows.rowVar || 'i';
      const fromVal = Number(
        typeof generateRows.from === 'string'
          ? evaluateExpression(generateRows.from, state)
          : generateRows.from ?? 0
      );
      const toVal = Number(
        typeof generateRows.to === 'string'
          ? evaluateExpression(generateRows.to, state)
          : generateRows.to ?? 5
      );
      const stepVal = Number(
        typeof generateRows.step === 'string'
          ? evaluateExpression(generateRows.step, state)
          : generateRows.step ?? 1
      );
      const start = Number.isFinite(fromVal) ? fromVal : 0;
      const end = Number.isFinite(toVal) ? Math.max(start, toVal) : start + 5;
      const step = Number.isFinite(stepVal) && stepVal > 0 ? stepVal : 1;
      const maxRows = Math.max(1, Math.min(60, Number(generateRows.maxRows || 25)));

      const generated: string[][] = [];
      for (let idx = start; idx <= end + 1e-9 && generated.length < maxRows; idx += step) {
        const cleanIdx = Math.abs(idx % 1) < 1e-9 ? Math.round(idx) : Number(idx.toFixed(2));
        const localState = { ...state, [rowVar]: cleanIdx };
        generated.push(generateRows.cells.map((tpl) => interpolateTemplate(String(tpl), localState)));
      }
      return generated;
    }

    return rows.slice(0, 100).map((r) => {
      if (Array.isArray(r)) return r.map((v) => interpolateTemplate(String(v ?? ''), state));
      if (r && typeof r === 'object') {
        return normalizedCols.map((c) =>
          interpolateTemplate(String((r as Record<string, any>)[c] ?? ''), state)
        );
      }
      return [interpolateTemplate(String(r ?? ''), state)];
    });
  }, [rows, generateRows, state, normalizedCols]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = q
      ? normalizedRows.filter((row) => row.some((cell) => cell.toLowerCase().includes(q)))
      : normalizedRows;
    if (sortCol !== null) {
      list = [...list].sort((a, b) => {
        const av = a[sortCol] || '';
        const bv = b[sortCol] || '';
        const an = Number(av.replace(/[^0-9.-]/g, ''));
        const bn = Number(bv.replace(/[^0-9.-]/g, ''));
        const cmp =
          av !== '' && bv !== '' && Number.isFinite(an) && Number.isFinite(bn)
            ? an - bn
            : av.localeCompare(bv);
        return sortAsc ? cmp : -cmp;
      });
    }
    return list;
  }, [normalizedRows, query, sortCol, sortAsc]);

  if (normalizedCols.length === 0 && normalizedRows.length === 0) return null;
  const isCleanVariant = variant === 'clean';
  const showSearch = searchable && !isCleanVariant && !generateRows && normalizedRows.length > 5;

  const isNumericCell = (val: string) =>
    /^-?[$+]?\d[\d,]*(?:\.\d+)?%?$/.test(val.trim());

  const getRowWinnerIdx = (row: string[]): number => {
    if (!highlightMax || row.length < 3) return -1;
    const nums = row.slice(1).map((cell) =>
      isNumericCell(cell) ? Number(cell.replace(/[,%$]/g, '')) : NaN
    );
    if (nums.some((n) => !Number.isFinite(n))) return -1;
    const maxVal = Math.max(...nums);
    const winners = nums.filter((n) => n === maxVal);
    if (winners.length !== 1) return -1;
    return nums.indexOf(maxVal) + 1;
  };

  return (
    <div className="min-w-0 max-w-full space-y-2 text-[var(--foreground)]">
      {(title || subtitle || showSearch) && (
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            {title && (
              <h4 className="text-[13.5px] sm:text-[14px] font-semibold tracking-tight text-[var(--foreground)]">
                {title}
              </h4>
            )}
            {subtitle && (
              <p className="text-[12px] text-[var(--muted)]">{subtitle}</p>
            )}
          </div>
          {showSearch && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[var(--muted)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter..."
                className="w-[130px] sm:w-[155px] rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1 pl-7 pr-2 text-[11.5px] text-[var(--foreground)] outline-none focus:border-[var(--accent)]"
              />
            </div>
          )}
        </div>
      )}

      <div
        className="w-full max-w-full overflow-x-auto pb-1"
        style={maxHeight ? { maxHeight, overflowY: 'auto' } : undefined}
      >
        <table className={`w-full ${isCleanVariant ? '' : 'min-w-max'} border-collapse text-left text-[13px]`}>
          {normalizedCols.length > 0 && !hideHeader && (
            <thead>
              <tr className="border-b border-[var(--border)]">
                {normalizedCols.map((col, idx) => {
                  const isLastColored =
                    idx === normalizedCols.length - 1 &&
                    ((Array.isArray(columnColors) && Boolean(columnColors[idx])) || isCleanVariant);
                  return (
                    <th
                      key={`${col}-${idx}`}
                      onClick={() => {
                        if (sortCol === idx) setSortAsc((s) => !s);
                        else {
                          setSortCol(idx);
                          setSortAsc(true);
                        }
                      }}
                      className={`cursor-pointer select-none py-2 font-medium text-[var(--muted)] text-[11.5px] whitespace-nowrap hover:text-[var(--foreground)] transition-colors ${
                        isLastColored ? 'text-right pl-3' : 'pr-4'
                      }`}
                    >
                      {col}
                      {sortCol === idx ? (sortAsc ? ' ↑' : ' ↓') : ''}
                    </th>
                  );
                })}
              </tr>
            </thead>
          )}
          <tbody>
            {filteredRows.map((row, rIdx) => {
              const winnerIdx = getRowWinnerIdx(row);
              return (
                <tr
                  key={rIdx}
                  className="border-b border-[var(--border)]/45 last:border-b-0 transition-colors"
                >
                  {row.map((cell, cIdx) => {
                    const isWinner = cIdx === winnerIdx;
                    const isNum = cIdx > 0 && isNumericCell(cell);
                    const colColor = Array.isArray(columnColors) ? columnColors[cIdx] : undefined;
                    const colorCls = colColor ? COLUMN_COLOR_CLASSES[String(colColor).toLowerCase()] : undefined;
                    const isRightCol =
                      cIdx === row.length - 1 && (Boolean(colorCls) || (isCleanVariant && row.length === 2));
                    return (
                      <td
                        key={cIdx}
                        className={`py-2.5 align-top leading-snug ${
                          isCleanVariant && cIdx === 0 ? 'pr-3' : isRightCol ? 'text-right pl-3 whitespace-nowrap' : 'pr-4 whitespace-nowrap'
                        } ${
                          colorCls
                            ? colorCls
                            : isCleanVariant
                            ? cIdx === row.length - 1
                              ? 'font-semibold text-[var(--foreground)] tabular-nums'
                              : 'text-[var(--foreground)]/88'
                            : cIdx === 0
                            ? 'font-medium text-[var(--foreground)] tabular-nums'
                            : isWinner
                            ? 'font-semibold text-[var(--foreground)] tabular-nums'
                            : isNum
                            ? 'text-[var(--foreground)]/90 tabular-nums'
                            : 'text-[var(--foreground)]/85'
                        }`}
                      >
                        {renderTableCell(cell)}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const IUINodeRenderer: React.FC<{ node: CompiledIUINode }> = ({ node }) => {
  const { state, setValue, dispatchActions, sendPrompt } = useIUIRuntime();
  const { theme } = useTheme();
  const [localTab, setLocalTab] = useState(0);
  const [popoverOpen, setPopoverOpen] = useState(false);

  const nodeDesign = useMemo(
    () => (node.design ? resolveIUIDesign(node.design, theme === 'dark') : null),
    [node.design, theme]
  );

  if (!node.valid) {
    return (
      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11.5px] text-[var(--muted)]">
        {node.error || 'Unsupported interface element.'}
      </div>
    );
  }

  if (!evaluateCondition(node.visibleWhen, state)) {
    return null;
  }

  const p = node.props || {};
  const renderChildren = () =>
    node.children.map((child, idx) =>
      typeof child === 'string' ? (
        <React.Fragment key={idx}>{interpolateTemplate(child, state)}</React.Fragment>
      ) : (
        <IUINodeRenderer key={child.id || idx} node={child} />
      )
    );

  const label = node.accessibility?.label;
  const gapClass = GAP_MAP[String(p.gap || 'sm')] || 'gap-2';
  const explicitPadKey = typeof p.padding === 'string' ? p.padding.trim() : '';
  const padClass = explicitPadKey ? PAD_MAP[explicitPadKey] || '' : '';

  const hasNonEmptyChildren = node.children.some((child) =>
    typeof child === 'string' ? child.trim().length > 0 : Boolean(child && child.valid)
  );
  const solidFillHex = resolveSafeColorHex(p.fill ?? p.bg ?? p.background ?? p.color);
  const solidFillInk = solidFillHex ? contrastInkForHex(solidFillHex) : undefined;

  const content = (() => {
    switch (node.component) {
      case 'Box': {
        if (!hasNonEmptyChildren && !solidFillHex && !p.text && !p.content && !p.title) {
          return null;
        }
        const hasGenerousPad =
          explicitPadKey === 'md' || explicitPadKey === 'lg' || explicitPadKey === 'xl';
        const boxPadClass = solidFillHex
          ? hasGenerousPad && explicitPadKey === 'xl'
            ? 'px-6 py-5 sm:px-7 sm:py-6'
            : 'px-5 py-4 sm:px-6 sm:py-5'
          : p.bordered
          ? padClass && padClass !== 'p-0'
            ? padClass
            : 'px-4 py-3.5 sm:px-5 sm:py-4'
          : padClass;
        return (
          <div
            className={`min-w-0 w-full max-w-full box-border overflow-hidden break-words ${boxPadClass} ${
              solidFillHex
                ? 'my-2 sm:my-2.5 rounded-2xl border border-white/15 shadow-md space-y-2'
                : p.bordered
                ? 'my-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] space-y-1.5'
                : ''
            }`}
            style={{
              ...(solidFillHex ? { backgroundColor: solidFillHex, color: solidFillInk } : {}),
              ...(nodeDesign?.hasCustomFont ? { fontFamily: nodeDesign.fontFamily } : {}),
            }}
          >
            {p.eyebrow && (
              <div
                className={`text-[10.5px] font-semibold uppercase tracking-[0.14em] leading-snug ${
                  solidFillHex ? 'opacity-85' : 'text-[var(--muted)]'
                }`}
              >
                {interpolateTemplate(String(p.eyebrow), state)}
              </div>
            )}
            {p.title && (
              <h4
                className={`text-[16.5px] sm:text-[18px] font-bold tracking-tight leading-snug ${
                  solidFillHex ? '' : 'text-[var(--foreground)]'
                }`}
                style={nodeDesign?.headingFontFamily ? { fontFamily: nodeDesign.headingFontFamily } : undefined}
              >
                {interpolateTemplate(String(p.title), state)}
              </h4>
            )}
            {p.text || p.content ? (
              <p className={`text-[13.5px] sm:text-[14px] leading-[1.65] ${solidFillHex ? 'opacity-95' : 'text-[var(--foreground)]/90'}`}>
                {interpolateTemplate(String(p.text ?? p.content), state)}
              </p>
            ) : null}
            {renderChildren()}
          </div>
        );
      }

      case 'Row':
        if (!hasNonEmptyChildren) return null;
        return (
          <div
            className={`min-w-0 max-w-full flex flex-row flex-wrap items-${p.align || 'center'} ${
              p.justify === 'between'
                ? 'justify-between'
                : p.justify === 'center'
                ? 'justify-center'
                : p.justify === 'end'
                ? 'justify-end'
                : 'justify-start'
            } ${gapClass} ${padClass}`}
          >
            {renderChildren()}
          </div>
        );

      case 'Column':
      case 'Stack':
        if (!hasNonEmptyChildren) return null;
        return <div className={`min-w-0 max-w-full flex flex-col ${gapClass} ${padClass}`}>{renderChildren()}</div>;

      case 'Grid': {
        if (!hasNonEmptyChildren) return null;
        const cols = Math.max(1, Math.min(4, Number(p.columns || p.cols || 2)));
        const gridCols =
          cols === 1
            ? 'grid-cols-1'
            : cols === 2
            ? 'grid-cols-2'
            : cols === 3
            ? 'grid-cols-2 sm:grid-cols-3'
            : 'grid-cols-2 sm:grid-cols-4';
        return <div className={`min-w-0 max-w-full grid ${gridCols} ${gapClass} ${padClass}`}>{renderChildren()}</div>;
      }

      case 'Title':
        return (
          <h3
            className="flex items-center gap-1.5 text-[14px] sm:text-[15.5px] font-semibold tracking-tight text-[var(--foreground)]"
            style={nodeDesign?.headingFontFamily ? { fontFamily: nodeDesign.headingFontFamily } : undefined}
          >
            {p.icon && <IUIIcon name={p.icon} size={15} className="text-[var(--accent)]" />}
            <span>{interpolateTemplate(p.text ?? p.content ?? '', state) || renderChildren()}</span>
          </h3>
        );

      case 'Text':
        return (
          <p
            className="text-[12.5px] sm:text-[13px] leading-relaxed text-[var(--foreground)]/90"
            style={nodeDesign?.hasCustomFont ? { fontFamily: nodeDesign.fontFamily } : undefined}
          >
            {interpolateTemplate(p.text ?? p.content ?? '', state) || renderChildren()}
          </p>
        );

      case 'Caption':
        return (
          <p className="text-[11px] text-[var(--muted)]">
            {interpolateTemplate(p.text ?? p.content ?? '', state) || renderChildren()}
          </p>
        );

      case 'Label':
        return (
          <span className="text-[11px] font-medium text-[var(--muted)]">
            {interpolateTemplate(p.text ?? p.content ?? '', state) || renderChildren()}
          </span>
        );

      case 'Button':
      case 'Pressable': {
        const variant = String(p.variant || 'primary');
        const isFull = Boolean(p.fullWidth);
        const isPill = p.rounded === 'full' || (variant === 'outline' && isFull);
        const clickActions = node.events.onclick || node.events.onpress;
        const isCopyAction =
          Array.isArray(clickActions) && clickActions.some((a) => a.type === 'copyText');
        return (
          <InteractiveButton
            labelText={interpolateTemplate(p.label ?? p.text ?? '', state) || renderChildren()}
            ariaLabel={label || (typeof p.label === 'string' ? p.label : undefined)}
            disabled={Boolean(p.disabled)}
            icon={typeof p.icon === 'string' ? p.icon : undefined}
            variant={variant}
            isFull={isFull}
            isPill={isPill}
            isCopyAction={isCopyAction}
            onClick={() => dispatchActions(clickActions)}
          />
        );
      }

      case 'Input': {
        const key = typeof p.bind === 'string' ? p.bind : typeof p.name === 'string' ? p.name : '';
        const value = key ? state[key] ?? p.defaultValue ?? '' : p.value ?? '';
        const inputType =
          p.inputType === 'number' || p.type === 'number'
            ? 'number'
            : p.type === 'email'
            ? 'email'
            : p.type === 'date'
            ? 'date'
            : 'text';
        return (
          <label className="flex w-full flex-col gap-1 text-[11px]">
            {p.label && <span className="font-medium text-[var(--muted)]">{p.label}</span>}
            <input
              type={inputType}
              value={String(value)}
              placeholder={typeof p.placeholder === 'string' ? p.placeholder : undefined}
              min={p.min}
              max={p.max}
              step={p.step}
              aria-label={label || p.label || p.placeholder}
              onChange={(e) => {
                const nextVal = e.target.value;
                if (key) setValue(key, inputType === 'number' ? Number(nextVal) || 0 : nextVal);
                dispatchActions(node.events.onchange || node.events.oninput, nextVal);
              }}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-[12.5px] text-[var(--foreground)] placeholder:text-[var(--muted)] outline-none transition-colors focus:border-[var(--accent)]"
            />
          </label>
        );
      }

      case 'Textarea': {
        const key = typeof p.bind === 'string' ? p.bind : typeof p.name === 'string' ? p.name : '';
        const value = key ? state[key] ?? p.defaultValue ?? '' : '';
        return (
          <label className="flex w-full flex-col gap-1 text-[11px]">
            {p.label && <span className="font-medium text-[var(--muted)]">{p.label}</span>}
            <textarea
              rows={Math.max(2, Math.min(6, Number(p.rows || 2)))}
              value={String(value)}
              placeholder={typeof p.placeholder === 'string' ? p.placeholder : undefined}
              onChange={(e) => {
                if (key) setValue(key, e.target.value);
                dispatchActions(node.events.onchange, e.target.value);
              }}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-2.5 py-1.5 text-[12.5px] text-[var(--foreground)] placeholder:text-[var(--muted)] outline-none focus:border-[var(--accent)] resize-y"
            />
          </label>
        );
      }

      case 'Select': {
        const key = typeof p.bind === 'string' ? p.bind : typeof p.name === 'string' ? p.name : '';
        const options: Array<{ label: string; value: string; rawValue: string | number }> = Array.isArray(p.options)
          ? p.options.map((o: any) =>
              typeof o === 'object' && o
                ? {
                    label: String(o.label ?? o.value),
                    value: String(o.value ?? o.label),
                    rawValue: typeof o.value === 'number' ? o.value : String(o.value ?? o.label),
                  }
                : { label: String(o), value: String(o), rawValue: typeof o === 'number' ? o : String(o) }
            )
          : [];
        const value = key ? String(state[key] ?? options[0]?.value ?? '') : options[0]?.value ?? '';
        return (
          <label className="flex w-full flex-col gap-1.5 text-[12px]">
            {p.label && <span className="font-medium text-[var(--muted)]">{p.label}</span>}
            <div className="relative">
              <select
                value={value}
                onChange={(e) => {
                  const matched = options.find((o) => o.value === e.target.value);
                  const nextVal = matched ? matched.rawValue : e.target.value;
                  if (key) setValue(key, nextVal);
                  dispatchActions(node.events.onchange || node.events.onselect, nextVal);
                }}
                className="min-h-[44px] w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--background)] pl-3 pr-9 py-2 text-[13.5px] text-[var(--foreground)] outline-none transition-colors focus:border-[var(--accent)] cursor-pointer"
              >
                {options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
            </div>
          </label>
        );
      }

      case 'Checkbox': {
        const key = typeof p.bind === 'string' ? p.bind : typeof p.name === 'string' ? p.name : '';
        const checked = key ? Boolean(state[key]) : Boolean(p.checked);
        return (
          <label className="inline-flex cursor-pointer items-center gap-2 text-[12.5px] text-[var(--foreground)]">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => {
                if (key) setValue(key, e.target.checked);
                dispatchActions(node.events.onchange, e.target.checked);
              }}
              className="h-3.5 w-3.5 rounded border-[var(--border)] accent-[var(--accent)] cursor-pointer"
            />
            <span>{interpolateTemplate(p.label || '', state)}</span>
          </label>
        );
      }

      case 'Slider': {
        const key = typeof p.bind === 'string' ? p.bind : typeof p.name === 'string' ? p.name : '';
        const min = Number(p.min ?? 0);
        const max = Number(p.max ?? 100);
        const step = Number(p.step ?? 1);
        const value = key ? Number(state[key] ?? min) : min;
        const prefix = typeof p.prefix === 'string' ? p.prefix : '';
        const rawUnit = typeof p.unit === 'string' ? p.unit : typeof p.suffix === 'string' ? p.suffix : '';
        const formatNum = (n: number) => {
          const formatted =
            prefix === '$' || Math.abs(n) >= 1000
              ? n.toLocaleString('en-US')
              : String(n);
          const unitStr =
            n === 1 && /\byears$/i.test(rawUnit)
              ? rawUnit.replace(/years$/i, 'year')
              : rawUnit;
          return `${prefix}${formatted}${unitStr}`;
        };
        const minFooter = typeof p.minLabel === 'string' ? p.minLabel : formatNum(min);
        const maxFooter = typeof p.maxLabel === 'string' ? p.maxLabel : formatNum(max);
        return (
          <div className="min-w-0 max-w-full flex w-full flex-col gap-2 py-0.5">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="text-[13px] font-medium text-[var(--foreground)] truncate">
                {p.label || 'Value'}
              </span>
              <span className="max-w-[60%] overflow-x-auto whitespace-nowrap text-[13.5px] font-semibold tabular-nums text-[var(--foreground)]">
                {formatNum(value)}
              </span>
            </div>
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={value}
              aria-label={p.label || 'Slider'}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (key) setValue(key, n);
                dispatchActions(node.events.onchange, n);
              }}
              className="w-full h-2 appearance-none rounded-full bg-slate-200 dark:bg-white/[0.12] cursor-pointer outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-slate-900 dark:[&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-sm [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-slate-900 dark:[&::-moz-range-thumb]:bg-white"
            />
            {p.showMinMax !== false && (
              <div className="flex items-center justify-between text-[11px] text-[var(--muted)] tabular-nums">
                <span>{minFooter}</span>
                <span>{maxFooter}</span>
              </div>
            )}
          </div>
        );
      }

      case 'RadioGroup':
      case 'SegmentedControl': {
        const key = typeof p.bind === 'string' ? p.bind : typeof p.name === 'string' ? p.name : '';
        const options: Array<{ label: string; value: string; rawValue: string | number }> = Array.isArray(p.options)
          ? p.options.map((o: any) =>
              typeof o === 'object' && o
                ? {
                    label: String(o.label ?? o.value),
                    value: String(o.value ?? o.label),
                    rawValue: typeof o.value === 'number' ? o.value : String(o.value ?? o.label),
                  }
                : { label: String(o), value: String(o), rawValue: typeof o === 'number' ? o : String(o) }
            )
          : [];
        const selected = key ? String(state[key] ?? options[0]?.value ?? '') : options[0]?.value ?? '';

        if (node.component === 'SegmentedControl') {
          const isPills = p.variant === 'pills' || Boolean(p.fullWidth);
          if (isPills) {
            return (
              <div className="space-y-2.5">
                {p.label && (
                  <div className="text-[13px] font-semibold text-[var(--foreground)]">
                    {interpolateTemplate(String(p.label), state)}
                  </div>
                )}
                <div className={options.length > 4 ? 'flex flex-wrap gap-1.5 w-full' : 'grid grid-flow-col auto-cols-fr gap-2 w-full'}>
                  {options.map((opt) => {
                    const isActive = selected === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          if (key) setValue(key, opt.rawValue);
                          dispatchActions(node.events.onchange || node.events.onselect, opt.rawValue);
                        }}
                        className={`rounded-full border px-3 py-1.5 text-[12px] sm:text-[13px] whitespace-nowrap transition-all cursor-pointer ${
                          isActive
                            ? 'border-slate-900 bg-slate-900 text-white font-semibold shadow-sm dark:border-white dark:bg-white dark:text-slate-950'
                            : 'border-[var(--border)] bg-transparent text-[var(--foreground)]/85 hover:bg-[var(--surface-secondary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          }

          return (
            <div className="space-y-1.5">
              {p.label && (
                <div className="text-[12.5px] font-medium text-[var(--foreground)]">
                  {interpolateTemplate(String(p.label), state)}
                </div>
              )}
              <div className="inline-flex max-w-full flex-wrap gap-0.5 rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5">
                {options.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      if (key) setValue(key, opt.rawValue);
                      dispatchActions(node.events.onchange || node.events.onselect, opt.rawValue);
                    }}
                    className={`rounded-sm px-2.5 py-1 text-[11.5px] font-medium cursor-pointer transition-colors ${
                      selected === opt.value
                        ? 'bg-[var(--background)] text-[var(--foreground)] border border-[var(--border)]'
                        : 'text-[var(--muted)] hover:text-[var(--foreground)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          );
        }

        const isCardStyle = p.variant === 'cards';
        return (
          <fieldset className={isCardStyle ? 'space-y-1.5' : 'space-y-2.5 py-0.5'}>
            {p.label && (
              <legend
                className={
                  isCardStyle
                    ? 'mb-1 text-[12px] font-medium text-[var(--muted)]'
                    : 'mb-2 text-[13px] font-semibold text-[var(--foreground)]'
                }
              >
                {p.label}
              </legend>
            )}
            {options.map((opt) => {
              const isSelected = selected === opt.value;
              if (isCardStyle) {
                return (
                  <label
                    key={opt.value}
                    className={`flex min-h-[42px] cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-[13px] transition-colors ${
                      isSelected
                        ? 'border-[var(--foreground)]/40 bg-[var(--surface-secondary)] text-[var(--foreground)] font-medium'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]/85 hover:bg-[var(--surface-secondary)]'
                    }`}
                  >
                    <input
                      type="radio"
                      name={node.id}
                      checked={isSelected}
                      onChange={() => {
                        if (key) setValue(key, opt.rawValue);
                        dispatchActions(node.events.onchange, opt.rawValue);
                      }}
                      className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
                    />
                    <span>{opt.label}</span>
                  </label>
                );
              }
              return (
                <label
                  key={opt.value}
                  className="flex cursor-pointer items-center gap-2.5 py-0.5 text-[13px] text-[var(--foreground)]/90 hover:text-[var(--foreground)]"
                >
                  <input
                    type="radio"
                    name={node.id}
                    checked={isSelected}
                    onChange={() => {
                      if (key) setValue(key, opt.rawValue);
                      dispatchActions(node.events.onchange, opt.rawValue);
                    }}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isSelected
                        ? 'border-slate-900 bg-slate-900 dark:border-white dark:bg-white'
                        : 'border-slate-400/50 bg-transparent dark:border-white/25'
                    }`}
                  >
                    {isSelected && (
                      <span className="h-1.5 w-1.5 rounded-full bg-white dark:bg-slate-950" />
                    )}
                  </span>
                  <span className={isSelected ? 'font-medium text-[var(--foreground)]' : ''}>
                    {opt.label}
                  </span>
                </label>
              );
            })}
          </fieldset>
        );
      }

      case 'Card': {
        const hasCardHero = Boolean(p.imageQuery || p.imageSrc);
        const cardTags: Array<{ label: string; color?: string }> = Array.isArray(p.tags)
          ? p.tags
              .slice(0, 6)
              .map((t: any, tIdx: number) =>
                typeof t === 'object' && t
                  ? { label: interpolateTemplate(String(t.label ?? t.text ?? ''), state), color: t.color }
                  : { label: interpolateTemplate(String(t), state), color: tIdx === 0 && hasCardHero ? 'green' : undefined }
              )
              .filter((t) => t.label.trim().length > 0)
          : [];
        const cardMetrics: Array<{ icon?: string; value: string; label: string }> = Array.isArray(
          p.metrics
        )
          ? p.metrics
              .slice(0, 4)
              .filter((m: any) => m && typeof m === 'object' && (m.value || m.label))
              .map((m: any) => ({
                icon: typeof m.icon === 'string' ? m.icon : undefined,
                value: interpolateTemplate(String(m.value ?? ''), state),
                label: interpolateTemplate(String(m.label ?? ''), state),
              }))
          : [];

        const hasCardHeader = Boolean(p.title || p.subtitle || p.badge || p.icon);
        const hasCardValue = p.value !== undefined && String(p.value).trim() !== '';
        if (!hasCardHero && !hasCardHeader && !hasCardValue && !hasNonEmptyChildren && !solidFillHex) {
          return null;
        }
        const badgeTone = String(p.badgeColor || 'neutral').toLowerCase();
        const badgeColorClass =
          badgeTone === 'green' || badgeTone === 'emerald' || badgeTone === 'success'
            ? 'border border-emerald-500/25 bg-emerald-500/12 text-emerald-700 dark:text-[#4ADE80]'
            : badgeTone === 'blue' || badgeTone === 'sky'
            ? 'border border-sky-500/25 bg-sky-500/12 text-sky-700 dark:text-[#38BDF8]'
            : badgeTone === 'amber'
            ? 'border border-amber-500/25 bg-amber-500/12 text-amber-700 dark:text-[#FBBF24]'
            : solidFillHex
            ? 'bg-black/15'
            : 'bg-[var(--background)] text-[var(--foreground)] border border-[var(--border)]';

        const isVisualCard = hasCardHero || cardTags.length > 0 || cardMetrics.length > 0;

        return (
          <div
            className={`min-w-0 max-w-full overflow-hidden rounded-2xl p-4 sm:p-5 space-y-3.5 ${
              solidFillHex
                ? 'border border-white/10'
                : 'border border-[var(--border)] bg-[var(--surface)]/80 dark:bg-[#0D1117]/85 text-[var(--foreground)]'
            }`}
            style={
              solidFillHex
                ? { backgroundColor: solidFillHex, color: solidFillInk }
                : undefined
            }
          >
            {hasCardHero && (
              <CardHeroBanner
                query={typeof p.imageQuery === 'string' ? interpolateTemplate(p.imageQuery, state) : undefined}
                src={typeof p.imageSrc === 'string' ? p.imageSrc : undefined}
                alt={typeof p.title === 'string' ? p.title : typeof p.imageQuery === 'string' ? p.imageQuery : 'Featured photo'}
                caption={typeof p.imageCaption === 'string' ? interpolateTemplate(p.imageCaption, state) : undefined}
              />
            )}

            {hasCardHeader && (
              <div className="flex items-start justify-between gap-2 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  {p.icon && (
                    <span
                      className="shrink-0 opacity-85"
                      style={solidFillHex ? { color: solidFillInk } : { color: 'var(--accent)' }}
                    >
                      <IUIIcon name={p.icon} size={15} />
                    </span>
                  )}
                  <div className="min-w-0 space-y-0.5">
                    {p.title && (
                      <h4
                        className={`${
                          isVisualCard
                            ? 'text-[19px] sm:text-[21px] font-bold tracking-tight leading-snug'
                            : 'text-[14px] sm:text-[15px] font-semibold truncate'
                        } ${solidFillHex ? '' : 'text-[var(--foreground)]'}`}
                      >
                        {interpolateTemplate(p.title, state)}
                      </h4>
                    )}
                    {p.subtitle && (
                      <p
                        className={`text-[12.5px] leading-snug ${
                          solidFillHex ? 'opacity-85' : 'text-[var(--muted)]'
                        }`}
                      >
                        {interpolateTemplate(p.subtitle, state)}
                      </p>
                    )}
                  </div>
                </div>
                {p.badge && (
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${badgeColorClass}`}
                  >
                    {interpolateTemplate(p.badge, state)}
                  </span>
                )}
              </div>
            )}

            {cardTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {cardTags.map((tag, idx) => {
                  const isGreen = tag.color === 'green' || tag.color === 'emerald';
                  return (
                    <span
                      key={idx}
                      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11.5px] font-medium whitespace-nowrap ${
                        isGreen
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-[#4ADE80]'
                          : 'bg-[var(--surface-secondary)] text-[var(--muted)]'
                      }`}
                    >
                      {tag.label}
                    </span>
                  );
                })}
              </div>
            )}

            {cardMetrics.length > 0 && (
              <div className="grid grid-cols-3 gap-3 border-b border-[var(--border)]/70 pt-1 pb-3.5">
                {cardMetrics.map((m, idx) => (
                  <div key={idx} className="min-w-0 space-y-1">
                    {m.icon && (
                      <div className="text-[var(--muted)]">
                        <IUIIcon name={m.icon} size={14} />
                      </div>
                    )}
                    <div className="text-[13.5px] sm:text-[14.5px] font-semibold tracking-tight text-[var(--foreground)] tabular-nums">
                      {m.value}
                    </div>
                    <div className="text-[11.5px] text-[var(--muted)] leading-tight">
                      {m.label}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {hasCardValue && (
              <div className="w-full max-w-full overflow-x-auto pb-0.5">
                <div
                  className={`inline-block whitespace-nowrap font-mono tabular-nums text-[19px] sm:text-[21px] font-semibold tracking-tight leading-none ${
                    solidFillHex ? '' : 'text-[var(--foreground)]'
                  }`}
                >
                  {interpolateTemplate(String(p.value), state)}
                </div>
              </div>
            )}
            {hasNonEmptyChildren && <div className="min-w-0 max-w-full space-y-3">{renderChildren()}</div>}
          </div>
        );
      }

      case 'Divider':
        return <hr className="my-1 border-t border-[var(--border)]/70" />;

      case 'Popover':
        return (
          <div className="relative inline-block">
            <button
              type="button"
              onClick={() => setPopoverOpen((o) => !o)}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--foreground)] cursor-pointer hover:bg-[var(--surface-secondary)]"
            >
              {p.icon && <IUIIcon name={p.icon} size={13} />}
              <span>{interpolateTemplate(p.label || 'Details', state)}</span>
            </button>
            {popoverOpen && (
              <div className="mt-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] p-2.5 text-[12px] text-[var(--foreground)]">
                {p.content && <p>{interpolateTemplate(p.content, state)}</p>}
                {renderChildren()}
              </div>
            )}
          </div>
        );

      case 'Table':
        return (
          <InteractiveTable
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            subtitle={typeof p.subtitle === 'string' ? interpolateTemplate(p.subtitle, state) : undefined}
            columns={Array.isArray(p.columns) ? p.columns : Array.isArray(p.headers) ? p.headers : []}
            rows={Array.isArray(p.rows) ? p.rows : Array.isArray(p.data) ? p.data : []}
            generateRows={p.generateRows && typeof p.generateRows === 'object' ? p.generateRows : undefined}
            columnColors={Array.isArray(p.columnColors) ? p.columnColors : undefined}
            state={state}
            searchable={p.searchable !== false}
            highlightMax={Boolean(p.highlightMax ?? p.highlightBest)}
            hideHeader={Boolean(p.hideHeader)}
            variant={p.variant === 'clean' ? 'clean' : 'default'}
            maxHeight={typeof p.maxHeight === 'number' ? p.maxHeight : undefined}
          />
        );

      case 'List': {
        const items = Array.isArray(p.items) ? p.items.slice(0, 60) : [];
        return (
          <InteractiveList
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            items={items}
            checkable={Boolean(p.checkable)}
            state={state}
          >
            {renderChildren()}
          </InteractiveList>
        );
      }

      case 'Chart':
        return (
          <MonochromeChart
            type={p.chartType || p.type || 'bar'}
            orientation={p.orientation === 'horizontal' || p.orientation === 'vertical' ? p.orientation : undefined}
            title={p.title}
            subtitle={p.subtitle}
            badge={typeof p.badge === 'string' ? p.badge : undefined}
            footnote={typeof p.footnote === 'string' ? p.footnote : undefined}
            data={Array.isArray(p.data) ? p.data : []}
            series={p.series && typeof p.series === 'object' ? p.series : undefined}
            state={state}
            unit={p.unit}
            prefix={typeof p.prefix === 'string' ? p.prefix : undefined}
            accent={
              p.accent === 'emerald' ||
              p.accent === 'green' ||
              p.accent === 'blue' ||
              p.accent === 'amber' ||
              p.accent === 'rose' ||
              p.accent === 'multi' ||
              p.accent === 'rainbow'
                ? p.accent
                : 'mono'
            }
            colors={Array.isArray(p.colors) ? p.colors : undefined}
            showPeak={Boolean(p.showPeak)}
            borderless={Boolean(p.borderless)}
            height={typeof p.height === 'number' ? Math.max(120, Math.min(600, p.height)) : undefined}
          />
        );

      case 'Image':
        return <InlineImage {...(p as any)} />;

      case 'Gallery':
      case 'ImageGroup':
      case 'Carousel':
        return (
          <GalleryWidget
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            query={typeof p.query === 'string' ? interpolateTemplate(p.query, state) : undefined}
            images={
              Array.isArray(p.images)
                ? p.images
                : Array.isArray(p.photos)
                ? p.photos
                : Array.isArray(p.slides)
                ? p.slides
                : Array.isArray(p.items)
                ? p.items
                : undefined
            }
            count={typeof p.count === 'number' ? p.count : node.component === 'Carousel' ? 5 : 4}
            layout={
              node.component === 'Carousel' || p.layout === 'carousel'
                ? 'carousel'
                : p.layout === 'single' || p.layout === 'grid' || p.layout === 'collage'
                ? p.layout
                : undefined
            }
            autoPlay={Boolean(p.autoPlay ?? p.autoplay)}
          />
        );

      case 'OrgLogo':
        return (
          <OrgLogosWidget
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            name={typeof p.name === 'string' ? interpolateTemplate(p.name, state) : undefined}
            domain={typeof p.domain === 'string' ? p.domain : undefined}
            subtitle={typeof p.subtitle === 'string' ? interpolateTemplate(p.subtitle, state) : undefined}
            compact={Boolean(p.compact)}
            items={Array.isArray(p.items) ? p.items : Array.isArray(p.logos) ? p.logos : undefined}
          />
        );

      case 'ColorSwatches': {
        const list = Array.isArray(p.items)
          ? p.items
          : Array.isArray(p.colors)
          ? p.colors
          : Array.isArray(p.swatches)
          ? p.swatches
          : [];
        return (
          <ColorSwatchWidget
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            items={list}
            columns={typeof p.columns === 'number' ? p.columns : undefined}
          />
        );
      }

      case 'ColorEngine':
        return (
          <ColorEngineWidget
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            subtitle={typeof p.subtitle === 'string' ? interpolateTemplate(p.subtitle, state) : undefined}
            initialColors={Array.isArray(p.colors) ? p.colors : Array.isArray(p.items) ? p.items : undefined}
            initialAngle={typeof p.angle === 'number' ? p.angle : 135}
            presets={Array.isArray(p.presets) ? p.presets : undefined}
            state={state}
            headingFontFamily={nodeDesign?.headingFontFamily}
          />
        );

      case 'JsArt':
        return (
          <JsArtWidget
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            subtitle={typeof p.subtitle === 'string' ? interpolateTemplate(p.subtitle, state) : undefined}
            mode={
              p.mode === 'waves' || p.mode === 'spiral' || p.mode === 'lissajous'
                ? p.mode
                : 'particles'
            }
            height={typeof p.height === 'number' ? Math.max(160, Math.min(500, p.height)) : 240}
            interactive={p.interactive !== false}
            headingFontFamily={nodeDesign?.headingFontFamily}
          />
        );

      case 'Explorer3D':
        return (
          <Explorer3DWidget
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            subtitle={typeof p.subtitle === 'string' ? interpolateTemplate(p.subtitle, state) : undefined}
            badge={typeof p.badge === 'string' ? interpolateTemplate(p.badge, state) : undefined}
            preset={typeof p.preset === 'string' ? p.preset : undefined}
            items={
              Array.isArray(p.items)
                ? p.items
                : Array.isArray(p.planets)
                ? p.planets
                : Array.isArray(p.objects)
                ? p.objects
                : undefined
            }
            show3D={p.show3D !== false}
            showSun={p.showSun !== false}
            headingFontFamily={nodeDesign?.headingFontFamily}
          />
        );

      case 'KeyValue': {
        const rawList = Array.isArray(p.items)
          ? p.items
          : Array.isArray(p.facts)
          ? p.facts
          : Array.isArray(p.rows)
          ? p.rows
          : [];
        const list = rawList.map((item: any) =>
          item && typeof item === 'object'
            ? {
                ...item,
                label:
                  typeof item.label === 'string'
                    ? interpolateTemplate(item.label, state)
                    : item.label !== undefined
                    ? interpolateTemplate(String(item.label), state)
                    : '',
                value:
                  typeof item.value === 'string'
                    ? interpolateTemplate(item.value, state)
                    : item.value !== undefined
                    ? interpolateTemplate(String(item.value), state)
                    : '',
              }
            : item
        );
        return (
          <KeyValueWidget
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            items={list}
            headingFontFamily={nodeDesign?.headingFontFamily}
          />
        );
      }

      case 'Video': {
        const safeVideoUrl = sanitizeExternalHref(p.src);
        if (!safeVideoUrl) return null;
        return (
          <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
            <video
              controls
              preload="metadata"
              poster={sanitizeImageUrl(p.poster) || undefined}
              className="block max-h-[260px] w-full"
            >
              <source src={safeVideoUrl} />
            </video>
            {p.caption && (
              <div className="px-2.5 py-1.5 text-[11px] text-[var(--muted)]">{p.caption}</div>
            )}
          </div>
        );
      }

      case 'Badge': {
        const tone = String(p.variant || p.color || 'neutral').toLowerCase();
        const badgeCls =
          tone === 'green' || tone === 'emerald' || tone === 'success'
            ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
            : tone === 'blue' || tone === 'sky' || tone === 'info'
            ? 'border-sky-500/30 bg-sky-500/15 text-sky-700 dark:text-sky-300'
            : tone === 'amber' || tone === 'warning'
            ? 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300'
            : 'border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--foreground)]';
        return (
          <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11.5px] font-medium ${badgeCls}`}>
            {p.icon && <IUIIcon name={p.icon} size={11} />}
            <span>{interpolateTemplate(p.text ?? p.label ?? '', state) || renderChildren()}</span>
          </span>
        );
      }

      case 'Progress': {
        const val = Number(
          typeof p.value === 'string' ? interpolateTemplate(p.value, state) : p.value ?? 0
        );
        const max = Math.max(1, Number(p.max ?? 100));
        const pct = Math.max(0, Math.min(100, (val / max) * 100));
        return (
          <div className="w-full space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[var(--muted)]">{p.label || 'Progress'}</span>
              <span className="font-mono font-medium text-[var(--foreground)]">{Math.round(pct)}%</span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={Math.round(pct)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-secondary)]"
            >
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      }

      case 'Alert':
        return (
          <div
            role="note"
            className="flex items-start gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-[12px] text-[var(--foreground)]"
          >
            <IUIIcon
              name={p.icon || (p.variant === 'warning' ? 'alert-triangle' : 'info')}
              size={14}
              className="mt-0.5 text-[var(--foreground)]"
            />
            <div className="min-w-0 flex-1 space-y-0.5">
              {p.title && <div className="font-medium leading-snug">{interpolateTemplate(p.title, state)}</div>}
              {(p.text || p.description) && (
                <p className="text-[11.5px] leading-snug text-[var(--muted)]">
                  {interpolateTemplate(p.text || p.description, state)}
                </p>
              )}
              {renderChildren()}
            </div>
          </div>
        );

      case 'Tabs': {
        const tabs = Array.isArray(p.tabs) ? p.tabs : [];
        const active = tabs[localTab];
        const tabChildren = Array.isArray(active?.compiledChildren)
          ? active.compiledChildren
          : [];
        return (
          <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] overflow-hidden">
            <div className="flex flex-wrap gap-0.5 border-b border-[var(--border)] bg-[var(--surface)] px-1.5 pt-1">
              {tabs.map((tab: any, idx: number) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setLocalTab(idx)}
                  className={`inline-flex items-center gap-1 border-b-2 px-2.5 py-1.5 text-[11.5px] font-medium cursor-pointer transition-colors ${
                    localTab === idx
                      ? 'border-[var(--accent)] text-[var(--foreground)]'
                      : 'border-transparent text-[var(--muted)] hover:text-[var(--foreground)]'
                  }`}
                >
                  {tab?.icon && <IUIIcon name={tab.icon} size={12} />}
                  <span>{String(tab?.label ?? `Tab ${idx + 1}`)}</span>
                </button>
              ))}
            </div>
            <div className="space-y-2 p-2.5 sm:p-3">
              {active?.content && (
                <p className="text-[12px] sm:text-[12.5px] leading-relaxed text-[var(--foreground)]/90">
                  {interpolateTemplate(String(active.content), state)}
                </p>
              )}
              {tabChildren.length > 0 && (
                <div className="space-y-2">
                  {tabChildren.map((ch: CompiledIUINode | string, cIdx: number) =>
                    typeof ch === 'string' ? (
                      <React.Fragment key={cIdx}>{interpolateTemplate(ch, state)}</React.Fragment>
                    ) : (
                      <IUINodeRenderer key={ch.id || cIdx} node={ch} />
                    )
                  )}
                </div>
              )}
              {node.children[localTab] && (
                <div>
                  {typeof node.children[localTab] === 'string'
                    ? interpolateTemplate(node.children[localTab] as string, state)
                    : <IUINodeRenderer node={node.children[localTab] as CompiledIUINode} />}
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'Breadcrumb': {
        const items = Array.isArray(p.items) ? p.items : [];
        return (
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-0.5 text-[11px] text-[var(--muted)]">
            {items.map((item: any, idx: number) => (
              <React.Fragment key={idx}>
                {idx > 0 && <ChevronRight className="h-3 w-3 opacity-60" />}
                <span className={idx === items.length - 1 ? 'font-medium text-[var(--foreground)]' : ''}>
                  {String(typeof item === 'object' && item ? item.label : item)}
                </span>
              </React.Fragment>
            ))}
          </nav>
        );
      }

      case 'Calculator':
        return (
          <CalculatorWidget
            mode={p.mode}
            title={p.title}
            precision={typeof p.precision === 'number' ? p.precision : 2}
            initialA={typeof p.initialA === 'number' ? p.initialA : undefined}
            initialB={typeof p.initialB === 'number' ? p.initialB : undefined}
          />
        );

      case 'Timer':
        return (
          <TimerWidget
            mode={p.mode === 'stopwatch' ? 'stopwatch' : 'countdown'}
            seconds={typeof p.seconds === 'number' ? p.seconds : 300}
            title={p.title}
          />
        );

      case 'Counter':
        return (
          <CounterWidget
            title={p.title}
            initial={typeof p.initial === 'number' ? p.initial : 0}
            step={typeof p.step === 'number' ? p.step : 1}
            min={typeof p.min === 'number' ? p.min : undefined}
            max={typeof p.max === 'number' ? p.max : undefined}
          />
        );

      case 'Formula':
      case 'Equation': {
        const formula = String(p.formula || p.expression || p.latex || '');
        const html = renderMathSafe(formula, node.component === 'Equation' || Boolean(p.display));
        return (
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-center overflow-x-auto text-[13px]">
            {p.label && (
              <div className="mb-1 text-left text-[10.5px] font-medium text-[var(--muted)]">
                {p.label}
              </div>
            )}
            <div dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        );
      }

      case 'Stat':
        return (
          <StatWidget
            label={typeof p.label === 'string' ? interpolateTemplate(p.label, state) : undefined}
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            value={
              p.value !== undefined
                ? interpolateTemplate(String(p.value), state)
                : '—'
            }
            delta={typeof p.delta === 'string' ? interpolateTemplate(p.delta, state) : undefined}
            subtitle={typeof p.subtitle === 'string' ? interpolateTemplate(p.subtitle, state) : undefined}
            icon={typeof p.icon === 'string' ? p.icon : undefined}
            variant={
              p.variant === 'hero' || p.variant === 'compact' || p.variant === 'inline'
                ? p.variant
                : undefined
            }
            color={
              p.color === 'green' ||
              p.color === 'emerald' ||
              p.color === 'blue' ||
              p.color === 'amber' ||
              p.color === 'rose'
                ? p.color
                : 'default'
            }
          />
        );

      case 'SplitBar': {
        const rawLeft =
          typeof p.leftValue === 'string'
            ? evaluateExpression(
                p.leftValue.startsWith('{{') && p.leftValue.endsWith('}}')
                  ? p.leftValue.slice(2, -2)
                  : p.leftValue,
                state
              )
            : p.leftValue;
        const rawRight =
          typeof p.rightValue === 'string'
            ? evaluateExpression(
                p.rightValue.startsWith('{{') && p.rightValue.endsWith('}}')
                  ? p.rightValue.slice(2, -2)
                  : p.rightValue,
                state
              )
            : p.rightValue;
        return (
          <SplitBarWidget
            leftLabel={typeof p.leftLabel === 'string' ? interpolateTemplate(p.leftLabel, state) : undefined}
            rightLabel={typeof p.rightLabel === 'string' ? interpolateTemplate(p.rightLabel, state) : undefined}
            leftValue={Number(rawLeft) || 0}
            rightValue={Number(rawRight) || 0}
            leftCaption={typeof p.leftCaption === 'string' ? interpolateTemplate(p.leftCaption, state) : undefined}
            rightCaption={typeof p.rightCaption === 'string' ? interpolateTemplate(p.rightCaption, state) : undefined}
            accent={
              p.accent === 'blue' || p.accent === 'amber' || p.accent === 'rose'
                ? p.accent
                : 'emerald'
            }
          />
        );
      }

      case 'Quiz':
        return (
          <QuizWidget
            title={typeof p.title === 'string' ? p.title : 'Quick Check'}
            questions={Array.isArray(p.questions) ? p.questions : []}
          />
        );

      case 'Flashcard':
        return (
          <FlashcardWidget
            title={typeof p.title === 'string' ? p.title : 'Flashcards'}
            cards={Array.isArray(p.cards) ? p.cards : []}
          />
        );

      case 'Steps':
        return (
          <StepsWidget
            title={typeof p.title === 'string' ? p.title : undefined}
            steps={Array.isArray(p.steps) ? p.steps : []}
          />
        );

      case 'Accordion':
        return (
          <AccordionWidget
            items={Array.isArray(p.items) ? p.items : []}
          />
        );

      case 'ActionBar':
        return (
          <ActionBarWidget
            items={Array.isArray(p.items) ? p.items : []}
            onSendPrompt={sendPrompt}
          />
        );

      case 'Hero':
        return (
          <HeroWidget
            title={interpolateTemplate(String(p.title ?? p.text ?? ''), state)}
            subtitle={typeof p.subtitle === 'string' ? interpolateTemplate(p.subtitle, state) : undefined}
            eyebrow={typeof p.eyebrow === 'string' ? interpolateTemplate(p.eyebrow, state) : undefined}
            icon={typeof p.icon === 'string' ? p.icon : undefined}
            headingFontFamily={nodeDesign?.headingFontFamily}
            align={p.align === 'center' ? 'center' : 'left'}
            variant={p.variant === 'card' || p.variant === 'minimal' ? p.variant : undefined}
          />
        );

      case 'Quote':
        return (
          <QuoteWidget
            text={interpolateTemplate(String(p.text ?? p.content ?? ''), state)}
            author={typeof p.author === 'string' ? interpolateTemplate(p.author, state) : undefined}
            source={typeof p.source === 'string' ? interpolateTemplate(p.source, state) : undefined}
            headingFontFamily={nodeDesign?.headingFontFamily}
          />
        );

      case 'Timeline':
        return (
          <TimelineWidget
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            items={Array.isArray(p.items) ? p.items : Array.isArray(p.steps) ? p.steps : []}
            headingFontFamily={nodeDesign?.headingFontFamily}
          />
        );

      case 'Comparison':
        return (
          <ComparisonWidget
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            sides={Array.isArray(p.sides) ? p.sides : Array.isArray(p.items) ? p.items : []}
            headingFontFamily={nodeDesign?.headingFontFamily}
          />
        );

      case 'VersusCards':
        return (
          <VersusCardsWidget
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            subtitle={typeof p.subtitle === 'string' ? interpolateTemplate(p.subtitle, state) : undefined}
            items={
              Array.isArray(p.items)
                ? p.items
                : Array.isArray(p.cards)
                ? p.cards
                : Array.isArray(p.sides)
                ? p.sides
                : Array.isArray(p.players)
                ? p.players
                : []
            }
            layout={p.layout === 'trophy' || p.variant === 'trophy' ? 'trophy' : 'portrait'}
            photoIndex={typeof p.photoIndex === 'number' ? p.photoIndex : 0}
            headingFontFamily={nodeDesign?.headingFontFamily}
          />
        );

      case 'MetricBars':
        return (
          <MetricBarsWidget
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            subtitle={typeof p.subtitle === 'string' ? interpolateTemplate(p.subtitle, state) : undefined}
            groups={Array.isArray(p.groups) ? p.groups : undefined}
            bars={Array.isArray(p.bars) ? p.bars : Array.isArray(p.items) ? p.items : undefined}
            note={typeof p.note === 'string' ? interpolateTemplate(p.note, state) : undefined}
            numbered={p.numbered !== false}
            state={state}
            headingFontFamily={nodeDesign?.headingFontFamily}
          />
        );

      case 'ProfileCard':
        return (
          <ProfileCardWidget
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            profiles={Array.isArray(p.profiles) ? p.profiles : undefined}
            items={Array.isArray(p.items) ? p.items : undefined}
            name={typeof p.name === 'string' ? p.name : undefined}
            badge={typeof p.badge === 'string' ? p.badge : undefined}
            tag={typeof p.tag === 'string' ? p.tag : undefined}
            color={typeof p.color === 'string' ? p.color : undefined}
            query={typeof p.query === 'string' ? p.query : undefined}
            src={typeof p.src === 'string' ? p.src : undefined}
            photoIndex={typeof p.photoIndex === 'number' ? p.photoIndex : undefined}
            points={Array.isArray(p.points) ? p.points : undefined}
            bullets={Array.isArray(p.bullets) ? p.bullets : undefined}
            description={typeof p.description === 'string' ? p.description : undefined}
            headingFontFamily={nodeDesign?.headingFontFamily}
          />
        );

      case 'InteractiveTimeline':
        return (
          <InteractiveTimelineWidget
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            subtitle={typeof p.subtitle === 'string' ? interpolateTemplate(p.subtitle, state) : undefined}
            periods={Array.isArray(p.periods) ? p.periods : undefined}
            eras={Array.isArray(p.eras) ? p.eras : undefined}
            initialIndex={typeof p.initialIndex === 'number' ? p.initialIndex : 0}
            headingFontFamily={nodeDesign?.headingFontFamily}
          />
        );

      case 'JourneyList':
        return (
          <JourneyListWidget
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            subtitle={typeof p.subtitle === 'string' ? interpolateTemplate(p.subtitle, state) : undefined}
            groups={Array.isArray(p.groups) ? p.groups : undefined}
            items={Array.isArray(p.items) ? p.items : Array.isArray(p.clubs) ? p.clubs : undefined}
            headingFontFamily={nodeDesign?.headingFontFamily}
          />
        );

      case 'VerdictCard':
        return (
          <VerdictCardWidget
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            sides={Array.isArray(p.sides) ? p.sides : Array.isArray(p.items) ? p.items : undefined}
            conclusion={typeof p.conclusion === 'string' ? interpolateTemplate(p.conclusion, state) : undefined}
            summary={typeof p.summary === 'string' ? interpolateTemplate(p.summary, state) : undefined}
            headingFontFamily={nodeDesign?.headingFontFamily}
          />
        );

      case 'RouteMap':
        return (
          <RouteMapWidget
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            subtitle={typeof p.subtitle === 'string' ? interpolateTemplate(p.subtitle, state) : undefined}
            summary={typeof p.summary === 'string' ? interpolateTemplate(p.summary, state) : undefined}
            stops={Array.isArray(p.stops) ? p.stops : Array.isArray(p.places) ? p.places : Array.isArray(p.items) ? p.items : []}
            city={typeof p.city === 'string' ? interpolateTemplate(p.city, state) : undefined}
            region={typeof p.region === 'string' ? interpolateTemplate(p.region, state) : undefined}
            travelMode={typeof p.travelMode === 'string' ? p.travelMode : undefined}
            apps={Array.isArray(p.apps) ? p.apps : Array.isArray(p.links) ? p.links : undefined}
            onSendPrompt={sendPrompt}
            headingFontFamily={nodeDesign?.headingFontFamily}
          />
        );

      case 'MediaList': {
        const rawItems = Array.isArray(p.items)
          ? p.items
          : Array.isArray(p.stops)
          ? p.stops
          : Array.isArray(p.places)
          ? p.places
          : [];
        const interpolatedItems = rawItems.map((it: any) =>
          it && typeof it === 'object'
            ? {
                ...it,
                title: typeof it.title === 'string' ? interpolateTemplate(it.title, state) : it.title,
                description:
                  typeof it.description === 'string'
                    ? interpolateTemplate(it.description, state)
                    : it.description,
                time: typeof it.time === 'string' ? interpolateTemplate(it.time, state) : it.time,
                highlight:
                  typeof it.highlight === 'string'
                    ? interpolateTemplate(it.highlight, state)
                    : it.highlight,
                query: typeof it.query === 'string' ? interpolateTemplate(it.query, state) : it.query,
              }
            : it
        );
        return (
          <MediaListWidget
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            subtitle={typeof p.subtitle === 'string' ? interpolateTemplate(p.subtitle, state) : undefined}
            topic={
              typeof p.topic === 'string'
                ? interpolateTemplate(p.topic, state)
                : typeof p.dish === 'string'
                ? interpolateTemplate(p.dish, state)
                : undefined
            }
            items={interpolatedItems}
            footerNote={typeof p.footerNote === 'string' ? interpolateTemplate(p.footerNote, state) : undefined}
            numbered={p.numbered !== false}
            showMaps={typeof p.showMaps === 'boolean' ? p.showMaps : undefined}
            onSendPrompt={sendPrompt}
            headingFontFamily={nodeDesign?.headingFontFamily}
          />
        );
      }

      case 'StatGroup': {
        const rawStats = Array.isArray(p.items)
          ? p.items
          : Array.isArray(p.stats)
          ? p.stats
          : [];
        const interpolatedStats = rawStats.map((it: any) =>
          it && typeof it === 'object'
            ? {
                ...it,
                label: typeof it.label === 'string' ? interpolateTemplate(it.label, state) : it.label,
                value: it.value !== undefined ? interpolateTemplate(String(it.value), state) : it.value,
                subtitle:
                  typeof it.subtitle === 'string'
                    ? interpolateTemplate(it.subtitle, state)
                    : it.subtitle,
              }
            : it
        );
        return (
          <StatGroupWidget
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            items={interpolatedStats}
            headingFontFamily={nodeDesign?.headingFontFamily}
          />
        );
      }

      case 'PromptBuilder':
        return (
          <PromptBuilderWidget
            title={typeof p.title === 'string' ? interpolateTemplate(p.title, state) : undefined}
            subtitle={typeof p.subtitle === 'string' ? interpolateTemplate(p.subtitle, state) : undefined}
            questions={Array.isArray(p.questions) ? p.questions : undefined}
            fields={Array.isArray(p.fields) ? p.fields : undefined}
            submitLabel={typeof p.submitLabel === 'string' ? interpolateTemplate(p.submitLabel, state) : undefined}
            buttonLabel={typeof p.buttonLabel === 'string' ? interpolateTemplate(p.buttonLabel, state) : undefined}
            promptPrefix={typeof p.promptPrefix === 'string' ? interpolateTemplate(p.promptPrefix, state) : undefined}
            allowCustomNote={p.allowCustomNote !== false}
            customNotePlaceholder={typeof p.customNotePlaceholder === 'string' ? p.customNotePlaceholder : undefined}
            onSendPrompt={sendPrompt}
            headingFontFamily={nodeDesign?.headingFontFamily}
          />
        );

      case 'Diagram': {
        const diagramCode =
          typeof p.code === 'string'
            ? p.code
            : typeof p.mermaid === 'string'
            ? p.mermaid
            : typeof p.svg === 'string'
            ? p.svg
            : typeof p.content === 'string'
            ? p.content
            : '';
        const lang =
          typeof p.language === 'string'
            ? p.language
            : typeof p.svg === 'string' || /^<svg[\s>]/i.test(diagramCode.trim())
            ? 'svg'
            : 'mermaid';
        return (
          <DiagramWidget
            title={typeof p.title === 'string' ? p.title : undefined}
            code={diagramCode}
            language={lang}
          />
        );
      }

      case 'Sandbox': {
        const lang = String(p.language || '').toLowerCase();
        const code =
          typeof p.svg === 'string'
            ? p.svg
            : typeof p.code === 'string'
            ? p.code
            : typeof p.html === 'string'
            ? p.html
            : '';
        if (lang === 'svg' || lang === 'mermaid' || /^<svg[\s>]/i.test(code.trim())) {
          return (
            <DiagramWidget
              title={typeof p.title === 'string' ? p.title : undefined}
              code={code}
              language={lang === 'svg' || /^<svg[\s>]/i.test(code.trim()) ? 'svg' : 'mermaid'}
            />
          );
        }
        return null;
      }

      default:
        return null;
    }
  })();

  if (content === null) {
    return null;
  }

  const styledContent = nodeDesign ? (
    <div style={nodeDesign.styleVars} className={`min-w-0 max-w-full ${nodeDesign.alignClass || ''}`}>
      {content}
    </div>
  ) : (
    content
  );

  return (
    <IUIComponentErrorBoundary name={node.component}>{styledContent}</IUIComponentErrorBoundary>
  );
};

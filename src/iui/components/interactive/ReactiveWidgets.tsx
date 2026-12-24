import React from 'react';

interface SplitBarWidgetProps {
  leftLabel?: string;
  rightLabel?: string;
  leftValue: number;
  rightValue: number;
  leftCaption?: string;
  rightCaption?: string;
  accent?: 'emerald' | 'blue' | 'amber' | 'rose';
}

const ACCENT_STYLES: Record<
  NonNullable<SplitBarWidgetProps['accent']>,
  { bar: string; text: string }
> = {
  emerald: {
    bar: 'bg-[#22C55E]',
    text: 'text-emerald-600 dark:text-[#4ADE80]',
  },
  blue: {
    bar: 'bg-[#0EA5E9]',
    text: 'text-sky-600 dark:text-[#38BDF8]',
  },
  amber: {
    bar: 'bg-[#F59E0B]',
    text: 'text-amber-600 dark:text-[#FBBF24]',
  },
  rose: {
    bar: 'bg-[#F43F5E]',
    text: 'text-rose-600 dark:text-[#FB7185]',
  },
};

export const SplitBarWidget: React.FC<SplitBarWidgetProps> = ({
  leftLabel,
  rightLabel,
  leftValue,
  rightValue,
  leftCaption,
  rightCaption,
  accent = 'emerald',
}) => {
  const safeLeft = Math.max(0, Number.isFinite(leftValue) ? leftValue : 0);
  const safeRight = Math.max(0, Number.isFinite(rightValue) ? rightValue : 0);
  const total = safeLeft + safeRight;
  const leftPct = total > 0 ? Math.max(4, Math.min(96, (safeLeft / total) * 100)) : 50;
  const rightPct = total > 0 ? Math.max(4, 100 - leftPct) : 50;
  const style = ACCENT_STYLES[accent] || ACCENT_STYLES.emerald;

  return (
    <div className="min-w-0 max-w-full space-y-1.5 py-0.5 text-[var(--foreground)]">
      {(leftLabel || rightLabel) && (
        <div className="w-full max-w-full overflow-x-auto pb-0.5">
          <div className="flex min-w-full w-max items-center justify-between gap-4 text-[12px] sm:text-[12.5px] whitespace-nowrap">
            <span className="text-[var(--muted)] tabular-nums">{leftLabel}</span>
            <span className={`font-medium tabular-nums shrink-0 ${style.text}`}>
              {rightLabel}
            </span>
          </div>
        </div>
      )}

      <div
        className="flex h-2 w-full items-center gap-0.5 overflow-hidden rounded-full bg-slate-200/70 dark:bg-white/[0.06]"
        role="img"
        aria-label={`${leftCaption || 'Primary'}: ${Math.round(leftPct)}%, ${rightCaption || 'Secondary'}: ${Math.round(rightPct)}%`}
      >
        <div
          className="h-full rounded-l-full bg-slate-400/75 dark:bg-slate-400/55 transition-all duration-200"
          style={{ width: `${leftPct}%` }}
        />
        <div
          className={`h-full rounded-r-full transition-all duration-200 ${style.bar}`}
          style={{ width: `${rightPct}%` }}
        />
      </div>

      {(leftCaption || rightCaption) && (
        <div className="flex items-center justify-between gap-2 text-[11.5px]">
          <span className="text-[var(--muted)] truncate">{leftCaption}</span>
          <span className={`font-medium truncate ${style.text}`}>{rightCaption}</span>
        </div>
      )}
    </div>
  );
};

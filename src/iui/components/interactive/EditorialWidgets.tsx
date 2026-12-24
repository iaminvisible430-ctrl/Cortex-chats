import React from 'react';
import { Check, Minus } from 'lucide-react';
import { IUIIcon } from '../../icons/iconRegistry';

/* ---------------- HERO ---------------- */
export const HeroWidget: React.FC<{
  title: string;
  subtitle?: string;
  eyebrow?: string;
  icon?: string;
  headingFontFamily?: string;
  align?: 'left' | 'center';
  variant?: 'card' | 'minimal';
}> = ({ title, subtitle, eyebrow, icon, headingFontFamily, align = 'left', variant = 'minimal' }) => {
  if (variant === 'minimal' && !icon) {
    return (
      <div className={`space-y-1 text-[var(--foreground)] ${align === 'center' ? 'text-center' : ''}`}>
        <h3
          className="text-[24px] sm:text-[28px] font-bold leading-[1.15] tracking-tight text-[var(--foreground)]"
          style={headingFontFamily ? { fontFamily: headingFontFamily } : undefined}
        >
          {title}
        </h3>
        {eyebrow && (
          <div className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-[var(--muted)]">
            {eyebrow}
          </div>
        )}
        {subtitle && (
          <p className="pt-0.5 text-[13.5px] sm:text-[14px] leading-relaxed text-[var(--foreground)]/80">
            {subtitle}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-4 sm:px-5 sm:py-5 text-[var(--foreground)] ${
        align === 'center' ? 'text-center' : ''
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
        style={{ background: 'var(--accent)' }}
      />
      <div
        className={`flex items-start gap-3 ${align === 'center' ? 'flex-col items-center' : ''}`}
      >
        {icon && (
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--background)]/80"
            style={{ color: 'var(--accent)' }}
          >
            <IUIIcon name={icon} size={18} />
          </span>
        )}
        <div className="min-w-0 flex-1 space-y-1">
          {eyebrow && (
            <div
              className="text-[10.5px] font-semibold uppercase tracking-[0.08em]"
              style={{ color: 'var(--accent)' }}
            >
              {eyebrow}
            </div>
          )}
          <h3
            className="text-[20px] sm:text-[22px] font-bold leading-tight tracking-tight text-[var(--foreground)]"
            style={headingFontFamily ? { fontFamily: headingFontFamily } : undefined}
          >
            {title}
          </h3>
          {subtitle && (
            <p className="text-[13px] sm:text-[13.5px] leading-relaxed text-[var(--muted)]">
              {subtitle}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------------- QUOTE ---------------- */
export const QuoteWidget: React.FC<{
  text: string;
  author?: string;
  source?: string;
  headingFontFamily?: string;
}> = ({ text, author, source, headingFontFamily }) => (
  <blockquote
    className="relative rounded-lg border-l-[3px] border-y border-r border-y-[var(--border)] border-r-[var(--border)] bg-[var(--surface)] px-4 py-3 text-[var(--foreground)]"
    style={{ borderLeftColor: 'var(--accent)' }}
  >
    <div className="flex items-start gap-2.5">
      <IUIIcon name="quote" size={16} className="mt-0.5 text-[var(--muted)] opacity-70" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <p
          className="text-[14px] sm:text-[15px] italic leading-relaxed"
          style={{
            fontFamily: headingFontFamily || '"Newsreader", Georgia, serif',
          }}
        >
          {text}
        </p>
        {(author || source) && (
          <footer className="text-[11.5px] text-[var(--muted)]">
            {author && <span className="font-medium text-[var(--foreground)]">{author}</span>}
            {author && source && <span> · </span>}
            {source && <span>{source}</span>}
          </footer>
        )}
      </div>
    </div>
  </blockquote>
);

/* ---------------- TIMELINE ---------------- */
export interface TimelineItem {
  title: string;
  description?: string;
  time?: string;
  label?: string;
  icon?: string;
}

export const TimelineWidget: React.FC<{
  title?: string;
  items?: TimelineItem[];
  headingFontFamily?: string;
}> = ({ title, items = [], headingFontFamily }) => {
  const safeItems = Array.isArray(items)
    ? items.slice(0, 14).filter((it) => it && (it.title || it.description))
    : [];
  if (safeItems.length === 0) return null;

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 sm:p-4 text-[var(--foreground)]">
      {title && (
        <h4
          className="mb-3 text-[13px] font-semibold tracking-tight text-[var(--foreground)]"
          style={headingFontFamily ? { fontFamily: headingFontFamily } : undefined}
        >
          {title}
        </h4>
      )}
      <ol className="relative space-y-3 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-px before:bg-[var(--border)]">
        {safeItems.map((item, idx) => (
          <li key={idx} className="relative flex items-start gap-3">
            <span
              className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[10.5px] font-mono font-medium"
              style={{ color: 'var(--accent)' }}
            >
              {item.icon ? <IUIIcon name={item.icon} size={12} /> : idx + 1}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[12.5px] sm:text-[13px] font-medium leading-snug text-[var(--foreground)]">
                  {item.title}
                </span>
                {(item.time || item.label) && (
                  <span className="rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)]">
                    {item.time || item.label}
                  </span>
                )}
              </div>
              {item.description && (
                <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--muted)]">
                  {item.description}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
};

/* ---------------- COMPARISON ---------------- */
export interface ComparisonSide {
  title: string;
  badge?: string;
  icon?: string;
  points: string[];
  highlight?: boolean;
}

export const ComparisonWidget: React.FC<{
  title?: string;
  sides?: ComparisonSide[];
  headingFontFamily?: string;
}> = ({ title, sides = [], headingFontFamily }) => {
  const safeSides = Array.isArray(sides)
    ? sides.slice(0, 4).filter((s) => s && s.title && Array.isArray(s.points))
    : [];
  if (safeSides.length === 0) return null;

  const colsClass =
    safeSides.length === 1
      ? 'grid-cols-1'
      : safeSides.length === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : 'grid-cols-1 sm:grid-cols-2';

  return (
    <div className="space-y-2">
      {title && (
        <h4
          className="text-[13px] font-semibold tracking-tight text-[var(--foreground)]"
          style={headingFontFamily ? { fontFamily: headingFontFamily } : undefined}
        >
          {title}
        </h4>
      )}
      <div className={`grid ${colsClass} gap-2.5`}>
        {safeSides.map((side, idx) => (
          <div
            key={idx}
            className="rounded-xl border bg-[var(--surface)] p-3 text-[var(--foreground)] space-y-2"
            style={{
              borderColor: side.highlight ? 'var(--accent)' : 'var(--border)',
              borderWidth: side.highlight ? '1.5px' : '1px',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                {side.icon && (
                  <IUIIcon
                    name={side.icon}
                    size={14}
                    className={side.highlight ? '' : 'text-[var(--muted)]'}
                  />
                )}
                <h5
                  className="text-[13px] font-semibold truncate"
                  style={headingFontFamily ? { fontFamily: headingFontFamily } : undefined}
                >
                  {side.title}
                </h5>
              </div>
              {side.badge && (
                <span
                  className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium"
                  style={
                    side.highlight
                      ? { background: 'var(--accent)', color: 'var(--accent-fg, #fff)' }
                      : {
                          background: 'var(--background)',
                          border: '1px solid var(--border)',
                          color: 'var(--muted)',
                        }
                  }
                >
                  {side.badge}
                </span>
              )}
            </div>
            <ul className="space-y-1.5">
              {side.points.slice(0, 8).map((pt, pIdx) => {
                const isCon = pt.startsWith('- ') || pt.startsWith('✗ ');
                const cleanPt = pt.replace(/^([+-✓✗])\s*/, '');
                return (
                  <li
                    key={pIdx}
                    className="flex items-start gap-1.5 text-[12px] leading-snug text-[var(--foreground)]/90"
                  >
                    {isCon ? (
                      <Minus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
                    ) : (
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        style={{ color: 'var(--accent)' }}
                      />
                    )}
                    <span>{cleanPt}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};

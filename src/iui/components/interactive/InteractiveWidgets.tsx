import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { IUIIcon } from '../../icons/iconRegistry';

const AnimatedStatValue: React.FC<{ value: string | number }> = ({ value }) => {
  const raw = String(value);
  const match = raw.match(/^([^0-9-]*)(-?\d+(?:\.\d+)?)(.*)$/);
  const [display, setDisplay] = useState<string>(raw);
  const animatedRef = useRef<string>('');

  useEffect(() => {
    if (!match || animatedRef.current === raw) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(raw);
      return;
    }
    animatedRef.current = raw;
    const prefix = match[1] || '';
    const targetNum = parseFloat(match[2]);
    const suffix = match[3] || '';
    const decimals = (match[2].split('.')[1] || '').length;
    if (!Number.isFinite(targetNum) || Math.abs(targetNum) === 0 || Math.abs(targetNum) > 1e9) {
      setDisplay(raw);
      return;
    }

    const duration = 680;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const curr = targetNum * eased;
      const formatted = decimals > 0 ? curr.toFixed(decimals) : String(Math.round(curr));
      setDisplay(`${prefix}${formatted}${suffix}`);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDisplay(raw);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [raw]);

  return <>{display}</>;
};

/* ---------------- STAT / KPI ---------------- */
export const StatWidget: React.FC<{
  label?: string;
  title?: string;
  value: string | number;
  delta?: string;
  subtitle?: string;
  icon?: string;
  variant?: 'hero' | 'compact' | 'inline';
  color?: 'default' | 'green' | 'emerald' | 'blue' | 'amber' | 'rose';
}> = ({ label, title, value, delta, subtitle, icon, variant, color = 'default' }) => {
  const toneColorClass =
    color === 'green' || color === 'emerald'
      ? 'text-emerald-600 dark:text-[#4ADE80]'
      : color === 'blue'
      ? 'text-sky-600 dark:text-[#38BDF8]'
      : color === 'amber'
      ? 'text-amber-600 dark:text-[#FBBF24]'
      : color === 'rose'
      ? 'text-rose-600 dark:text-[#FB7185]'
      : 'text-[var(--foreground)]';

  if (variant === 'inline') {
    return (
      <div className="min-w-0 max-w-full space-y-1 py-0.5 text-[var(--foreground)]">
        {(label || title) && (
          <div className="text-[12.5px] font-normal text-[var(--muted)] leading-snug">
            {label || title}
          </div>
        )}
        <div className="w-full max-w-full overflow-x-auto pb-1">
          <div className="inline-flex items-baseline gap-2.5 whitespace-nowrap">
            <span
              className={`text-[26px] sm:text-[30px] font-semibold tracking-tight tabular-nums leading-none ${toneColorClass}`}
            >
              {value}
            </span>
            {delta && (
              <span className="rounded-full bg-[var(--surface-secondary)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--foreground)] shrink-0">
                {delta}
              </span>
            )}
          </div>
        </div>
        {subtitle && (
          <p className="text-[11.5px] text-[var(--muted)] leading-snug">{subtitle}</p>
        )}
      </div>
    );
  }

  const isHero = variant === 'hero' || (!delta && !icon && variant !== 'compact');
  if (isHero) {
    return (
      <div className="min-w-0 max-w-full flex flex-col justify-between rounded-2xl border border-[var(--border)]/60 bg-[var(--surface)] px-4 py-4 text-[var(--foreground)] min-h-[104px] transition-transform duration-200 hover:-translate-y-0.5">
        <div className="w-full max-w-full overflow-x-auto pb-0.5">
          <span className={`inline-block whitespace-nowrap text-[28px] sm:text-[32px] font-semibold tracking-tight tabular-nums leading-none ${toneColorClass}`}>
            <AnimatedStatValue value={value} />
          </span>
        </div>
        <div className="mt-3 space-y-0.5">
          <span className="block text-[13.5px] sm:text-[14px] font-medium leading-snug text-[var(--foreground)]/92">
            {label || title || 'Metric'}
          </span>
          {subtitle && (
            <p className="text-[11.5px] text-[var(--muted)] leading-snug">{subtitle}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-0 max-w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 text-[var(--foreground)]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11.5px] font-medium text-[var(--muted)] truncate">
          {label || title || 'Metric'}
        </span>
        {icon && (
          <span style={{ color: 'var(--accent)' }} className="shrink-0 opacity-85">
            <IUIIcon name={icon} size={15} />
          </span>
        )}
      </div>
      <div className="mt-1.5 w-full max-w-full overflow-x-auto pb-0.5">
        <div className="inline-flex items-baseline gap-2 whitespace-nowrap">
          <span className={`font-mono text-[20px] sm:text-[22px] font-semibold tracking-tight tabular-nums leading-none ${toneColorClass}`}>
            {value}
          </span>
          {delta && (
            <span className="rounded-full bg-[var(--surface-secondary)] px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-[var(--foreground)] shrink-0">
              {delta}
            </span>
          )}
        </div>
      </div>
      {subtitle && <p className="mt-1 text-[11px] text-[var(--muted)] leading-snug">{subtitle}</p>}
    </div>
  );
};

/* ---------------- QUIZ ---------------- */
export interface QuizQuestion {
  question: string;
  options: string[];
  answer: number;
  explanation?: string;
}

export const QuizWidget: React.FC<{
  title?: string;
  questions?: QuizQuestion[];
}> = ({ title = 'Quick Check', questions = [] }) => {
  const safeQs = useMemoQuestions(questions);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  if (safeQs.length === 0) return null;

  const q = safeQs[idx];
  const answered = selected !== null;
  const pct = Math.round(((idx + (answered ? 1 : 0)) / safeQs.length) * 100);

  const pick = (optIdx: number) => {
    if (answered) return;
    setSelected(optIdx);
    if (optIdx === q.answer) setScore((s) => s + 1);
  };

  const next = () => {
    if (idx + 1 >= safeQs.length) setFinished(true);
    else {
      setIdx((i) => i + 1);
      setSelected(null);
    }
  };

  const restart = () => {
    setIdx(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
  };

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] overflow-hidden text-[var(--foreground)]">
      <div className="border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2 space-y-1.5">
        <div className="flex items-center justify-between text-[12px]">
          <span className="flex items-center gap-1.5 font-medium">
            <IUIIcon name="help" size={14} />
            <span>{title}</span>
          </span>
          <span className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
            {finished ? `${score}/${safeQs.length}` : `${idx + 1}/${safeQs.length}`}
          </span>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--surface-secondary)]">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-200"
            style={{ width: `${finished ? 100 : pct}%` }}
          />
        </div>
      </div>

      <div className="p-3">
        {finished ? (
          <div className="space-y-2.5 text-center py-1">
            <div className="font-mono text-[22px] font-medium tabular-nums">
              {score} / {safeQs.length}
            </div>
            <p className="text-[12px] text-[var(--muted)]">
              {score === safeQs.length
                ? 'All answers correct.'
                : 'Completed. Try again to improve your score.'}
            </p>
            <button
              type="button"
              onClick={restart}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--accent)] bg-[var(--accent)] px-3 py-1.5 text-[12px] font-medium text-[var(--background)] cursor-pointer active:scale-[0.98]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restart</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <p className="text-[12.5px] sm:text-[13px] font-medium leading-snug">{q.question}</p>
            <div className="space-y-1.5">
              {q.options.map((opt, oIdx) => {
                const isPicked = selected === oIdx;
                const isCorrect = oIdx === q.answer;
                let cls = 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-secondary)]';
                if (answered && isCorrect) {
                  cls = 'border-[var(--accent)] bg-[var(--accent)] text-[var(--background)]';
                } else if (answered && isPicked && !isCorrect) {
                  cls = 'border-[var(--border)] bg-[var(--surface-secondary)] opacity-70 line-through';
                }
                return (
                  <button
                    key={oIdx}
                    type="button"
                    onClick={() => pick(oIdx)}
                    className={`flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-[12px] transition-all cursor-pointer active:scale-[0.99] ${cls}`}
                  >
                    <span>{opt}</span>
                    {answered && isCorrect && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                    {answered && isPicked && !isCorrect && <XCircle className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {answered && (
              <div className="space-y-2 pt-1 border-t border-[var(--border)]">
                {q.explanation && (
                  <p className="text-[11.5px] leading-snug text-[var(--muted)]">{q.explanation}</p>
                )}
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={next}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--accent)] bg-[var(--accent)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--background)] cursor-pointer active:scale-[0.98]"
                  >
                    <span>{idx + 1 >= safeQs.length ? 'See Score' : 'Next'}</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

function useMemoQuestions(raw: QuizQuestion[]): QuizQuestion[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 12)
    .filter((q) => q && typeof q.question === 'string' && Array.isArray(q.options) && q.options.length > 0)
    .map((q) => ({
      question: String(q.question),
      options: q.options.slice(0, 6).map(String),
      answer:
        typeof q.answer === 'number' && q.answer >= 0 && q.answer < q.options.length ? q.answer : 0,
      explanation: typeof q.explanation === 'string' ? q.explanation : undefined,
    }));
}

/* ---------------- FLASHCARD ---------------- */
export const FlashcardWidget: React.FC<{
  title?: string;
  cards?: Array<{ front: string; back: string }>;
}> = ({ title = 'Flashcards', cards = [] }) => {
  const safeCards = Array.isArray(cards)
    ? cards.slice(0, 20).filter((c) => c && c.front && c.back)
    : [];
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  if (safeCards.length === 0) return null;
  const card = safeCards[idx];

  const move = (dir: number) => {
    setFlipped(false);
    setIdx((prev) => (prev + dir + safeCards.length) % safeCards.length);
  };

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] p-2.5 sm:p-3 space-y-2 text-[var(--foreground)]">
      <div className="flex items-center justify-between text-[11.5px] text-[var(--muted)]">
        <span className="flex items-center gap-1.5 font-medium text-[var(--foreground)]">
          <IUIIcon name="layers" size={14} />
          <span>{title}</span>
        </span>
        <span className="font-mono tabular-nums">
          {idx + 1} / {safeCards.length}
        </span>
      </div>

      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        className="flex min-h-[86px] w-full flex-col items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-4 text-center transition-colors hover:bg-[var(--surface-secondary)] cursor-pointer active:scale-[0.99]"
      >
        <span className="mb-1 text-[10px] uppercase tracking-wider text-[var(--muted)]">
          {flipped ? 'Answer' : 'Prompt · Tap to flip'}
        </span>
        <span className="text-[13px] font-medium leading-snug">
          {flipped ? card.back : card.front}
        </span>
      </button>

      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => move(-1)}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11.5px] cursor-pointer hover:bg-[var(--surface-secondary)]"
        >
          <ArrowLeft className="h-3 w-3" />
          <span>Prev</span>
        </button>
        <button
          type="button"
          onClick={() => move(1)}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--accent)] bg-[var(--accent)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--background)] cursor-pointer hover:opacity-90"
        >
          <span>Next</span>
          <ArrowRight className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
};

/* ---------------- INTERACTIVE STEPS / STEPPER ---------------- */
export const StepsWidget: React.FC<{
  title?: string;
  steps?: Array<{ title: string; description?: string; icon?: string }>;
}> = ({ title, steps = [] }) => {
  const safeSteps = Array.isArray(steps)
    ? steps.slice(0, 12).filter((s) => s && s.title)
    : [];
  const [active, setActive] = useState(0);

  if (safeSteps.length === 0) return null;
  const current = safeSteps[active];
  const pct = Math.round(((active + 1) / safeSteps.length) * 100);

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--background)] overflow-hidden text-[var(--foreground)]">
      <div className="border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2 space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-[12px]">
          <span className="font-medium truncate">{title || 'Walkthrough'}</span>
          <span className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
            Step {active + 1}/{safeSteps.length}
          </span>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--surface-secondary)]">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="p-3 space-y-2.5">
        <div className="flex items-start gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] font-mono text-[11px] font-medium">
            {current.icon ? <IUIIcon name={current.icon} size={13} /> : active + 1}
          </span>
          <div className="min-w-0 flex-1">
            <h4 className="text-[13px] font-medium leading-snug">{current.title}</h4>
            {current.description && (
              <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--muted)]">
                {current.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between pt-1.5 border-t border-[var(--border)]">
          <button
            type="button"
            disabled={active === 0}
            onClick={() => setActive((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11.5px] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-1">
            {safeSteps.map((_s, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Go to step ${idx + 1}`}
                onClick={() => setActive(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === active ? 'w-4 bg-[var(--accent)]' : 'w-1.5 bg-[var(--border)] hover:bg-[var(--muted)]'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            disabled={active >= safeSteps.length - 1}
            onClick={() => setActive((i) => Math.min(safeSteps.length - 1, i + 1))}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--accent)] bg-[var(--accent)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--background)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span>Next</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- ACCORDION ---------------- */
export const AccordionWidget: React.FC<{
  items?: Array<{ title: string; content: string; icon?: string }>;
}> = ({ items = [] }) => {
  const safeItems = Array.isArray(items)
    ? items.slice(0, 12).filter((it) => it && it.title)
    : [];
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  if (safeItems.length === 0) return null;

  return (
    <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--background)] overflow-hidden text-[var(--foreground)]">
      {safeItems.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={idx}>
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[12.5px] font-medium hover:bg-[var(--surface)] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-1.5 min-w-0">
                {item.icon && <IUIIcon name={item.icon} size={14} className="text-[var(--muted)]" />}
                <span className="truncate">{item.title}</span>
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 text-[var(--muted)] transition-transform duration-150 ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="border-t border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[12px] leading-relaxed text-[var(--foreground)]/85">
                {item.content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

/* ---------------- ACTION BAR (FOLLOW-UP CHIPS) ---------------- */
export const ActionBarWidget: React.FC<{
  items?: Array<{ label: string; prompt?: string; icon?: string }>;
  onSendPrompt?: (prompt: string) => void;
}> = ({ items = [], onSendPrompt }) => {
  const safeItems = Array.isArray(items)
    ? items.slice(0, 6).filter((it) => it && it.label)
    : [];
  if (safeItems.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 pt-1">
      {safeItems.map((item, idx) => (
        <button
          key={idx}
          type="button"
          onClick={() => {
            if (onSendPrompt) onSendPrompt(item.prompt || item.label);
          }}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 px-3 py-1.5 text-[12.5px] font-medium text-[var(--foreground)] hover:bg-[var(--surface-secondary)] hover:border-[var(--foreground)]/25 transition-all cursor-pointer active:scale-[0.98]"
        >
          <IUIIcon name={item.icon || 'arrow-right'} size={14} className="text-[var(--muted)]" />
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  );
};

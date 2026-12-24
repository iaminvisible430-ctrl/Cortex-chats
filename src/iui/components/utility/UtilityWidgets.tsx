import React, { useEffect, useState } from 'react';
import { Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { evaluateExpression } from '../../runtime/capabilities/expressionEngine';

interface CalculatorWidgetProps {
  mode?: 'standard' | 'percentage' | 'scientific';
  title?: string;
  precision?: number;
  initialA?: number;
  initialB?: number;
}

export const CalculatorWidget: React.FC<CalculatorWidgetProps> = ({
  mode = 'standard',
  title,
  precision = 2,
  initialA = 250,
  initialB = 15,
}) => {
  const [activeMode, setActiveMode] = useState<'standard' | 'percentage'>(
    mode === 'percentage' ? 'percentage' : 'standard'
  );
  const [display, setDisplay] = useState('0');
  const [expr, setExpr] = useState('');
  const [history, setHistory] = useState<string[]>([]);

  const [pctValue, setPctValue] = useState(String(initialB));
  const [pctBase, setPctBase] = useState(String(initialA));

  const appendKey = (key: string) => {
    setExpr((prev) => {
      if (key === 'C') {
        setDisplay('0');
        return '';
      }
      if (key === 'BS') {
        const next = prev.slice(0, -1);
        setDisplay(next || '0');
        return next;
      }
      const next = prev === '0' && /\d/.test(key) ? key : prev + key;
      setDisplay(next);
      return next;
    });
  };

  const evaluate = () => {
    if (!expr.trim()) return;
    const sanitized = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
    const result = evaluateExpression(sanitized, {});
    const numeric = Number(result);
    const formatted = Number.isFinite(numeric)
      ? Math.abs(numeric % 1) < 1e-10
        ? String(Math.round(numeric))
        : String(Number(numeric.toFixed(Math.min(8, Math.max(0, precision)))))
      : String(result);
    setHistory((prev) => [`${expr} = ${formatted}`, ...prev.slice(0, 2)]);
    setDisplay(formatted);
    setExpr(formatted);
  };

  const baseNum = Number(pctBase) || 0;
  const pctNum = Number(pctValue) || 0;
  const partOfBase = (pctNum / 100) * baseNum;
  const increased = baseNum + partOfBase;
  const decreased = baseNum - partOfBase;

  const keys = [
    ['C', '(', ')', '÷'],
    ['7', '8', '9', '×'],
    ['4', '5', '6', '−'],
    ['1', '2', '3', '+'],
    ['0', '.', 'BS', '='],
  ];

  return (
    <div className="w-full max-w-full sm:max-w-[276px] rounded-lg border border-[var(--border)] bg-[var(--background)] p-2.5 sm:p-3 text-[var(--foreground)]">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h4 className="text-[12.5px] font-medium text-[var(--foreground)] truncate">
          {title || 'Calculator'}
        </h4>
        <div className="inline-flex shrink-0 rounded border border-[var(--border)] bg-[var(--surface)] p-0.5 text-[10.5px]">
          <button
            type="button"
            onClick={() => setActiveMode('standard')}
            className={`rounded-sm px-1.5 py-0.5 cursor-pointer transition-colors ${
              activeMode === 'standard'
                ? 'bg-[var(--background)] text-[var(--foreground)]'
                : 'text-[var(--muted)] hover:text-[var(--foreground)]'
            }`}
          >
            Std
          </button>
          <button
            type="button"
            onClick={() => setActiveMode('percentage')}
            className={`rounded-sm px-1.5 py-0.5 cursor-pointer transition-colors ${
              activeMode === 'percentage'
                ? 'bg-[var(--background)] text-[var(--foreground)]'
                : 'text-[var(--muted)] hover:text-[var(--foreground)]'
            }`}
          >
            %
          </button>
        </div>
      </div>

      {activeMode === 'percentage' ? (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-0.5">
              <span className="text-[10.5px] text-[var(--muted)]">Percent (%)</span>
              <input
                type="number"
                value={pctValue}
                onChange={(e) => setPctValue(e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 font-mono text-[12.5px] text-[var(--foreground)] outline-none focus:border-[var(--accent)]"
              />
            </label>
            <label className="flex flex-col gap-0.5">
              <span className="text-[10.5px] text-[var(--muted)]">Of value</span>
              <input
                type="number"
                value={pctBase}
                onChange={(e) => setPctBase(e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 font-mono text-[12.5px] text-[var(--foreground)] outline-none focus:border-[var(--accent)]"
              />
            </label>
          </div>

          <div className="space-y-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-[11.5px]">
            <div className="flex items-center justify-between">
              <span className="text-[var(--muted)]">
                {pctNum}% of {baseNum}
              </span>
              <span className="font-mono font-semibold text-[var(--foreground)]">
                {partOfBase.toFixed(precision)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--muted)]">+{pctNum}%</span>
              <span className="font-mono text-[var(--foreground)]">
                {increased.toFixed(precision)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--muted)]">−{pctNum}%</span>
              <span className="font-mono text-[var(--foreground)]">
                {decreased.toFixed(precision)}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="mb-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-right">
            {history.length > 0 && (
              <div className="truncate font-mono text-[10px] text-[var(--muted)]">
                {history[0]}
              </div>
            )}
            <div
              role="status"
              aria-live="polite"
              className="truncate font-mono text-[18px] font-medium tracking-tight text-[var(--foreground)]"
            >
              {display}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {keys.flat().map((k) => {
              const isOp = ['÷', '×', '−', '+'].includes(k);
              const isEq = k === '=';
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => (isEq ? evaluate() : appendKey(k))}
                  aria-label={k === 'BS' ? 'Backspace' : k === 'C' ? 'Clear' : k}
                  className={`h-8.5 rounded-md border font-mono text-[12.5px] font-medium transition-colors cursor-pointer ${
                    isEq
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--background)] hover:opacity-90'
                      : isOp
                      ? 'border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--foreground)] hover:opacity-85'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-secondary)]'
                  }`}
                >
                  {k === 'BS' ? '⌫' : k}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

interface TimerWidgetProps {
  mode?: 'countdown' | 'stopwatch';
  seconds?: number;
  title?: string;
}

export const TimerWidget: React.FC<TimerWidgetProps> = ({
  mode = 'countdown',
  seconds = 300,
  title,
}) => {
  const initialSec = Math.max(0, Math.min(86400, Number(seconds) || 300));
  const [elapsed, setElapsed] = useState(mode === 'countdown' ? initialSec : 0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsed((prev) => {
        if (mode === 'countdown') {
          if (prev <= 1) {
            setRunning(false);
            return 0;
          }
          return prev - 1;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode]);

  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  const hrs = Math.floor(mins / 60);
  const formatted =
    hrs > 0
      ? `${String(hrs).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const progress =
    mode === 'countdown' && initialSec > 0
      ? Math.max(0, Math.min(100, ((initialSec - elapsed) / initialSec) * 100))
      : 0;

  return (
    <div className="w-full max-w-full sm:max-w-[244px] rounded-lg border border-[var(--border)] bg-[var(--background)] p-2.5 sm:p-3 text-[var(--foreground)]">
      <div className="flex items-center justify-between text-[11px] text-[var(--muted)]">
        <span className="font-medium text-[var(--foreground)] truncate">
          {title || (mode === 'countdown' ? 'Timer' : 'Stopwatch')}
        </span>
        <span className="uppercase tracking-wider text-[10px]">{mode}</span>
      </div>

      <div className="my-2 text-center font-mono text-[24px] sm:text-[26px] font-medium tracking-tight text-[var(--foreground)]">
        {formatted}
      </div>

      {mode === 'countdown' && (
        <div className="mb-2.5 h-1 w-full overflow-hidden rounded-full bg-[var(--surface-secondary)]">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      <div className="flex items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--accent)] bg-[var(--accent)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--background)] cursor-pointer hover:opacity-90"
        >
          {running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          <span>{running ? 'Pause' : 'Start'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setElapsed(mode === 'countdown' ? initialSec : 0);
          }}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11.5px] text-[var(--foreground)] cursor-pointer hover:bg-[var(--surface-secondary)]"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
};

interface CounterWidgetProps {
  title?: string;
  initial?: number;
  step?: number;
  min?: number;
  max?: number;
}

export const CounterWidget: React.FC<CounterWidgetProps> = ({
  title = 'Counter',
  initial = 0,
  step = 1,
  min,
  max,
}) => {
  const [count, setCount] = useState(Number(initial) || 0);
  const delta = Number(step) || 1;

  const update = (next: number) => {
    let clamped = next;
    if (typeof min === 'number') clamped = Math.max(min, clamped);
    if (typeof max === 'number') clamped = Math.min(max, clamped);
    setCount(clamped);
  };

  return (
    <div className="flex w-full sm:inline-flex sm:w-auto sm:min-w-[200px] items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-[var(--foreground)]">
      <div>
        <div className="text-[11px] text-[var(--muted)]">{title}</div>
        <div className="font-mono text-[18px] font-medium leading-tight text-[var(--foreground)]">
          {count}
        </div>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Decrease"
          onClick={() => update(count - delta)}
          className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-secondary)] cursor-pointer"
        >
          <Minus className="h-3 w-3" />
        </button>
        <button
          type="button"
          aria-label="Increase"
          onClick={() => update(count + delta)}
          className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--accent)] bg-[var(--accent)] text-[var(--background)] hover:opacity-90 cursor-pointer"
        >
          <Plus className="h-3 w-3" />
        </button>
        <button
          type="button"
          aria-label="Reset counter"
          onClick={() => setCount(Number(initial) || 0)}
          className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
};

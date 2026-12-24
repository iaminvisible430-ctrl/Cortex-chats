import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { IUIAction } from '../../core/protocol/types';
import { evaluateExpression, interpolateTemplate } from '../capabilities/expressionEngine';
import { sanitizeStateKey } from '../../security/securityBoundary';

interface IUIRuntimeContextValue {
  state: Record<string, any>;
  setValue: (key: string, value: any) => void;
  dispatchActions: (actions: IUIAction[] | undefined, eventValue?: any) => void;
  sendPrompt?: (prompt: string) => void;
  statusMessage: string | null;
}

const IUIRuntimeContext = createContext<IUIRuntimeContextValue | null>(null);

export const useIUIRuntime = (): IUIRuntimeContextValue => {
  const ctx = useContext(IUIRuntimeContext);
  if (!ctx) {
    throw new Error('useIUIRuntime must be used within IUIRuntimeProvider');
  }
  return ctx;
};

interface IUIRuntimeProviderProps {
  initialState: Record<string, any>;
  onSendPrompt?: (prompt: string) => void;
  children: React.ReactNode;
}

/**
 * Isolated per-component/per-envelope JavaScript runtime state container.
 * Holds local state, handles declarative actions safely, and never touches host secrets/DOM.
 */
export const IUIRuntimeProvider: React.FC<IUIRuntimeProviderProps> = ({
  initialState,
  onSendPrompt,
  children,
}) => {
  const initialRef = useRef<Record<string, any>>({ ...initialState });
  const [state, setState] = useState<Record<string, any>>(() => ({ ...initialState }));
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const statusTimerRef = useRef<number | null>(null);

  const flashStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    if (statusTimerRef.current) window.clearTimeout(statusTimerRef.current);
    statusTimerRef.current = window.setTimeout(() => setStatusMessage(null), 2400);
  }, []);

  const setValue = useCallback((key: string, value: any) => {
    const safeKey = sanitizeStateKey(key);
    if (!safeKey) return;
    setState((prev) => ({ ...prev, [safeKey]: value }));
  }, []);

  const dispatchActions = useCallback(
    (actions: IUIAction[] | undefined, eventValue?: any) => {
      if (!actions || actions.length === 0) return;

      const promptsToSend: string[] = [];

      setState((prev) => {
        const next = { ...prev };

        for (const action of actions) {
          const target = action.target ? sanitizeStateKey(action.target) : null;

          switch (action.type) {
            case 'setState': {
              if (!target) break;
              if (action.expression) {
                next[target] = evaluateExpression(action.expression, { ...next, value: eventValue });
              } else if (action.value !== undefined) {
                next[target] =
                  typeof action.value === 'string'
                    ? interpolateTemplate(action.value, { ...next, value: eventValue })
                    : action.value;
              } else {
                next[target] = eventValue;
              }
              break;
            }
            case 'toggleState': {
              if (!target) break;
              next[target] = !Boolean(next[target]);
              break;
            }
            case 'increment': {
              if (!target) break;
              const step = typeof action.step === 'number' ? action.step : 1;
              next[target] = (Number(next[target]) || 0) + step;
              break;
            }
            case 'decrement': {
              if (!target) break;
              const step = typeof action.step === 'number' ? action.step : 1;
              next[target] = (Number(next[target]) || 0) - step;
              break;
            }
            case 'resetState': {
              if (target) {
                next[target] = initialRef.current[target];
              } else {
                Object.keys(next).forEach((k) => delete next[k]);
                Object.assign(next, initialRef.current);
              }
              break;
            }
            case 'compute': {
              if (target && action.expression) {
                next[target] = evaluateExpression(action.expression, next);
              }
              break;
            }
            case 'appendItem': {
              if (!target) break;
              const list = Array.isArray(next[target]) ? [...next[target]] : [];
              const val = action.value !== undefined ? action.value : eventValue;
              if (val !== undefined && val !== '' && list.length < 100) {
                list.push(typeof val === 'string' ? interpolateTemplate(val, next) : val);
              }
              next[target] = list;
              break;
            }
            case 'removeItem': {
              if (!target) break;
              const list = Array.isArray(next[target]) ? [...next[target]] : [];
              const idx = typeof action.value === 'number' ? action.value : list.length - 1;
              if (idx >= 0 && idx < list.length) {
                list.splice(idx, 1);
              }
              next[target] = list;
              break;
            }
            case 'copyText': {
              const textToCopy = action.expression
                ? String(evaluateExpression(action.expression, next))
                : action.value !== undefined
                ? interpolateTemplate(String(action.value), next)
                : '';
              if (textToCopy && navigator.clipboard) {
                navigator.clipboard.writeText(textToCopy).catch(() => {});
                flashStatus(action.message || 'Copied');
              }
              break;
            }
            case 'submitForm': {
              flashStatus(action.message || 'Submitted');
              break;
            }
            case 'sendPrompt': {
              const rawPrompt = action.prompt || (typeof action.value === 'string' ? action.value : '');
              const interpolated = rawPrompt ? interpolateTemplate(rawPrompt, next).trim() : '';
              if (interpolated) promptsToSend.push(interpolated);
              break;
            }
            default:
              break;
          }
        }

        return next;
      });

      if (promptsToSend.length > 0 && onSendPrompt) {
        onSendPrompt(promptsToSend[0]);
      }
    },
    [flashStatus, onSendPrompt]
  );

  const value = useMemo(
    () => ({ state, setValue, dispatchActions, sendPrompt: onSendPrompt, statusMessage }),
    [state, setValue, dispatchActions, onSendPrompt, statusMessage]
  );

  return (
    <IUIRuntimeContext.Provider value={value}>
      {children}
      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-secondary)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--foreground)]"
        >
          {statusMessage}
        </div>
      )}
    </IUIRuntimeContext.Provider>
  );
};

interface ErrorBoundaryState {
  hasError: boolean;
}

export class IUIComponentErrorBoundary extends React.Component<
  { name?: string; children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    // Failure isolated strictly to this component
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[12.5px] text-[var(--muted)]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.65} />
          <span>Unable to render {this.props.name || 'component'}.</span>
        </div>
      );
    }
    return this.props.children;
  }
}

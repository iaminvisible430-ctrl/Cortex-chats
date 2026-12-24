/**
 * Level 2 Restricted Expression Engine for the Intelligent UI Runtime.
 * Zero eval(), zero new Function(), zero prototype chain access.
 * Supports arithmetic, comparisons, logical ops, ternary, safe math functions, and state lookups.
 */

type TokenType =
  | 'number'
  | 'string'
  | 'boolean'
  | 'ident'
  | 'op'
  | 'paren'
  | 'comma'
  | 'question'
  | 'colon'
  | 'eof';

interface Token {
  type: TokenType;
  value: string;
}

const SAFE_FUNCTIONS: Record<string, (...args: number[]) => number> = {
  abs: Math.abs,
  round: (x: number, d = 0) => {
    const f = Math.pow(10, Math.min(8, Math.max(0, Math.floor(d))));
    return Math.round(x * f) / f;
  },
  floor: Math.floor,
  ceil: Math.ceil,
  sqrt: Math.sqrt,
  pow: Math.pow,
  min: Math.min,
  max: Math.max,
  clamp: (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x)),
  pct: (part: number, total: number) => (total === 0 ? 0 : (part / total) * 100),
  log: Math.log,
  log10: Math.log10,
  exp: Math.exp,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
};

const SAFE_FORMATTERS: Record<string, (...args: any[]) => string> = {
  fmt: (v: any, decimals = 0) => {
    const n = Number(v);
    if (Number.isNaN(n)) return '0';
    if (!Number.isFinite(n)) return n < 0 ? '-∞' : '∞';
    const d = Math.max(0, Math.min(4, Math.floor(Number(decimals) || 0)));
    if (Math.abs(n) >= 1e15) {
      return n.toExponential(Math.max(2, d));
    }
    return n.toLocaleString('en-US', {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    });
  },
  currency: (v: any, decimals = 0) => {
    const n = Number(v);
    if (Number.isNaN(n)) return '$0';
    if (!Number.isFinite(n)) return n < 0 ? '-$∞' : '$∞';
    const sign = n < 0 ? '-' : '';
    const abs = Math.abs(n);
    const d = Math.max(0, Math.min(2, Math.floor(Number(decimals) || 0)));
    if (abs >= 1e15) {
      return `${sign}$${abs.toExponential(2)}`;
    }
    return `${sign}$${abs.toLocaleString('en-US', {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    })}`;
  },
  compact: (v: any) => {
    const n = Number(v);
    if (Number.isNaN(n)) return '0';
    if (!Number.isFinite(n)) return n < 0 ? '-∞' : '∞';
    const abs = Math.abs(n);
    if (abs >= 1e15) return n.toExponential(2);
    if (abs >= 1e12) return `${Number((n / 1e12).toFixed(1))}T`;
    if (abs >= 1e9) return `${Number((n / 1e9).toFixed(1))}B`;
    if (abs >= 1e6) return `${Number((n / 1e6).toFixed(1))}M`;
    if (abs >= 1e3) return `${Math.round(n / 1e3)}k`;
    return String(Math.round(n));
  },
  compactCurrency: (v: any) => {
    const n = Number(v);
    if (Number.isNaN(n)) return '$0';
    if (!Number.isFinite(n)) return n < 0 ? '-$∞' : '$∞';
    const sign = n < 0 ? '-' : '';
    const abs = Math.abs(n);
    if (abs >= 1e15) return `${sign}$${abs.toExponential(2)}`;
    if (abs >= 1e12) return `${sign}$${Number((abs / 1e12).toFixed(1))}T`;
    if (abs >= 1e9) return `${sign}$${Number((abs / 1e9).toFixed(1))}B`;
    if (abs >= 1e6) return `${sign}$${Number((abs / 1e6).toFixed(1))}M`;
    if (abs >= 1e3) return `${sign}$${Math.round(abs / 1e3)}k`;
    return `${sign}$${Math.round(abs)}`;
  },
};

const SAFE_CONSTANTS: Record<string, number> = {
  PI: Math.PI,
  pi: Math.PI,
  E: Math.E,
};

const FORBIDDEN_IDENTS = new Set([
  'window',
  'document',
  'globalThis',
  'process',
  'fetch',
  'eval',
  'Function',
  'constructor',
  'prototype',
  '__proto__',
  'localStorage',
  'sessionStorage',
  'cookie',
]);

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const len = expr.length;

  while (i < len) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Numbers
    if (/\d/.test(ch) || (ch === '.' && /\d/.test(expr[i + 1] || ''))) {
      let num = '';
      while (i < len && /[\d.]/.test(expr[i])) {
        num += expr[i++];
      }
      tokens.push({ type: 'number', value: num });
      continue;
    }

    // Quoted strings (including curly/smart quotes occasionally emitted by models)
    if (ch === '"' || ch === "'" || ch === '“' || ch === '”' || ch === '‘' || ch === '’') {
      const closeSet =
        ch === '"' || ch === '“' || ch === '”'
          ? new Set(['"', '“', '”'])
          : new Set(["'", '‘', '’']);
      i++;
      let str = '';
      while (i < len && !closeSet.has(expr[i])) {
        if (expr[i] === '\\' && i + 1 < len) {
          i++;
          str += expr[i++];
        } else {
          str += expr[i++];
        }
      }
      if (i < len) i++;
      tokens.push({ type: 'string', value: str });
      continue;
    }

    // Multi-char operators
    const two = expr.slice(i, i + 2);
    const three = expr.slice(i, i + 3);
    if (three === '===' || three === '!==') {
      tokens.push({ type: 'op', value: three === '===' ? '==' : '!=' });
      i += 3;
      continue;
    }
    if (['==', '!=', '<=', '>=', '&&', '||'].includes(two)) {
      tokens.push({ type: 'op', value: two });
      i += 2;
      continue;
    }

    // Single-char tokens
    if ('+-*/%^<>!'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma', value: ch });
      i++;
      continue;
    }
    if (ch === '?') {
      tokens.push({ type: 'question', value: ch });
      i++;
      continue;
    }
    if (ch === ':') {
      tokens.push({ type: 'colon', value: ch });
      i++;
      continue;
    }

    // Identifiers
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < len && /[a-zA-Z0-9_]/.test(expr[i])) {
        id += expr[i++];
      }
      if (id === 'true' || id === 'false') {
        tokens.push({ type: 'boolean', value: id });
      } else {
        tokens.push({ type: 'ident', value: id });
      }
      continue;
    }

    // Unknown char — stop safely
    i++;
  }

  tokens.push({ type: 'eof', value: '' });
  return tokens;
}

export function evaluateExpression(
  expression: string,
  state: Record<string, any>
): string | number | boolean {
  if (typeof expression !== 'string') return '';
  const trimmed = expression.trim();
  if (!trimmed || trimmed.length > 4000) return '';

  const tokens = tokenize(trimmed);
  let pos = 0;
  let steps = 0;

  const peek = () => tokens[pos] || { type: 'eof', value: '' };
  const consume = () => tokens[pos++] || { type: 'eof', value: '' };
  const guard = () => {
    if (++steps > 2500) throw new Error('Expression complexity limit');
  };

  const toNum = (v: any): number => {
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    if (typeof v === 'boolean') return v ? 1 : 0;
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };

  const parseTernary = (): any => {
    guard();
    const cond = parseOr();
    if (peek().type === 'question') {
      consume();
      const thenVal = parseTernary();
      if (peek().type === 'colon') {
        consume();
        const elseVal = parseTernary();
        return cond ? thenVal : elseVal;
      }
      return cond ? thenVal : '';
    }
    return cond;
  };

  const parseOr = (): any => {
    let left = parseAnd();
    while (peek().type === 'op' && peek().value === '||') {
      consume();
      const right = parseAnd();
      left = Boolean(left) || Boolean(right);
    }
    return left;
  };

  const parseAnd = (): any => {
    let left = parseComparison();
    while (peek().type === 'op' && peek().value === '&&') {
      consume();
      const right = parseComparison();
      left = Boolean(left) && Boolean(right);
    }
    return left;
  };

  const parseComparison = (): any => {
    let left = parseAddSub();
    while (peek().type === 'op' && ['==', '!=', '<', '<=', '>', '>='].includes(peek().value)) {
      const op = consume().value;
      const right = parseAddSub();
      if (op === '==') left = left === right || String(left) === String(right);
      else if (op === '!=') left = left !== right && String(left) !== String(right);
      else if (op === '<') left = toNum(left) < toNum(right);
      else if (op === '<=') left = toNum(left) <= toNum(right);
      else if (op === '>') left = toNum(left) > toNum(right);
      else if (op === '>=') left = toNum(left) >= toNum(right);
    }
    return left;
  };

  const parseAddSub = (): any => {
    let left = parseMulDiv();
    while (peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const right = parseMulDiv();
      if (op === '+') {
        left =
          typeof left === 'string' || typeof right === 'string'
            ? `${left}${right}`
            : toNum(left) + toNum(right);
      } else {
        left = toNum(left) - toNum(right);
      }
    }
    return left;
  };

  const parseMulDiv = (): any => {
    let left = parsePow();
    while (peek().type === 'op' && ['*', '/', '%'].includes(peek().value)) {
      const op = consume().value;
      const right = parsePow();
      const r = toNum(right);
      if (op === '*') left = toNum(left) * r;
      else if (op === '/') left = r === 0 ? 0 : toNum(left) / r;
      else left = r === 0 ? 0 : toNum(left) % r;
    }
    return left;
  };

  const parsePow = (): any => {
    const base = parseUnary();
    if (peek().type === 'op' && peek().value === '^') {
      consume();
      const exp = parsePow();
      return Math.pow(toNum(base), toNum(exp));
    }
    return base;
  };

  const parseUnary = (): any => {
    guard();
    if (peek().type === 'op' && peek().value === '-') {
      consume();
      return -toNum(parseUnary());
    }
    if (peek().type === 'op' && peek().value === '+') {
      consume();
      return toNum(parseUnary());
    }
    if (peek().type === 'op' && peek().value === '!') {
      consume();
      return !Boolean(parseUnary());
    }
    return parsePrimary();
  };

  const parsePrimary = (): any => {
    guard();
    const tok = peek();

    if (tok.type === 'number') {
      consume();
      const n = Number(tok.value);
      return Number.isFinite(n) ? n : 0;
    }

    if (tok.type === 'string') {
      consume();
      return tok.value;
    }

    if (tok.type === 'boolean') {
      consume();
      return tok.value === 'true';
    }

    if (tok.type === 'paren' && tok.value === '(') {
      consume();
      const val = parseTernary();
      if (peek().type === 'paren' && peek().value === ')') {
        consume();
      }
      return val;
    }

    if (tok.type === 'ident') {
      consume();
      const name = tok.value;
      if (FORBIDDEN_IDENTS.has(name)) return 0;

      // Safe function or formatter call
      if (peek().type === 'paren' && peek().value === '(') {
        consume();
        const rawArgs: any[] = [];
        if (!(peek().type === 'paren' && peek().value === ')')) {
          while (rawArgs.length < 32) {
            rawArgs.push(parseTernary());
            if (peek().type === 'comma') {
              consume();
            } else {
              break;
            }
          }
        }
        if (peek().type === 'paren' && peek().value === ')') consume();

        // String-safe lookup(key, k1, v1, k2, v2, ..., fallback?)
        if (name === 'lookup') {
          if (rawArgs.length === 0) return '';
          const target = String(rawArgs[0] ?? '').toLowerCase();
          for (let i = 1; i + 1 < rawArgs.length; i += 2) {
            if (String(rawArgs[i] ?? '').toLowerCase() === target) {
              return rawArgs[i + 1];
            }
          }
          return rawArgs.length % 2 === 0 ? rawArgs[rawArgs.length - 1] : '';
        }

        // String-safe pick(index, val0, val1, ...)
        if (name === 'pick') {
          const idx = Math.floor(toNum(rawArgs[0]));
          return idx >= 0 && idx + 1 < rawArgs.length ? rawArgs[idx + 1] : '';
        }

        const numArgs = rawArgs.map(toNum);
        if (Object.prototype.hasOwnProperty.call(SAFE_FORMATTERS, name)) {
          return SAFE_FORMATTERS[name](...rawArgs);
        }
        const fn = Object.prototype.hasOwnProperty.call(SAFE_FUNCTIONS, name)
          ? SAFE_FUNCTIONS[name]
          : null;
        if (!fn) return '';
        const result = fn(...numArgs);
        return Number.isFinite(result) ? result : 0;
      }

      if (Object.prototype.hasOwnProperty.call(state, name)) {
        return state[name];
      }
      // Case-insensitive state key fallback
      const lowerName = name.toLowerCase();
      for (const k of Object.keys(state)) {
        if (k.toLowerCase() === lowerName) {
          return state[k];
        }
      }
      if (Object.prototype.hasOwnProperty.call(SAFE_CONSTANTS, name)) {
        return SAFE_CONSTANTS[name];
      }
      return 0;
    }

    consume();
    return 0;
  };

  try {
    const out = parseTernary();
    if (typeof out === 'number') {
      if (!Number.isFinite(out)) return '0';
      return Math.abs(out % 1) < 1e-10 ? Math.round(out) : Number(out.toFixed(6));
    }
    if (typeof out === 'boolean') return out;
    return String(out ?? '');
  } catch {
    return '';
  }
}

export function interpolateTemplate(raw: unknown, state: Record<string, any>): string {
  if (raw === null || raw === undefined) return '';
  if (typeof raw !== 'string') return String(raw);

  // Direct expression shorthand: expr:a * b
  if (raw.startsWith('expr:')) {
    return String(evaluateExpression(raw.slice(5), state));
  }

  // Mustache interpolation: {{count}} or {{round(amount * rate, 2)}}
  return raw.replace(/\{\{([^}]+)\}\}/g, (_match, expr) => {
    const value = evaluateExpression(String(expr), state);
    return String(value ?? '');
  });
}

export function evaluateCondition(condition: string | undefined, state: Record<string, any>): boolean {
  if (!condition || !condition.trim()) return true;
  const result = evaluateExpression(condition, state);
  return Boolean(result);
}

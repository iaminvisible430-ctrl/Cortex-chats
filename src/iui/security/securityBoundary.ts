export const IUI_LIMITS = {
  MAX_TREE_DEPTH: 8,
  MAX_NODES: 120,
  MAX_CHILDREN: 60,
  MAX_LIST_ITEMS: 100,
  MAX_STRING_LENGTH: 4000,
  MAX_ENVELOPE_BYTES: 60000,
  MAX_IMAGE_DATA_URI_BYTES: 8_000_000,
} as const;

const ALLOWED_IMAGE_DATA_PREFIXES = [
  'data:image/png;base64,',
  'data:image/jpeg;base64,',
  'data:image/jpg;base64,',
  'data:image/webp;base64,',
  'data:image/gif;base64,',
];

const ALLOWED_CAPABILITIES = new Set([
  'state:read',
  'state:write',
  'ui:interact',
  'clipboard:copy',
  'form:submit',
  'media:display',
]);

export function sanitizeImageUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Reject javascript:, vbscript:, data:text/html, data:image/svg+xml (active script risk)
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('data:')) {
    if (trimmed.length > IUI_LIMITS.MAX_IMAGE_DATA_URI_BYTES) return null;
    if (ALLOWED_IMAGE_DATA_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
      return trimmed;
    }
    return null;
  }

  // Allow safe root-relative app asset paths (e.g., /assets/...)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizeExternalHref(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizePermissions(perms: unknown): string[] {
  if (!Array.isArray(perms)) return ['state:read', 'state:write', 'ui:interact'];
  return perms
    .filter((p): p is string => typeof p === 'string' && ALLOWED_CAPABILITIES.has(p))
    .slice(0, 6);
}

export function clampString(raw: unknown, maxLen: number = IUI_LIMITS.MAX_STRING_LENGTH): string {
  if (typeof raw !== 'string') return '';
  return raw.slice(0, maxLen);
}

export function sanitizeCssDimension(raw: unknown): string | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0 && raw <= 2000) {
    return `${Math.round(raw)}px`;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (/^(auto|100%|\d{1,4}(px|%|rem|em|vw|vh))$/.test(trimmed)) {
      return trimmed;
    }
  }
  return undefined;
}

export function sanitizeAspectRatio(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (trimmed === 'auto') return 'auto';
  if (/^\d{1,2}\s*\/\s*\d{1,2}$/.test(trimmed)) return trimmed.replace(/\s+/g, '');
  if (/^\d{1,2}:\d{1,2}$/.test(trimmed)) return trimmed.replace(':', '/');
  return undefined;
}

export function isPlainObject(value: unknown): value is Record<string, any> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function sanitizeStateKey(key: string): string | null {
  if (typeof key !== 'string') return null;
  const trimmed = key.trim();
  if (!trimmed || trimmed.length > 64) return null;
  if (['__proto__', 'constructor', 'prototype'].includes(trimmed)) return null;
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(trimmed)) return null;
  return trimmed;
}

import { getApiUrl } from '../../utils/apiConfig';
import { sanitizeImageUrl } from '../security/securityBoundary';

export interface CachedImageItem {
  src: string;
  alt?: string;
  attribution?: string;
  width?: number;
  height?: number;
}

const SESSION_CACHE_KEY = 'iui_img_cache_v2';
const MAX_CACHE_ENTRIES = 180;

const resolvedCache = new Map<string, CachedImageItem[]>();
const inflightCache = new Map<string, Promise<CachedImageItem[]>>();
const failedImageUrls = new Set<string>();

// Hydrate cache from sessionStorage for instant 0ms loads on revisits
try {
  if (typeof window !== 'undefined' && window.sessionStorage) {
    const raw = window.sessionStorage.getItem(SESSION_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          if (Array.isArray(v) && v.length > 0) {
            resolvedCache.set(k, v as CachedImageItem[]);
          }
        }
      }
    }
  }
} catch {}

let persistTimer: number | null = null;
function schedulePersistCache() {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  if (persistTimer !== null) return;
  persistTimer = window.setTimeout(() => {
    persistTimer = null;
    try {
      const entries = Array.from(resolvedCache.entries()).slice(-MAX_CACHE_ENTRIES);
      const obj: Record<string, CachedImageItem[]> = {};
      for (const [k, v] of entries) {
        obj[k] = v.slice(0, 8);
      }
      window.sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(obj));
    } catch {}
  }, 400);
}

export function markImageUrlFailed(url: string | undefined): void {
  if (!url) return;
  failedImageUrls.add(url);
}

export function isImageUrlFailed(url: string | undefined): boolean {
  if (!url) return true;
  return failedImageUrls.has(url);
}

export function filterValidImages(list: CachedImageItem[]): CachedImageItem[] {
  return list.filter((it) => it?.src && !failedImageUrls.has(it.src));
}

export function getCachedImagesSync(query: string): CachedImageItem[] | null {
  const key = query.trim().toLowerCase();
  if (!key) return [];
  if (!resolvedCache.has(key)) return null;
  const cached = resolvedCache.get(key) || [];
  return filterValidImages(cached);
}

/**
 * Shared client-side image fetcher with request deduplication, sessionStorage
 * persistence, and failed-URL tracking so broken thumbnails are never retried.
 */
export function fetchEntityImages(
  query: string,
  limit = 6,
  signal?: AbortSignal
): Promise<CachedImageItem[]> {
  const trimmed = query.trim();
  if (!trimmed) return Promise.resolve([]);
  const key = trimmed.toLowerCase();

  const existing = resolvedCache.get(key);
  if (existing && filterValidImages(existing).length >= Math.min(limit, 3)) {
    return Promise.resolve(filterValidImages(existing));
  }

  let promise = inflightCache.get(key);
  if (!promise) {
    // Always fetch up to 8 candidates so every widget has backup URLs if one fails to load
    const requestLimit = Math.max(8, limit);
    promise = fetch(getApiUrl('/api/images/search'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: trimmed, limit: requestLimit }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const list: CachedImageItem[] = Array.isArray(data?.images)
          ? data.images
              .map((img: any): CachedImageItem | null => {
                const src = sanitizeImageUrl(img?.src);
                if (!src) return null;
                return {
                  src,
                  alt: typeof img.alt === 'string' ? img.alt : trimmed,
                  attribution:
                    typeof img.attribution === 'string' && img.attribution
                      ? img.attribution.replace(/^www\./i, '')
                      : 'Web',
                  width: typeof img.width === 'number' ? img.width : undefined,
                  height: typeof img.height === 'number' ? img.height : undefined,
                };
              })
              .filter((x: CachedImageItem | null): x is CachedImageItem => x !== null)
          : [];
        if (list.length > 0) {
          resolvedCache.set(key, list);
          if (resolvedCache.size > MAX_CACHE_ENTRIES) {
            const firstKey = resolvedCache.keys().next().value;
            if (firstKey !== undefined) resolvedCache.delete(firstKey);
          }
          schedulePersistCache();
        }
        return filterValidImages(list);
      })
      .catch(() => [])
      .finally(() => {
        inflightCache.delete(key);
      });

    inflightCache.set(key, promise);
  }

  if (!signal) return promise;

  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
    signal.addEventListener('abort', onAbort, { once: true });
    promise!.then(
      (val) => {
        signal.removeEventListener('abort', onAbort);
        resolve(val);
      },
      (err) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      }
    );
  });
}

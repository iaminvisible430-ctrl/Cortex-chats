import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, Copy, Images, Pause, Play, X } from 'lucide-react';
import { IUIIcon } from '../../icons/iconRegistry';
import { sanitizeHexColor } from '../../design/designSystem';
import { sanitizeImageUrl } from '../../security/securityBoundary';
import { fetchEntityImages, getCachedImagesSync, markImageUrlFailed } from '../../images/imageCache';

/* ---------------- COLOR HELPERS ---------------- */

const NAMED_COLORS: Record<string, string> = {
  red: '#FF0000',
  green: '#008000',
  blue: '#0066FF',
  yellow: '#FACC15',
  orange: '#F97316',
  purple: '#9333EA',
  violet: '#7C3AED',
  pink: '#EC4899',
  cyan: '#06B6D4',
  teal: '#14B8A6',
  emerald: '#10B981',
  lime: '#84CC16',
  indigo: '#4F46E5',
  amber: '#F59E0B',
  rose: '#F43F5E',
  crimson: '#DC143C',
  navy: '#001F54',
  maroon: '#800000',
  gold: '#D4AF37',
  silver: '#C0C0C0',
  black: '#111111',
  white: '#FFFFFF',
  gray: '#6B7280',
  grey: '#6B7280',
  brown: '#8B4513',
  coral: '#FF7F50',
  turquoise: '#40E0D0',
  magenta: '#FF00FF',
  olive: '#808000',
  sky: '#0EA5E9',
  beige: '#F5F5DC',
};

export function resolveSafeColorHex(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  const hex = sanitizeHexColor(trimmed);
  if (hex) return normalizeHex6(hex);
  const named = NAMED_COLORS[trimmed.toLowerCase()];
  return named || undefined;
}

function normalizeHex6(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    return `#${clean
      .split('')
      .map((c) => c + c)
      .join('')
      .toUpperCase()}`;
  }
  return `#${clean.slice(0, 6).toUpperCase()}`;
}

export function contrastInkForHex(hex: string): string {
  const clean = normalizeHex6(hex).replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  // Relative luminance (WCAG)
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum > 0.62 ? '#0F172A' : '#FFFFFF';
}

/* ---------------- COLOR SWATCHES ---------------- */

export interface ColorSwatchItem {
  name?: string;
  label?: string;
  hex?: string;
  color?: string;
  value?: string;
  subtitle?: string;
  rgb?: string;
}

export const ColorSwatchWidget: React.FC<{
  title?: string;
  items?: Array<ColorSwatchItem | string>;
  columns?: number;
}> = ({ title, items = [], columns }) => {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const safeItems = useMemo(() => {
    if (!Array.isArray(items)) return [];
    return items
      .slice(0, 12)
      .map((it): { name: string; hex: string; subtitle?: string } | null => {
        if (typeof it === 'string') {
          const hex = resolveSafeColorHex(it);
          return hex ? { name: it.startsWith('#') ? it.toUpperCase() : it, hex } : null;
        }
        if (!it || typeof it !== 'object') return null;
        const obj = it;
        const hex = resolveSafeColorHex(obj.hex || obj.color || obj.value || obj.name || obj.label);
        if (!hex) return null;
        return {
          name: String(obj.name || obj.label || hex).trim(),
          hex,
          subtitle:
            typeof obj.subtitle === 'string'
              ? obj.subtitle
              : typeof obj.rgb === 'string'
              ? obj.rgb
              : undefined,
        };
      })
      .filter((x): x is { name: string; hex: string; subtitle?: string } => x !== null);
  }, [items]);

  if (safeItems.length === 0) return null;

  const colCount =
    typeof columns === 'number' && columns >= 1 && columns <= 4
      ? columns
      : safeItems.length === 1
      ? 1
      : safeItems.length === 2
      ? 2
      : safeItems.length === 3
      ? 3
      : 2;

  const gridClass =
    colCount === 1
      ? 'grid-cols-1'
      : colCount === 2
      ? 'grid-cols-2'
      : colCount === 3
      ? 'grid-cols-2 sm:grid-cols-3'
      : 'grid-cols-2 sm:grid-cols-4';

  const copyHex = (hex: string, idx: number) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx((curr) => (curr === idx ? null : curr)), 1400);
  };

  return (
    <div className="space-y-2.5">
      {title && (
        <h4 className="text-[15px] sm:text-[16px] font-semibold tracking-tight text-[var(--foreground)]">
          {title}
        </h4>
      )}
      <div className={`grid ${gridClass} gap-2.5`}>
        {safeItems.map((swatch, idx) => {
          const ink = contrastInkForHex(swatch.hex);
          const isLightInk = ink === '#FFFFFF';
          const isCopied = copiedIdx === idx;
          return (
            <button
              key={`${swatch.hex}-${idx}`}
              type="button"
              onClick={() => copyHex(swatch.hex, idx)}
              title={`Copy ${swatch.hex}`}
              className="group relative flex min-h-[104px] sm:min-h-[116px] w-full flex-col justify-between rounded-2xl p-4 text-left transition-transform duration-150 active:scale-[0.98] cursor-pointer overflow-hidden"
              style={{
                backgroundColor: swatch.hex,
                color: ink,
                border: isLightInk
                  ? '1px solid rgba(255,255,255,0.10)'
                  : '1px solid rgba(15,23,42,0.12)',
              }}
            >
              <div className="flex items-start justify-between gap-2 w-full">
                <span className="text-[19px] sm:text-[22px] font-bold uppercase tracking-tight leading-none break-words">
                  {swatch.name}
                </span>
                <span
                  className="mt-0.5 opacity-60 group-hover:opacity-100 transition-opacity shrink-0"
                  aria-hidden="true"
                >
                  {isCopied ? <Check className="h-4 w-4" strokeWidth={2.4} /> : <Copy className="h-3.5 w-3.5" strokeWidth={2} />}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13.5px] sm:text-[14px] font-medium font-mono tabular-nums opacity-95">
                <span>{isCopied ? 'Copied' : swatch.hex}</span>
                {swatch.subtitle && !isCopied && (
                  <span className="text-[11.5px] font-sans font-normal opacity-80">
                    · {swatch.subtitle}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- KEY-VALUE / FACTS OUTLINE ---------------- */

export interface KeyValueItem {
  label: string;
  value: string;
  icon?: string;
  dot?: string;
  dots?: string[];
}

export const KeyValueWidget: React.FC<{
  title?: string;
  items?: KeyValueItem[];
  headingFontFamily?: string;
}> = ({ title, items = [], headingFontFamily }) => {
  const safeItems = useMemo(() => {
    if (!Array.isArray(items)) return [];
    return items
      .slice(0, 20)
      .filter((it) => it && typeof it === 'object' && (it.label || it.value));
  }, [items]);

  if (safeItems.length === 0) return null;

  return (
    <div className="space-y-2 text-[var(--foreground)]">
      {title && (
        <h4
          className="text-[16px] sm:text-[17px] font-semibold tracking-tight text-[var(--foreground)]"
          style={headingFontFamily ? { fontFamily: headingFontFamily } : undefined}
        >
          {title}
        </h4>
      )}
      <dl className="space-y-1.5 text-[14px] sm:text-[14.5px] leading-snug">
        {safeItems.map((item, idx) => {
          const singleDot = resolveSafeColorHex(item.dot);
          const dotList = Array.isArray(item.dots)
            ? item.dots.map(resolveSafeColorHex).filter((d): d is string => Boolean(d)).slice(0, 3)
            : [];
          return (
            <div key={idx} className="flex items-start gap-2">
              {item.icon && (
                <IUIIcon
                  name={item.icon}
                  size={15}
                  className="mt-0.5 shrink-0 text-[var(--muted)]"
                />
              )}
              {(singleDot || dotList.length > 0) && (
                <span className="mt-[6px] inline-flex items-center gap-1 shrink-0" aria-hidden="true">
                  {singleDot && (
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full border border-white/15"
                      style={{ backgroundColor: singleDot }}
                    />
                  )}
                  {dotList.map((d, dIdx) => (
                    <span
                      key={dIdx}
                      className="inline-block h-2.5 w-2.5 rounded-full border border-white/15"
                      style={{ backgroundColor: d }}
                    />
                  ))}
                </span>
              )}
              <div className="min-w-0 flex-1">
                {item.label && (
                  <dt className="inline font-semibold text-[var(--foreground)]">
                    {item.label}:{' '}
                  </dt>
                )}
                <dd className="inline text-[var(--foreground)]/88">{item.value}</dd>
              </div>
            </div>
          );
        })}
      </dl>
    </div>
  );
};

/* ---------------- REAL WEB PHOTO COLLAGE / GALLERY ---------------- */

export interface GalleryImageItem {
  src?: string;
  query?: string;
  title?: string;
  caption?: string;
  badge?: string;
  alt?: string;
  attribution?: string;
  width?: number;
  height?: number;
}

const QueryCarouselSlide: React.FC<{
  item: GalleryImageItem;
  idx: number;
  total: number;
  onOpen: (resolved: { src: string; alt: string; attribution?: string; caption?: string }) => void;
}> = ({ item, idx, total, onOpen }) => {
  const direct = sanitizeImageUrl(item.src);
  const q = typeof item.query === 'string' ? item.query.trim() : '';
  const [fetched, setFetched] = useState<Array<{ src: string; alt?: string; attribution?: string }>>(() =>
    !direct && q ? getCachedImagesSync(q) || [] : []
  );
  const [loading, setLoading] = useState<boolean>(
    Boolean(!direct && q && getCachedImagesSync(q) === null)
  );
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [directFailed, setDirectFailed] = useState(false);

  useEffect(() => {
    setCandidateIdx(0);
    setDirectFailed(false);
    if (direct || !q) {
      setLoading(false);
      return;
    }
    const cached = getCachedImagesSync(q);
    if (cached && cached.length > 0) {
      setFetched(cached);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    fetchEntityImages(q, 6, controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) setFetched(list);
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [direct, q]);

  const useDirect = Boolean(direct && !directFailed);
  const candidate = !useDirect ? fetched[candidateIdx] : undefined;
  const resolvedSrc = useDirect ? direct : candidate?.src;
  const resolvedAttr = item.attribution || candidate?.attribution;
  const heading = item.title || item.alt || `Slide ${idx + 1}`;
  const sub = item.caption || '';

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-900">
      {loading && !resolvedSrc ? (
        <div className="h-full w-full animate-pulse bg-slate-200/80 dark:bg-white/[0.06]" />
      ) : resolvedSrc ? (
        <button
          type="button"
          onClick={() =>
            onOpen({
              src: resolvedSrc,
              alt: heading,
              attribution: resolvedAttr,
              caption: sub,
            })
          }
          className="block h-full w-full cursor-pointer focus:outline-none"
          aria-label={`View photo: ${heading}`}
        >
          <img
            src={resolvedSrc}
            alt={heading}
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => {
              if (useDirect) {
                setDirectFailed(true);
              } else {
                markImageUrlFailed(resolvedSrc);
                setCandidateIdx((i) => i + 1);
              }
            }}
            className="h-full w-full object-cover object-[center_20%] transition-transform duration-700 ease-out hover:scale-[1.03]"
          />
        </button>
      ) : (
        <div className="flex h-full w-full items-center justify-center text-white/45">
          <Images className="h-8 w-8" />
        </div>
      )}

      {/* Subtle bottom gradient + title/caption/badge */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-4 pt-12 pb-3.5 text-white">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            {item.badge && (
              <span className="inline-block rounded-full bg-white/18 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-white backdrop-blur-md">
                {item.badge}
              </span>
            )}
            <div className="text-[15px] sm:text-[16px] font-semibold tracking-tight leading-snug drop-shadow-sm truncate">
              {heading}
            </div>
            {sub && (
              <p className="text-[12px] sm:text-[12.5px] leading-snug text-white/85 line-clamp-2">
                {sub}
              </p>
            )}
          </div>
          <span className="shrink-0 rounded-full bg-black/55 px-2 py-0.5 text-[10.5px] font-mono text-white/90 backdrop-blur-sm">
            {idx + 1}/{total}
          </span>
        </div>
      </div>
    </div>
  );
};

const QueryGalleryCard: React.FC<{
  item: GalleryImageItem;
  idx: number;
  onOpen: (resolved: { src: string; alt: string; attribution?: string; caption?: string }) => void;
}> = ({ item, idx, onOpen }) => {
  const direct = sanitizeImageUrl(item.src);
  const q = typeof item.query === 'string' ? item.query.trim() : '';
  const [fetched, setFetched] = useState<Array<{ src: string; alt?: string; attribution?: string }>>(() =>
    !direct && q ? getCachedImagesSync(q) || [] : []
  );
  const [loading, setLoading] = useState<boolean>(
    Boolean(!direct && q && getCachedImagesSync(q) === null)
  );
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [directFailed, setDirectFailed] = useState(false);

  useEffect(() => {
    setCandidateIdx(0);
    setDirectFailed(false);
    if (direct || !q) {
      setLoading(false);
      return;
    }
    const cached = getCachedImagesSync(q);
    if (cached && cached.length > 0) {
      setFetched(cached);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    fetchEntityImages(q, 6, controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) setFetched(list);
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [direct, q]);

  const useDirect = Boolean(direct && !directFailed);
  const candidate = !useDirect ? fetched[candidateIdx] : undefined;
  const resolvedSrc = useDirect ? direct : candidate?.src;
  const resolvedAttr = item.attribution || candidate?.attribution;
  const heading = item.title || item.alt || `Photo ${idx + 1}`;
  const sub = item.caption || '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35, delay: Math.min(idx * 0.07, 0.35), ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -2 }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]/75 shadow-sm transition-shadow duration-200 hover:shadow-md min-w-0"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-200/60 dark:bg-[#090D16]">
        {loading && !resolvedSrc ? (
          <div className="h-full w-full animate-pulse bg-slate-200/80 dark:bg-white/[0.06]" />
        ) : resolvedSrc ? (
          <button
            type="button"
            onClick={() =>
              onOpen({
                src: resolvedSrc,
                alt: heading,
                attribution: resolvedAttr,
                caption: sub,
              })
            }
            className="block h-full w-full cursor-pointer focus:outline-none"
            aria-label={`View photo: ${heading}`}
          >
            <img
              src={resolvedSrc}
              alt={heading}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => {
                if (useDirect) {
                  setDirectFailed(true);
                } else {
                  markImageUrlFailed(resolvedSrc);
                  setCandidateIdx((i) => i + 1);
                }
              }}
              className="h-full w-full object-cover object-[center_22%] transition-transform duration-500 ease-out group-hover:scale-[1.06]"
            />
          </button>
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--muted)]">
            <Images className="h-6 w-6 opacity-45" />
          </div>
        )}
        {item.badge && (
          <span className="pointer-events-none absolute top-2 left-2 rounded-full bg-black/68 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-white backdrop-blur-md shadow-sm">
            {item.badge}
          </span>
        )}
      </div>
      {(item.title || item.caption) && (
        <div className="p-2.5 sm:p-3 space-y-0.5 min-w-0">
          {item.title && (
            <div className="text-[13px] sm:text-[13.5px] font-semibold tracking-tight text-[var(--foreground)] truncate">
              {item.title}
            </div>
          )}
          {item.caption && (
            <p className="text-[11.5px] sm:text-[12px] leading-snug text-[var(--muted)] line-clamp-2">
              {item.caption}
            </p>
          )}
        </div>
      )}
    </motion.div>
  );
};

export const GalleryWidget: React.FC<{
  title?: string;
  query?: string;
  images?: GalleryImageItem[];
  count?: number;
  layout?: 'collage' | 'grid' | 'single' | 'carousel';
  autoPlay?: boolean;
}> = ({ title, query, images: propImages, count = 4, layout, autoPlay = false }) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(Boolean(autoPlay));
  const perItemQueryCards = useMemo<GalleryImageItem[]>(() => {
    if (!Array.isArray(propImages)) return [];
    const hasCustomCards = propImages.some(
      (img) =>
        img &&
        typeof img === 'object' &&
        (typeof img.query === 'string' || typeof img.title === 'string' || typeof img.caption === 'string')
    );
    if (!hasCustomCards) return [];
    return propImages
      .slice(0, 8)
      .filter((img) => img && typeof img === 'object' && (img.query || img.src || img.title));
  }, [propImages]);

  const safePropImages = useMemo<Array<GalleryImageItem & { src: string }>>(() => {
    if (perItemQueryCards.length > 0 || !Array.isArray(propImages)) return [];
    return propImages
      .map((img): (GalleryImageItem & { src: string }) | null => {
        const rawSrc =
          typeof img === 'string'
            ? img
            : (img as { src?: string; url?: string; image?: string })?.src ||
              (img as { url?: string })?.url ||
              (img as { image?: string })?.image;
        const src = sanitizeImageUrl(rawSrc);
        if (!src) return null;
        return {
          src,
          alt:
            typeof img === 'object' && img && typeof img.alt === 'string'
              ? img.alt
              : title || query || 'Photo',
          title: typeof img === 'object' && img ? img.title : undefined,
          caption: typeof img === 'object' && img ? img.caption : undefined,
          attribution:
            typeof img === 'object' && img && typeof img.attribution === 'string'
              ? img.attribution
              : undefined,
        };
      })
      .filter((x): x is GalleryImageItem & { src: string } => x !== null);
  }, [propImages, title, query, perItemQueryCards.length]);

  const trimmedQuery = typeof query === 'string' ? query.trim() : '';
  const targetCount = Math.max(1, Math.min(8, Number(count) || 4));
  const [fetched, setFetched] = useState<Array<GalleryImageItem & { src: string }>>(() =>
    trimmedQuery ? getCachedImagesSync(trimmedQuery) || [] : []
  );
  const [loading, setLoading] = useState<boolean>(
    Boolean(
      perItemQueryCards.length === 0 &&
        trimmedQuery &&
        safePropImages.length === 0 &&
        getCachedImagesSync(trimmedQuery) === null
    )
  );
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [cardLightbox, setCardLightbox] = useState<{
    src: string;
    alt: string;
    attribution?: string;
    caption?: string;
  } | null>(null);
  const [copiedUrlIdx, setCopiedUrlIdx] = useState<number | null>(null);
  const [erroredSrcs, setErroredSrcs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setErroredSrcs({});
    if (perItemQueryCards.length > 0 || safePropImages.length > 0 || !trimmedQuery) {
      setLoading(false);
      return;
    }
    const cached = getCachedImagesSync(trimmedQuery);
    if (cached && cached.length >= Math.min(targetCount, 4)) {
      setFetched(cached);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    fetchEntityImages(trimmedQuery, Math.max(6, targetCount + 2), controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) {
          setFetched(list);
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setFetched([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [trimmedQuery, safePropImages.length, targetCount, perItemQueryCards.length]);

  useEffect(() => {
    if (!cardLightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCardLightbox(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cardLightbox]);

  const rawImages = safePropImages.length > 0 ? safePropImages : fetched;
  const allImages = useMemo(
    () => rawImages.filter((img) => !erroredSrcs[img.src]),
    [rawImages, erroredSrcs]
  );

  const carouselCount = layout === 'carousel'
    ? (perItemQueryCards.length > 0 ? perItemQueryCards.length : allImages.length)
    : 0;

  useEffect(() => {
    if (layout !== 'carousel' || !isPlaying || carouselCount <= 1) return;
    const id = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % carouselCount);
    }, 4500);
    return () => window.clearInterval(id);
  }, [layout, isPlaying, carouselCount]);

  useEffect(() => {
    if (activeSlide >= carouselCount && carouselCount > 0) {
      setActiveSlide(0);
    }
  }, [activeSlide, carouselCount]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      else if (e.key === 'ArrowRight')
        setLightboxIdx((i) => (i === null || allImages.length === 0 ? null : (i + 1) % allImages.length));
      else if (e.key === 'ArrowLeft')
        setLightboxIdx((i) =>
          i === null || allImages.length === 0 ? null : (i - 1 + allImages.length) % allImages.length
        );
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, allImages.length]);

  // Mode 0: Interactive animated Image Carousel (supports per-item slides OR single-query sets)
  if (layout === 'carousel') {
    const slides: GalleryImageItem[] =
      perItemQueryCards.length > 0 ? perItemQueryCards : allImages;

    if (loading && slides.length === 0) {
      return (
        <div className="min-w-0 w-full max-w-full space-y-2.5">
          {title && (
            <h4 className="text-[15.5px] sm:text-[16.5px] font-semibold tracking-tight text-[var(--foreground)]">
              {title}
            </h4>
          )}
          <div className="aspect-[16/10] w-full animate-pulse rounded-2xl bg-slate-200/80 dark:bg-white/[0.06]" />
        </div>
      );
    }

    if (slides.length === 0) return null;
    const safeIdx = Math.min(activeSlide, slides.length - 1);
    const activeItem = slides[safeIdx];

    return (
      <div className="min-w-0 w-full max-w-full space-y-2.5">
        {(title || slides.length > 1) && (
          <div className="flex items-center justify-between gap-2 min-w-0">
            {title ? (
              <h4 className="text-[15.5px] sm:text-[16.5px] font-semibold tracking-tight text-[var(--foreground)] truncate">
                {title}
              </h4>
            ) : (
              <span />
            )}
            {slides.length > 1 && (
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)]/80 px-2.5 py-1 text-[11px] font-medium text-[var(--muted)] hover:text-[var(--foreground)] transition-colors cursor-pointer"
                aria-label={isPlaying ? 'Pause slideshow' : 'Play slideshow'}
              >
                {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
            )}
          </div>
        )}

        <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-slate-900 shadow-md aspect-[16/10] max-h-[380px] w-full">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${activeItem.title || activeItem.query || activeItem.src || safeIdx}-${safeIdx}`}
              initial={{ opacity: 0, x: 18, scale: 1.015 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -18, scale: 0.99 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="h-full w-full"
            >
              <QueryCarouselSlide
                item={activeItem}
                idx={safeIdx}
                total={slides.length}
                onOpen={setCardLightbox}
              />
            </motion.div>
          </AnimatePresence>

          {slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setActiveSlide((i) => (i - 1 + slides.length) % slides.length);
                }}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 hover:bg-black/80 text-white backdrop-blur-md transition-all cursor-pointer border border-white/15"
                aria-label="Previous slide"
              >
                <ChevronLeft className="h-4.5 w-4.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setActiveSlide((i) => (i + 1) % slides.length);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 hover:bg-black/80 text-white backdrop-blur-md transition-all cursor-pointer border border-white/15"
                aria-label="Next slide"
              >
                <ChevronRight className="h-4.5 w-4.5" />
              </button>
            </>
          )}
        </div>

        {/* Dot + label pills selector */}
        {slides.length > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5">
            {slides.map((s, idx) => {
              const active = idx === safeIdx;
              const pillLabel = s.title && s.title.length <= 22 ? s.title : undefined;
              return (
                <button
                  key={`${s.title || s.query || idx}-${idx}`}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveSlide(idx);
                  }}
                  aria-label={`Show slide ${idx + 1}${pillLabel ? `: ${pillLabel}` : ''}`}
                  className={`transition-all cursor-pointer rounded-full ${
                    pillLabel
                      ? active
                        ? 'px-2.5 py-1 text-[11px] font-semibold bg-[var(--foreground)] text-[var(--background)] shadow-sm'
                        : 'px-2.5 py-1 text-[11px] font-medium bg-[var(--surface)] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--foreground)]'
                      : active
                      ? 'h-2 w-6 bg-[var(--foreground)]'
                      : 'h-2 w-2 bg-[var(--muted)]/40 hover:bg-[var(--muted)]/75'
                  }`}
                >
                  {pillLabel || ''}
                </button>
              );
            })}
          </div>
        )}

        {cardLightbox && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/92 p-4 backdrop-blur-md"
            onClick={() => setCardLightbox(null)}
          >
            <div
              className="relative flex w-full max-w-4xl flex-col items-center gap-3"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setCardLightbox(null)}
                className="absolute -top-2 -right-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                aria-label="Close photo viewer"
              >
                <X className="h-4 w-4" />
              </button>
              <img
                src={cardLightbox.src}
                alt={cardLightbox.alt}
                className="max-h-[75vh] w-auto max-w-full rounded-xl object-contain"
              />
              <div className="text-center space-y-0.5 max-w-xl">
                <div className="text-[13.5px] font-semibold text-white">{cardLightbox.alt}</div>
                {cardLightbox.caption && (
                  <div className="text-[12px] text-white/75">{cardLightbox.caption}</div>
                )}
                {cardLightbox.attribution && (
                  <div className="text-[11px] text-white/50">Source: {cardLightbox.attribution}</div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Mode 1: Per-item captioned photo collage (e.g., Places, Wonders, Discoveries)
  if (perItemQueryCards.length > 0) {
    const colCls =
      perItemQueryCards.length === 1
        ? 'grid-cols-1'
        : perItemQueryCards.length === 3
        ? 'grid-cols-1 sm:grid-cols-3'
        : 'grid-cols-2';
    return (
      <div className="min-w-0 w-full max-w-full space-y-2.5">
        {title && (
          <h4 className="text-[15.5px] sm:text-[16.5px] font-semibold tracking-tight text-[var(--foreground)]">
            {title}
          </h4>
        )}
        <div className={`min-w-0 w-full max-w-full grid ${colCls} gap-2.5 sm:gap-3.5`}>
          {perItemQueryCards.map((item, idx) => (
            <QueryGalleryCard
              key={`${item.title || item.query || idx}-${idx}`}
              item={item}
              idx={idx}
              onOpen={setCardLightbox}
            />
          ))}
        </div>

        {cardLightbox && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/92 p-4 backdrop-blur-md"
            onClick={() => setCardLightbox(null)}
          >
            <div
              className="relative flex w-full max-w-4xl flex-col items-center gap-3"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setCardLightbox(null)}
                className="absolute -top-2 -right-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                aria-label="Close photo viewer"
              >
                <X className="h-4 w-4" />
              </button>
              <img
                src={cardLightbox.src}
                alt={cardLightbox.alt}
                className="max-h-[75vh] w-auto max-w-full rounded-xl object-contain"
              />
              <div className="text-center space-y-0.5 max-w-xl">
                <div className="text-[13.5px] font-semibold text-white">{cardLightbox.alt}</div>
                {cardLightbox.caption && (
                  <div className="text-[12px] text-white/75">{cardLightbox.caption}</div>
                )}
                {cardLightbox.attribution && (
                  <div className="text-[11px] text-white/50">Source: {cardLightbox.attribution}</div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-2">
        {title && (
          <h4 className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
            {title}
          </h4>
        )}
        <div
          className="grid grid-cols-2 gap-1 rounded-2xl overflow-hidden aspect-[16/11]"
          aria-label="Loading photos"
        >
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="w-full h-full bg-slate-200/80 dark:bg-white/[0.06] animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (allImages.length === 0) {
    return null;
  }

  const maxTiles = layout === 'single' ? 1 : Math.min(4, targetCount, allImages.length);
  const shown = allImages.slice(0, maxTiles);
  const totalCount = allImages.length;

  const renderTile = (img: GalleryImageItem & { src: string }, idx: number, extraClass = '') => (
    <motion.div
      key={`${img.src}-${idx}`}
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.34, delay: Math.min(idx * 0.06, 0.3), ease: [0.22, 1, 0.36, 1] }}
      className={`group relative h-full w-full overflow-hidden bg-slate-200/60 dark:bg-white/[0.04] ${extraClass}`}
    >
      <button
        type="button"
        onClick={() => setLightboxIdx(idx)}
        className="block h-full w-full cursor-pointer focus:outline-none"
        aria-label={`View photo: ${img.alt || idx + 1}`}
      >
        <img
          src={img.src}
          alt={img.alt || 'Photo'}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setErroredSrcs((prev) => ({ ...prev, [img.src]: true }))}
          className="h-full w-full object-cover object-[center_20%] transition-transform duration-500 ease-out group-hover:scale-[1.06]"
        />
      </button>

      <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            navigator.clipboard?.writeText(img.src).catch(() => {});
            setCopiedUrlIdx(idx);
            setTimeout(() => setCopiedUrlIdx((curr) => (curr === idx ? null : curr)), 1200);
          }}
          aria-label="Copy image link"
          className="flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-md hover:bg-black/85 cursor-pointer"
        >
          {copiedUrlIdx === idx ? (
            <Check className="h-3.5 w-3.5 text-emerald-400" strokeWidth={2.2} />
          ) : (
            <Copy className="h-3.5 w-3.5" strokeWidth={1.8} />
          )}
        </button>
      </div>

      {idx === shown.length - 1 && totalCount > 1 && (
        <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-md">
          <Images className="h-3 w-3" strokeWidth={2} />
          <span>{totalCount}</span>
        </span>
      )}
    </motion.div>
  );

  return (
    <div className="space-y-2">
      {title && (
        <h4 className="text-[15px] font-semibold tracking-tight text-[var(--foreground)]">
          {title}
        </h4>
      )}

      {shown.length === 1 && (
        <div className="overflow-hidden rounded-2xl aspect-[16/10] max-h-[320px] w-full">
          {renderTile(shown[0], 0)}
        </div>
      )}

      {shown.length === 2 && (
        <div className="grid grid-cols-2 gap-1 overflow-hidden rounded-2xl aspect-[16/9] w-full">
          {shown.map((img, i) => renderTile(img, i))}
        </div>
      )}

      {shown.length === 3 && (
        <div className="grid grid-cols-2 grid-rows-2 gap-1 overflow-hidden rounded-2xl aspect-[16/11] w-full">
          {renderTile(shown[0], 0, 'row-span-2')}
          {renderTile(shown[1], 1)}
          {renderTile(shown[2], 2)}
        </div>
      )}

      {shown.length >= 4 && (
        <div className="grid grid-cols-2 grid-rows-2 gap-1 overflow-hidden rounded-2xl aspect-[16/11] w-full">
          {shown.slice(0, 4).map((img, i) => renderTile(img, i))}
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {lightboxIdx !== null && allImages[lightboxIdx] && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/92 p-4 backdrop-blur-md"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            className="relative flex w-full max-w-4xl flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex w-full items-center justify-between text-white/85 text-[13px]">
              <span className="truncate pr-4">{allImages[lightboxIdx].alt}</span>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-[12px] text-white/65">
                  {lightboxIdx + 1} / {allImages.length}
                </span>
                <button
                  type="button"
                  onClick={() => setLightboxIdx(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  aria-label="Close photo viewer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="relative flex w-full items-center justify-center">
              {allImages.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx((lightboxIdx - 1 + allImages.length) % allImages.length)
                  }
                  className="absolute left-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 hover:bg-black/80 text-white cursor-pointer backdrop-blur-sm"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              <img
                src={allImages[lightboxIdx].src}
                alt={allImages[lightboxIdx].alt || 'Photo'}
                className="max-h-[75vh] w-auto max-w-full rounded-xl object-contain"
              />

              {allImages.length > 1 && (
                <button
                  type="button"
                  onClick={() => setLightboxIdx((lightboxIdx + 1) % allImages.length)}
                  className="absolute right-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 hover:bg-black/80 text-white cursor-pointer backdrop-blur-sm"
                  aria-label="Next photo"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            {allImages[lightboxIdx].attribution && (
              <div className="text-[11.5px] text-white/55">
                Source: {allImages[lightboxIdx].attribution}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

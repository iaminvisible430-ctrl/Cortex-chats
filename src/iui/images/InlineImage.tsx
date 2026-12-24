import React, { useEffect, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ImageOff,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import {
  IUIImageAlign,
  IUIImageFit,
  IUIImageProps,
  IUIImageRadius,
} from '../core/protocol/types';
import { sanitizeImageUrl } from '../security/securityBoundary';
import {
  CachedImageItem,
  fetchEntityImages,
  getCachedImagesSync,
  markImageUrlFailed,
} from './imageCache';

const RADIUS_CLASS: Record<IUIImageRadius, string> = {
  none: 'rounded-none',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  full: 'rounded-full',
};

const ALIGN_CLASS: Record<IUIImageAlign, string> = {
  left: 'mr-auto',
  center: 'mx-auto',
  right: 'ml-auto',
};

const ASPECT_OPTIONS = ['auto', '16/9', '4/3', '1/1', '3/2', '9/16'] as const;
const FIT_OPTIONS: IUIImageFit[] = ['cover', 'contain', 'fill'];
const RADIUS_OPTIONS: IUIImageRadius[] = ['none', 'md', 'lg', 'xl'];

export const InlineImage: React.FC<IUIImageProps> = (initial) => {
  const directSafeSrc = sanitizeImageUrl(initial.src);
  const trimmedQuery = typeof initial.query === 'string' ? initial.query.trim() : '';

  const [fetched, setFetched] = useState<CachedImageItem[]>(() =>
    !directSafeSrc && trimmedQuery ? getCachedImagesSync(trimmedQuery) || [] : []
  );
  const [loading, setLoading] = useState<boolean>(
    Boolean(!directSafeSrc && trimmedQuery && getCachedImagesSync(trimmedQuery) === null)
  );
  const [fit, setFit] = useState<IUIImageFit>(initial.fit || 'cover');
  const [aspectRatio, setAspectRatio] = useState<string>(initial.aspectRatio || (trimmedQuery ? '16/9' : 'auto'));
  const [radius, setRadius] = useState<IUIImageRadius>(initial.radius || 'xl');
  const [alignment, setAlignment] = useState<IUIImageAlign>(initial.alignment || 'left');
  const [widthPct, setWidthPct] = useState<number>(100);
  const [zoom, setZoom] = useState<number>(initial.crop?.zoom || 1);
  const [focalX, setFocalX] = useState<number>(initial.crop?.x ?? 50);
  const [focalY, setFocalY] = useState<number>(initial.crop?.y ?? 50);
  const [showControls, setShowControls] = useState(false);
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [directFailed, setDirectFailed] = useState(false);

  useEffect(() => {
    setCandidateIdx(0);
    setDirectFailed(false);
    if (directSafeSrc || !trimmedQuery) {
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
  }, [directSafeSrc, trimmedQuery]);

  const useDirect = Boolean(directSafeSrc && !directFailed);
  const resolvedItem = !useDirect ? fetched[candidateIdx] || null : null;
  const safeSrc = useDirect ? directSafeSrc || '' : resolvedItem?.src || '';
  const failed = !safeSrc && !loading;
  const resolvedAlt = initial.alt || resolvedItem?.alt || trimmedQuery || 'Inline image';
  const resolvedAttribution = initial.attribution || resolvedItem?.attribution;

  if (loading && !safeSrc) {
    return (
      <div
        aria-label="Loading image"
        style={{ aspectRatio: aspectRatio !== 'auto' ? aspectRatio : '16/9' }}
        className={`my-2 w-full max-w-full bg-slate-200/75 dark:bg-white/[0.06] animate-pulse ${RADIUS_CLASS[radius]}`}
      />
    );
  }

  if (!safeSrc || failed) {
    return (
      <div
        role="img"
        aria-label={resolvedAlt}
        className="flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-6 text-[13px] text-[var(--muted)]"
      >
        <ImageOff className="h-4 w-4 shrink-0" strokeWidth={1.6} />
        <span>{resolvedAlt || 'Image could not be loaded.'}</span>
      </div>
    );
  }

  const resetControls = () => {
    setFit(initial.fit || 'cover');
    setAspectRatio(initial.aspectRatio || (trimmedQuery ? '16/9' : 'auto'));
    setRadius(initial.radius || 'xl');
    setAlignment(initial.alignment || 'left');
    setWidthPct(100);
    setZoom(initial.crop?.zoom || 1);
    setFocalX(initial.crop?.x ?? 50);
    setFocalY(initial.crop?.y ?? 50);
  };

  const containerStyle: React.CSSProperties = {
    width: initial.width && widthPct === 100 ? String(initial.width) : `${widthPct}%`,
    maxWidth: '100%',
    height: initial.height && aspectRatio === 'auto' ? String(initial.height) : undefined,
    aspectRatio: aspectRatio !== 'auto' ? aspectRatio : undefined,
  };

  const imgStyle: React.CSSProperties = {
    objectFit: fit,
    objectPosition: initial.position && focalX === 50 && focalY === 50
      ? initial.position
      : `${focalX}% ${focalY}%`,
    transform: zoom > 1 ? `scale(${zoom})` : undefined,
    transformOrigin: `${focalX}% ${focalY}%`,
  };

  const sourceLabel =
    initial.source === 'upload'
      ? 'Uploaded'
      : initial.source === 'generated'
      ? 'Generated'
      : 'Web';

  return (
    <figure className={`my-2 w-full max-w-full ${ALIGN_CLASS[alignment]}`}>
      <div
        style={containerStyle}
        className={`group relative overflow-hidden border border-[var(--border)] bg-[var(--surface)] transition-all ${RADIUS_CLASS[radius]} ${ALIGN_CLASS[alignment]}`}
      >
        <img
          src={safeSrc}
          alt={resolvedAlt}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => {
            if (useDirect) {
              setDirectFailed(true);
            } else {
              markImageUrlFailed(safeSrc);
              setCandidateIdx((i) => i + 1);
            }
          }}
          style={imgStyle}
          className="block h-full w-full transition-transform duration-200"
        />

        {initial.adjustable !== false && (
          <button
            type="button"
            onClick={() => setShowControls((s) => !s)}
            aria-expanded={showControls}
            aria-label="Adjust image layout"
            className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--background)]/90 px-2 py-1 text-[11px] font-medium text-[var(--foreground)] opacity-0 backdrop-blur-sm transition-opacity hover:bg-[var(--surface)] focus:opacity-100 group-hover:opacity-100 cursor-pointer"
          >
            <Sliders className="h-3 w-3" strokeWidth={1.7} />
            <span>Adjust</span>
          </button>
        )}
      </div>

      {/* Inline caption + source attribution */}
      {(initial.caption || resolvedAttribution || initial.source) && (
        <figcaption
          className={`mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-[var(--muted)] ${
            alignment === 'center'
              ? 'justify-center'
              : alignment === 'right'
              ? 'justify-end'
              : 'justify-start'
          }`}
        >
          {initial.caption && <span className="text-[var(--foreground)]/85">{initial.caption}</span>}
          {resolvedAttribution && <span>{resolvedAttribution}</span>}
          <span className="rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] uppercase tracking-wider">
            {sourceLabel}
          </span>
        </figcaption>
      )}

      {/* Adaptive monochrome image manipulation toolbar */}
      {showControls && (
        <div className="mt-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-[11px] text-[var(--foreground)]">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {/* Width */}
            <label className="flex flex-col gap-1">
              <span className="flex justify-between text-[11px] text-[var(--muted)]">
                <span>Width</span>
                <span className="font-mono">{widthPct}%</span>
              </span>
              <input
                type="range"
                min={35}
                max={100}
                step={5}
                value={widthPct}
                onChange={(e) => setWidthPct(Number(e.target.value))}
                className="accent-[var(--accent)] cursor-pointer"
              />
            </label>

            {/* Crop / Zoom */}
            <label className="flex flex-col gap-1">
              <span className="flex justify-between text-[11px] text-[var(--muted)]">
                <span>Crop zoom</span>
                <span className="font-mono">{zoom.toFixed(1)}x</span>
              </span>
              <input
                type="range"
                min={1}
                max={2.4}
                step={0.1}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="accent-[var(--accent)] cursor-pointer"
              />
            </label>

            {/* Fit mode */}
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-[var(--muted)]">Fit</span>
              <div className="flex gap-1">
                {FIT_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setFit(opt)}
                    className={`rounded-md border px-2 py-1 text-[11px] capitalize cursor-pointer transition-colors ${
                      fit === opt
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--background)]'
                        : 'border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:bg-[var(--surface-secondary)]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Alignment */}
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-[var(--muted)]">Align</span>
              <div className="flex gap-1">
                {([
                  { id: 'left', icon: AlignLeft, label: 'Align left' },
                  { id: 'center', icon: AlignCenter, label: 'Align center' },
                  { id: 'right', icon: AlignRight, label: 'Align right' },
                ] as const).map(({ id, icon: Icon, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setAlignment(id)}
                    aria-label={label}
                    className={`rounded-md border p-1.5 cursor-pointer transition-colors ${
                      alignment === id
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--background)]'
                        : 'border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:bg-[var(--surface-secondary)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.65} />
                  </button>
                ))}
              </div>
            </div>

            {/* Aspect Ratio */}
            <div className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-[11px] text-[var(--muted)]">Aspect ratio</span>
              <div className="flex flex-wrap gap-1">
                {ASPECT_OPTIONS.map((ar) => (
                  <button
                    key={ar}
                    type="button"
                    onClick={() => setAspectRatio(ar)}
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-mono cursor-pointer transition-colors ${
                      aspectRatio === ar
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--background)]'
                        : 'border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:bg-[var(--surface-secondary)]'
                    }`}
                  >
                    {ar}
                  </button>
                ))}
              </div>
            </div>

            {/* Corner radius + Reset */}
            <div className="flex items-center justify-between gap-2 sm:col-span-2 pt-1 border-t border-[var(--border)]">
              <div className="flex items-center gap-1">
                <span className="mr-1 text-[11px] text-[var(--muted)]">Corners</span>
                {RADIUS_OPTIONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRadius(r)}
                    className={`rounded-md border px-2 py-0.5 text-[11px] uppercase cursor-pointer transition-colors ${
                      radius === r
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--background)]'
                        : 'border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:bg-[var(--surface-secondary)]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={resetControls}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-1 text-[11px] text-[var(--muted)] hover:text-[var(--foreground)] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" strokeWidth={1.65} />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Focal point quick selectors when zoomed */}
          {zoom > 1 && (
            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-2">
              <label className="flex flex-col gap-1">
                <span className="flex justify-between text-[11px] text-[var(--muted)]">
                  <span>Position X</span>
                  <span className="font-mono">{focalX}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={focalX}
                  onChange={(e) => setFocalX(Number(e.target.value))}
                  className="accent-[var(--accent)] cursor-pointer"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="flex justify-between text-[11px] text-[var(--muted)]">
                  <span>Position Y</span>
                  <span className="font-mono">{focalY}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={focalY}
                  onChange={(e) => setFocalY(Number(e.target.value))}
                  className="accent-[var(--accent)] cursor-pointer"
                />
              </label>
            </div>
          )}
        </div>
      )}
    </figure>
  );
};

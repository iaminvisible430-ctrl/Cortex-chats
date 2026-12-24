import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Shield, X } from 'lucide-react';
import { IUIIcon } from '../../icons/iconRegistry';
import { sanitizeImageUrl } from '../../security/securityBoundary';
import {
  CachedImageItem,
  fetchEntityImages,
  getCachedImagesSync,
} from '../../images/imageCache';
import { resolveSafeColorHex } from './RichMediaWidgets';
import {
  evaluateExpression,
  interpolateTemplate,
} from '../../runtime/capabilities/expressionEngine';

/* ---------------- SHARED HELPERS ---------------- */

const DEFAULT_SIDE_COLORS = ['#38BDF8', '#F87171', '#34D399', '#FBBF24'];

function resolveAccentColor(raw: unknown, index: number): string {
  return resolveSafeColorHex(raw) || DEFAULT_SIDE_COLORS[index % DEFAULT_SIDE_COLORS.length];
}

function useAnimatedNumber(rawValue: string | number): string {
  const str = String(rawValue ?? '');
  const match = str.match(/^([^0-9.-]*)(-?[0-9][0-9,]*(?:\.[0-9]+)?)(.*)$/);
  const [display, setDisplay] = useState(str);

  useEffect(() => {
    if (!match) {
      setDisplay(str);
      return;
    }
    const [, prefix, numRaw, suffix] = match;
    const hasComma = numRaw.includes(',');
    const decimals = numRaw.includes('.') ? numRaw.split('.')[1].length : 0;
    const target = Number(numRaw.replace(/,/g, ''));
    if (!Number.isFinite(target) || target === 0) {
      setDisplay(str);
      return;
    }

    const start = performance.now();
    const duration = 680;
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = target * eased;
      const formatted =
        decimals > 0
          ? current.toFixed(decimals)
          : Math.round(current).toString();
      const withCommas = hasComma
        ? Number(formatted).toLocaleString('en-US', {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
          })
        : formatted;
      setDisplay(`${prefix}${withCommas}${suffix}`);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDisplay(str);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [str]);

  return display;
}

const AnimatedHeroMetric: React.FC<{ value: string | number; color: string; className?: string }> = ({
  value,
  color,
  className = '',
}) => {
  const shown = useAnimatedNumber(value);
  return (
    <div
      className={`font-semibold tracking-tight tabular-nums leading-none ${className}`}
      style={{ color }}
    >
      {shown}
    </div>
  );
};

function useEntityPhoto(
  query?: string,
  directSrc?: string,
  photoIndex = 0
): { image: CachedImageItem | null; loading: boolean } {
  const safeDirect = sanitizeImageUrl(directSrc);
  const trimmedQuery = typeof query === 'string' ? query.trim() : '';

  const [fetchedList, setFetchedList] = useState<CachedImageItem[]>(() => {
    if (safeDirect || !trimmedQuery) return [];
    return getCachedImagesSync(trimmedQuery) || [];
  });
  const [loading, setLoading] = useState<boolean>(
    Boolean(!safeDirect && trimmedQuery && getCachedImagesSync(trimmedQuery) === null)
  );

  useEffect(() => {
    if (safeDirect || !trimmedQuery) {
      setLoading(false);
      return;
    }
    const cached = getCachedImagesSync(trimmedQuery);
    if (cached && cached.length > photoIndex) {
      setFetchedList(cached);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    fetchEntityImages(trimmedQuery, Math.max(6, photoIndex + 2), controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) {
          setFetchedList(list);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [trimmedQuery, safeDirect, photoIndex]);

  if (safeDirect) {
    return { image: { src: safeDirect, alt: trimmedQuery || 'Photo' }, loading: false };
  }
  if (fetchedList.length === 0) {
    return { image: null, loading };
  }
  const picked = fetchedList[photoIndex % fetchedList.length];
  return { image: picked, loading: false };
}

const PhotoLightbox: React.FC<{ image: CachedImageItem | null; onClose: () => void }> = ({
  image,
  onClose,
}) => {
  useEffect(() => {
    if (!image) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [image, onClose]);

  if (!image) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/92 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative flex max-w-3xl flex-col items-center gap-2.5"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close photo"
          className="absolute -top-2 -right-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
        <img
          src={image.src}
          alt={image.alt || 'Photo'}
          className="max-h-[78vh] w-auto max-w-full rounded-xl object-contain"
        />
        {image.alt && (
          <div className="text-[12px] text-white/70 text-center">
            {image.alt}
            {image.attribution ? ` · ${image.attribution}` : ''}
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------------- 1. VERSUS / COMPARISON CARDS ---------------- */

export interface VersusCardItem {
  name?: string;
  title?: string;
  subtitle?: string;
  query?: string;
  src?: string;
  photoIndex?: number;
  value?: string | number;
  metric?: string | number;
  label?: string;
  color?: string;
  accent?: string;
}

const VersusCardTile: React.FC<{
  item: VersusCardItem;
  index: number;
  layout: 'portrait' | 'trophy';
  defaultPhotoIndex: number;
  onOpenLightbox: (img: CachedImageItem) => void;
}> = ({ item, index, layout, defaultPhotoIndex, onOpenLightbox }) => {
  const title = String(item.name || item.title || '').trim();
  const accent = resolveAccentColor(item.color || item.accent, index);
  const photoIdx = typeof item.photoIndex === 'number' ? item.photoIndex : defaultPhotoIndex;
  const { image, loading } = useEntityPhoto(item.query || title, item.src, photoIdx);
  const value = item.value ?? item.metric;

  return (
    <div
      className={`flex flex-col ${
        layout === 'trophy'
          ? 'rounded-2xl border border-[var(--border)] bg-[var(--surface)]/55 p-3'
          : 'space-y-2.5'
      }`}
    >
      {(loading || image) && (
        <div
          className={`relative w-full overflow-hidden rounded-2xl bg-slate-200/60 dark:bg-white/[0.05] ${
            layout === 'trophy' ? 'aspect-[4/3]' : 'aspect-[4/5]'
          }`}
        >
          {loading && !image ? (
            <div className="h-full w-full animate-pulse bg-slate-300/50 dark:bg-white/[0.06]" />
          ) : image ? (
            <button
              type="button"
              onClick={() => onOpenLightbox(image)}
              className="group block h-full w-full cursor-pointer focus:outline-none"
              aria-label={`View photo of ${title}`}
            >
              <img
                src={image.src}
                alt={image.alt || title}
                loading="lazy"
                className="h-full w-full object-cover object-[center_18%] transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </button>
          ) : null}
        </div>
      )}

      <div className={layout === 'trophy' ? 'pt-3 space-y-1.5' : 'space-y-1.5'}>
        <div>
          <h4 className="text-[16px] sm:text-[18px] font-semibold tracking-tight text-[var(--foreground)] leading-snug">
            {title}
          </h4>
          {item.subtitle && (
            <p className="text-[12px] sm:text-[12.5px] text-[var(--muted)] leading-snug">
              {item.subtitle}
            </p>
          )}
        </div>

        {value !== undefined && String(value).trim() !== '' && (
          <div className="pt-0.5 space-y-1">
            <AnimatedHeroMetric
              value={value}
              color={accent}
              className="text-[32px] sm:text-[38px]"
            />
            {item.label && (
              <div className="text-[12px] text-[var(--muted)] leading-tight">
                {item.label}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const VersusCardsWidget: React.FC<{
  title?: string;
  subtitle?: string;
  items?: VersusCardItem[];
  layout?: 'portrait' | 'trophy';
  photoIndex?: number;
  headingFontFamily?: string;
}> = ({ title, subtitle, items = [], layout = 'portrait', photoIndex = 0, headingFontFamily }) => {
  const [lightboxImg, setLightboxImg] = useState<CachedImageItem | null>(null);
  const safeItems = useMemo(
    () =>
      Array.isArray(items)
        ? items.slice(0, 4).filter((it) => it && typeof it === 'object' && (it.name || it.title))
        : [],
    [items]
  );

  if (safeItems.length === 0) return null;
  const gridClass =
    safeItems.length === 1
      ? 'grid-cols-1'
      : safeItems.length === 2
      ? 'grid-cols-2'
      : 'grid-cols-2 sm:grid-cols-3';

  return (
    <div className="space-y-3">
      {(title || subtitle) && (
        <div className="space-y-0.5">
          {title && (
            <h3
              className="text-[20px] sm:text-[22px] font-bold tracking-tight text-[var(--foreground)]"
              style={headingFontFamily ? { fontFamily: headingFontFamily } : undefined}
            >
              {title}
            </h3>
          )}
          {subtitle && (
            <p className="text-[12.5px] sm:text-[13px] text-[var(--muted)]">{subtitle}</p>
          )}
        </div>
      )}

      <div className={`grid ${gridClass} gap-2.5 sm:gap-3.5`}>
        {safeItems.map((item, idx) => (
          <VersusCardTile
            key={`${item.name || item.title}-${idx}`}
            item={item}
            index={idx}
            layout={layout}
            defaultPhotoIndex={photoIndex}
            onOpenLightbox={setLightboxImg}
          />
        ))}
      </div>

      <PhotoLightbox image={lightboxImg} onClose={() => setLightboxImg(null)} />
    </div>
  );
};

/* ---------------- 2. ANIMATED METRIC BARS ---------------- */

export interface MetricBarEntry {
  label: string;
  value: number | string;
  display?: string;
  color?: string;
}

export interface MetricBarGroup {
  title?: string;
  bars?: MetricBarEntry[];
  items?: MetricBarEntry[];
  note?: string;
}

const METRIC_MULTI_PALETTE = [
  '#3B82F6', // Blue
  '#8B5CF6', // Violet
  '#F97316', // Orange
  '#10B981', // Emerald
  '#EF4444', // Red
  '#F59E0B', // Amber
  '#EC4899', // Pink
  '#6366F1', // Indigo
  '#06B6D4', // Cyan
  '#A855F7', // Purple
  '#14B8A6', // Teal
  '#F43F5E', // Rose
];

export const MetricBarsWidget: React.FC<{
  title?: string;
  subtitle?: string;
  groups?: MetricBarGroup[];
  bars?: MetricBarEntry[];
  note?: string;
  numbered?: boolean;
  state?: Record<string, any>;
  headingFontFamily?: string;
}> = ({ title, subtitle, groups, bars, note, numbered = false, state = {}, headingFontFamily }) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const normalizedGroups: MetricBarGroup[] = useMemo(() => {
    if (Array.isArray(groups) && groups.length > 0) {
      return groups
        .slice(0, 8)
        .filter((g) => g && (Array.isArray(g.bars) || Array.isArray(g.items)));
    }
    if (Array.isArray(bars) && bars.length > 0) {
      return [{ bars, note }];
    }
    return [];
  }, [groups, bars, note]);

  if (normalizedGroups.length === 0) return null;

  return (
    <div className="space-y-3">
      {(title || subtitle) && (
        <div className="space-y-0.5">
          {title && (
            <h3
              className="text-[17px] sm:text-[19px] font-bold tracking-tight text-[var(--foreground)]"
              style={headingFontFamily ? { fontFamily: headingFontFamily } : undefined}
            >
              {title}
            </h3>
          )}
          {subtitle && (
            <p className="text-[12px] text-[var(--muted)]">{subtitle}</p>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/55 p-4 sm:p-5 space-y-5">
        {normalizedGroups.map((group, gIdx) => {
          const list = (Array.isArray(group.bars) ? group.bars : group.items || []).slice(0, 16);
          const numericVals = list.map((b) => {
            const rawVal =
              typeof b.value === 'string' && state
                ? evaluateExpression(
                    b.value.startsWith('{{') && b.value.endsWith('}}')
                      ? b.value.slice(2, -2)
                      : b.value,
                    state
                  )
                : b.value;
            return Number(String(rawVal ?? 0).replace(/[^0-9.-]/g, '')) || 0;
          });
          const maxVal = Math.max(1, ...numericVals);

          return (
            <div
              key={gIdx}
              className={gIdx > 0 ? 'border-t border-[var(--border)] pt-4 space-y-3' : 'space-y-3'}
            >
              {group.title && (
                <h4 className="text-[14.5px] sm:text-[15.5px] font-semibold tracking-tight text-[var(--foreground)]">
                  {group.title}
                </h4>
              )}
              <div className="space-y-3">
                {list.map((entry, idx) => {
                  const rawNum = numericVals[idx];
                  const pct = Math.max(4, Math.min(100, (rawNum / maxVal) * 100));
                  const defaultColor = METRIC_MULTI_PALETTE[idx % METRIC_MULTI_PALETTE.length];
                  const barColor = entry.color ? resolveAccentColor(entry.color, idx) : defaultColor;

                  const rawDisplay =
                    entry.display !== undefined
                      ? entry.display
                      : typeof entry.value === 'string' && state
                      ? interpolateTemplate(entry.value, state)
                      : String(entry.value ?? '');
                  const shownVal = String(rawDisplay);

                  const rawLabel =
                    typeof entry.label === 'string' && state
                      ? interpolateTemplate(entry.label, state)
                      : String(entry.label ?? '');
                  const displayLabel = numbered ? `${idx + 1}. ${rawLabel}` : rawLabel;

                  return (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-[13.5px] sm:text-[14px]">
                        <span className="font-medium text-[var(--foreground)]">
                          {displayLabel}
                        </span>
                        <span className="font-semibold tabular-nums text-[var(--foreground)]">
                          {shownVal}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/[0.08]">
                        <div
                          className="h-full rounded-full transition-all duration-700 ease-out"
                          style={{
                            width: mounted ? `${pct}%` : '0%',
                            backgroundColor: barColor,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              {group.note && (
                <p className="text-[12px] leading-relaxed text-[var(--muted)]">{group.note}</p>
              )}
            </div>
          );
        })}

        {note && Array.isArray(groups) && groups.length > 0 && (
          <p className="border-t border-[var(--border)] pt-3 text-[12px] leading-relaxed text-[var(--muted)]">
            {note}
          </p>
        )}
      </div>
    </div>
  );
};

/* ---------------- 3. MEDIA-SPLIT PROFILE CARDS ---------------- */

export interface ProfileCardEntry {
  title?: string;
  name?: string;
  badge?: string;
  tag?: string;
  color?: string;
  query?: string;
  src?: string;
  photoIndex?: number;
  points?: string[];
  bullets?: string[];
  description?: string;
}

const SingleProfileSplit: React.FC<{
  profile: ProfileCardEntry;
  index: number;
  onOpenLightbox: (img: CachedImageItem) => void;
}> = ({ profile, index, onOpenLightbox }) => {
  const title = String(profile.title || profile.name || '').trim();
  const accent = resolveAccentColor(profile.color, index);
  const badge = profile.badge || profile.tag;
  const points = Array.isArray(profile.points)
    ? profile.points
    : Array.isArray(profile.bullets)
    ? profile.bullets
    : [];
  const { image, loading } = useEntityPhoto(
    profile.query || title.split(/[—–-]/)[0]?.trim(),
    profile.src,
    typeof profile.photoIndex === 'number' ? profile.photoIndex : 2
  );

  return (
    <div className="flex items-start gap-3.5 sm:gap-4">
      {(loading || image) && (
        <div className="relative w-[108px] sm:w-[136px] shrink-0 overflow-hidden rounded-2xl aspect-[3/4] bg-slate-200/60 dark:bg-white/[0.05]">
          {loading && !image ? (
            <div className="h-full w-full animate-pulse bg-slate-300/50 dark:bg-white/[0.06]" />
          ) : image ? (
            <button
              type="button"
              onClick={() => onOpenLightbox(image)}
              className="group block h-full w-full cursor-pointer focus:outline-none"
              aria-label={`View photo of ${title}`}
            >
              <img
                src={image.src}
                alt={image.alt || title}
                loading="lazy"
                className="h-full w-full object-cover object-[center_20%] transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </button>
          ) : null}
        </div>
      )}

      <div className="min-w-0 flex-1 space-y-2">
        {title && (
          <h4 className="text-[16px] sm:text-[17.5px] font-semibold tracking-tight leading-snug text-[var(--foreground)]">
            {title}
          </h4>
        )}
        {badge && (
          <span
            className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-medium"
            style={{
              backgroundColor: `${accent}24`,
              color: accent,
            }}
          >
            {badge}
          </span>
        )}
        {profile.description && (
          <p className="text-[13px] leading-relaxed text-[var(--foreground)]/85">
            {profile.description}
          </p>
        )}
        {points.length > 0 && (
          <ul className="space-y-1.5 text-[13.5px] sm:text-[14px] leading-snug text-[var(--foreground)]/90">
            {points.slice(0, 7).map((pt, pIdx) => (
              <li key={pIdx} className="flex items-start gap-2">
                <span
                  className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--foreground)]/75"
                  aria-hidden="true"
                />
                <span>{String(pt)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export const ProfileCardWidget: React.FC<{
  title?: string;
  profiles?: ProfileCardEntry[];
  items?: ProfileCardEntry[];
  name?: string;
  badge?: string;
  tag?: string;
  color?: string;
  query?: string;
  src?: string;
  photoIndex?: number;
  points?: string[];
  bullets?: string[];
  description?: string;
  headingFontFamily?: string;
}> = ({
  title,
  profiles,
  items,
  name,
  badge,
  tag,
  color,
  query,
  src,
  photoIndex,
  points,
  bullets,
  description,
  headingFontFamily,
}) => {
  const [lightboxImg, setLightboxImg] = useState<CachedImageItem | null>(null);

  const list: ProfileCardEntry[] = useMemo(() => {
    if (Array.isArray(profiles) && profiles.length > 0) return profiles.slice(0, 6);
    if (Array.isArray(items) && items.length > 0) return items.slice(0, 6);
    if (title || name || (Array.isArray(points) && points.length > 0) || query || src) {
      return [{ title: name || title, badge, tag, color, query, src, photoIndex, points, bullets, description }];
    }
    return [];
  }, [profiles, items, title, name, badge, tag, color, query, src, photoIndex, points, bullets, description]);

  if (list.length === 0) return null;
  const showHeader = Boolean(title && (Array.isArray(profiles) || Array.isArray(items)));

  return (
    <div className="space-y-4">
      {showHeader && (
        <h3
          className="text-[19px] sm:text-[21px] font-bold tracking-tight text-[var(--foreground)]"
          style={headingFontFamily ? { fontFamily: headingFontFamily } : undefined}
        >
          {title}
        </h3>
      )}
      <div className="space-y-5">
        {list.map((prof, idx) => (
          <SingleProfileSplit
            key={`${prof.title || prof.name || idx}`}
            profile={prof}
            index={idx}
            onOpenLightbox={setLightboxImg}
          />
        ))}
      </div>
      <PhotoLightbox image={lightboxImg} onClose={() => setLightboxImg(null)} />
    </div>
  );
};

/* ---------------- 4. INTERACTIVE ERA TIMELINE SWITCHER ---------------- */

export interface TimelineMilestone {
  year?: string;
  time?: string;
  text?: string;
  description?: string;
  title?: string;
}

export interface TimelineTrack {
  name?: string;
  label?: string;
  color?: string;
  events?: TimelineMilestone[];
  items?: TimelineMilestone[];
}

export interface TimelinePeriod {
  label?: string;
  range?: string;
  title?: string;
  subtitle?: string;
  leftTitle?: string;
  leftColor?: string;
  leftEvents?: TimelineMilestone[];
  rightTitle?: string;
  rightColor?: string;
  rightEvents?: TimelineMilestone[];
  tracks?: TimelineTrack[];
  events?: TimelineMilestone[];
  items?: TimelineMilestone[];
}

export const InteractiveTimelineWidget: React.FC<{
  title?: string;
  subtitle?: string;
  periods?: TimelinePeriod[];
  eras?: TimelinePeriod[];
  initialIndex?: number;
  headingFontFamily?: string;
}> = ({ title, subtitle, periods, eras, initialIndex = 0, headingFontFamily }) => {
  const safePeriods = useMemo(() => {
    const raw = Array.isArray(periods) && periods.length > 0 ? periods : Array.isArray(eras) ? eras : [];
    return raw.slice(0, 10).filter((p) => p && typeof p === 'object');
  }, [periods, eras]);

  const [activeIdx, setActiveIdx] = useState(() =>
    Math.max(0, Math.min(Math.max(0, safePeriods.length - 1), initialIndex))
  );

  const current = safePeriods.length > 0 ? safePeriods[Math.min(activeIdx, safePeriods.length - 1)] : null;

  const tracks: TimelineTrack[] = useMemo(() => {
    if (!current) return [];
    if (Array.isArray(current.tracks) && current.tracks.length > 0) {
      return current.tracks.slice(0, 2);
    }
    if (Array.isArray(current.leftEvents) || Array.isArray(current.rightEvents)) {
      const arr: TimelineTrack[] = [];
      if (Array.isArray(current.leftEvents)) {
        arr.push({
          name: current.leftTitle || 'Side A',
          color: current.leftColor || '#38BDF8',
          events: current.leftEvents,
        });
      }
      if (Array.isArray(current.rightEvents)) {
        arr.push({
          name: current.rightTitle || 'Side B',
          color: current.rightColor || '#F87171',
          events: current.rightEvents,
        });
      }
      return arr;
    }
    const single = current.events || current.items || [];
    if (Array.isArray(single) && single.length > 0) {
      return [{ events: single }];
    }
    return [];
  }, [current]);

  if (!current || safePeriods.length === 0) return null;

  const renderMilestone = (m: TimelineMilestone, idx: number) => {
    const yr = m.year || m.time;
    const body = m.text || m.description || m.title || '';
    return (
      <li key={idx} className="text-[13px] sm:text-[13.5px] leading-snug text-[var(--foreground)]/90">
        {yr && <strong className="font-semibold text-[var(--foreground)]">{yr} — </strong>}
        <span>{body}</span>
      </li>
    );
  };

  return (
    <div className="space-y-3">
      {(title || subtitle) && (
        <div className="space-y-0.5">
          {title && (
            <h3
              className="text-[19px] sm:text-[21px] font-bold tracking-tight text-[var(--foreground)]"
              style={headingFontFamily ? { fontFamily: headingFontFamily } : undefined}
            >
              {title}
            </h3>
          )}
          {subtitle && (
            <p className="text-[13px] leading-relaxed text-[var(--foreground)]/80">{subtitle}</p>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/55 p-4 space-y-4">
        {/* Era selector pills with radio dot */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2" role="tablist" aria-label={title || 'Timeline periods'}>
          {safePeriods.map((period, idx) => {
            const isActive = idx === activeIdx;
            const pillLabel = period.label || period.range || `Period ${idx + 1}`;
            return (
              <button
                key={`${pillLabel}-${idx}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveIdx(idx)}
                className={`inline-flex items-center gap-2 text-[14px] cursor-pointer transition-colors ${
                  isActive
                    ? 'font-semibold text-[var(--foreground)]'
                    : 'font-normal text-[var(--muted)] hover:text-[var(--foreground)]'
                }`}
              >
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded-full border transition-colors ${
                    isActive
                      ? 'border-[var(--foreground)] bg-[var(--foreground)]'
                      : 'border-[var(--muted)]/70 bg-transparent'
                  }`}
                >
                  {isActive && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--background)]" />
                  )}
                </span>
                <span>{pillLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Highlighted era header */}
        <div
          key={`era-${activeIdx}`}
          className="rounded-xl bg-black/[0.04] dark:bg-white/[0.06] px-4 py-3 space-y-1 animate-[fadeIn_0.25s_ease-out]"
        >
          {current.range && (
            <div className="text-[22px] sm:text-[25px] font-bold tracking-tight tabular-nums text-[var(--foreground)] leading-tight">
              {current.range}
            </div>
          )}
          {(current.title || current.subtitle) && (
            <div className="text-[13.5px] sm:text-[14px] font-medium text-[var(--foreground)]/90">
              {current.title || current.subtitle}
            </div>
          )}
        </div>

        {/* Parallel comparison or single track milestones */}
        {tracks.length > 0 && (
          <div className={`grid ${tracks.length >= 2 ? 'grid-cols-2 gap-4' : 'grid-cols-1 gap-2'}`}>
            {tracks.map((track, tIdx) => {
              const tColor = resolveAccentColor(track.color, tIdx);
              const tName = track.name || track.label;
              const events = (track.events || track.items || []).slice(0, 8);
              return (
                <div key={tIdx} className="space-y-2 min-w-0">
                  {tName && (
                    <div
                      className="text-[12px] font-semibold uppercase tracking-[0.06em]"
                      style={{ color: tColor }}
                    >
                      {tName}
                    </div>
                  )}
                  <ul className="space-y-2">
                    {events.map((ev, eIdx) => renderMilestone(ev, eIdx))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom Previous / Period X of N / Next bar */}
        {safePeriods.length > 1 && (
          <div className="flex items-center justify-between border-t border-[var(--border)] pt-3 text-[12.5px]">
            <button
              type="button"
              disabled={activeIdx === 0}
              onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--background)]/60 px-3 py-1.5 font-medium text-[var(--foreground)] disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[var(--surface-secondary)] cursor-pointer transition-colors"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>

            <span className="text-[12px] text-[var(--muted)] tabular-nums">
              Period {activeIdx + 1} of {safePeriods.length}
            </span>

            <button
              type="button"
              disabled={activeIdx >= safePeriods.length - 1}
              onClick={() => setActiveIdx((i) => Math.min(safePeriods.length - 1, i + 1))}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--background)]/60 px-3 py-1.5 font-medium text-[var(--foreground)] disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[var(--surface-secondary)] cursor-pointer transition-colors"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------------- 5. CAREER / CLUB JOURNEY LIST ---------------- */

export interface JourneyStop {
  name?: string;
  title?: string;
  period?: string;
  years?: string;
  detail?: string;
  subtitle?: string;
  badge?: string;
  color?: string;
  icon?: string;
}

export interface JourneyGroup {
  title?: string;
  name?: string;
  color?: string;
  items?: JourneyStop[];
  stops?: JourneyStop[];
  clubs?: JourneyStop[];
}

export const JourneyListWidget: React.FC<{
  title?: string;
  subtitle?: string;
  groups?: JourneyGroup[];
  items?: JourneyStop[];
  headingFontFamily?: string;
}> = ({ title, subtitle, groups, items, headingFontFamily }) => {
  const safeGroups: JourneyGroup[] = useMemo(() => {
    if (Array.isArray(groups) && groups.length > 0) {
      return groups.slice(0, 6);
    }
    if (Array.isArray(items) && items.length > 0) {
      return [{ items }];
    }
    return [];
  }, [groups, items]);

  if (safeGroups.length === 0) return null;

  return (
    <div className="space-y-3">
      {(title || subtitle) && (
        <div className="space-y-0.5">
          {title && (
            <h3
              className="text-[19px] sm:text-[21px] font-bold tracking-tight text-[var(--foreground)]"
              style={headingFontFamily ? { fontFamily: headingFontFamily } : undefined}
            >
              {title}
            </h3>
          )}
          {subtitle && <p className="text-[12.5px] text-[var(--muted)]">{subtitle}</p>}
        </div>
      )}

      <div className="space-y-4">
        {safeGroups.map((group, gIdx) => {
          const groupTitle = group.title || group.name;
          const groupAccent = resolveAccentColor(group.color, gIdx);
          const list = (group.items || group.stops || group.clubs || []).slice(0, 12);
          if (list.length === 0) return null;

          return (
            <div
              key={gIdx}
              className={gIdx > 0 ? 'border-t border-[var(--border)] pt-4 space-y-2.5' : 'space-y-2.5'}
            >
              {groupTitle && (
                <h4 className="text-[15px] sm:text-[16px] font-semibold tracking-tight text-[var(--foreground)]">
                  {groupTitle}
                </h4>
              )}
              <ul className="space-y-2.5">
                {list.map((stop, sIdx) => {
                  const stopName = String(stop.name || stop.title || '');
                  const stopColor = resolveSafeColorHex(stop.color) || groupAccent;
                  const meta = [stop.period || stop.years, stop.detail || stop.subtitle]
                    .filter(Boolean)
                    .join(' · ');
                  return (
                    <li key={sIdx} className="flex items-center gap-3">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold"
                        style={{
                          borderColor: `${stopColor}45`,
                          backgroundColor: `${stopColor}18`,
                          color: stopColor,
                        }}
                      >
                        {stop.icon ? (
                          <IUIIcon name={stop.icon} size={15} />
                        ) : stop.badge ? (
                          stop.badge.slice(0, 3).toUpperCase()
                        ) : (
                          <Shield className="h-4 w-4" strokeWidth={1.8} />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[14.5px] sm:text-[15px] font-semibold text-[var(--foreground)] leading-tight truncate">
                          {stopName}
                        </div>
                        {meta && (
                          <div className="text-[12px] sm:text-[12.5px] text-[var(--muted)] leading-snug">
                            {meta}
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- 6. VERDICT / DEBATE SUMMARY CARD ---------------- */

export interface VerdictSide {
  name?: string;
  title?: string;
  badge?: string;
  color?: string;
  points?: string[];
  bullets?: string[];
}

export const VerdictCardWidget: React.FC<{
  title?: string;
  sides?: VerdictSide[];
  conclusion?: string;
  summary?: string;
  headingFontFamily?: string;
}> = ({ title, sides = [], conclusion, summary, headingFontFamily }) => {
  const safeSides = useMemo(
    () =>
      Array.isArray(sides)
        ? sides.slice(0, 4).filter((s) => s && typeof s === 'object' && (s.name || s.title))
        : [],
    [sides]
  );

  if (safeSides.length === 0 && !conclusion && !summary) return null;
  const finalLine = conclusion || summary;

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/55 p-4 sm:p-5 space-y-4">
        {title && (
          <h3
            className="text-[19px] sm:text-[21px] font-bold tracking-tight text-[var(--foreground)]"
            style={headingFontFamily ? { fontFamily: headingFontFamily } : undefined}
          >
            {title}
          </h3>
        )}

        <div className="space-y-4">
          {safeSides.map((side, idx) => {
            const sideColor = resolveAccentColor(side.color, idx);
            const list = (Array.isArray(side.points) ? side.points : side.bullets || []).slice(0, 8);
            return (
              <div
                key={idx}
                className={idx > 0 ? 'border-t border-[var(--border)] pt-3.5 space-y-2' : 'space-y-2'}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-[15.5px] sm:text-[16.5px] font-semibold text-[var(--foreground)]">
                    {side.name || side.title}
                  </h4>
                  {side.badge && (
                    <span
                      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                      style={{
                        backgroundColor: `${sideColor}22`,
                        color: sideColor,
                      }}
                    >
                      {side.badge}
                    </span>
                  )}
                </div>
                {list.length > 0 && (
                  <ul className="space-y-1.5 text-[13.5px] sm:text-[14px] leading-snug text-[var(--foreground)]/90">
                    {list.map((pt, pIdx) => (
                      <li key={pIdx} className="flex items-start gap-2">
                        <span
                          className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--foreground)]/80"
                          aria-hidden="true"
                        />
                        <span>{String(pt)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {finalLine && (
        <p className="text-[14px] sm:text-[14.5px] leading-relaxed text-[var(--foreground)]/90">
          <strong className="font-semibold text-[var(--foreground)]">My conclusion: </strong>
          {finalLine}
        </p>
      )}
    </div>
  );
};

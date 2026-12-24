import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ExternalLink,
  Image as ImageIcon,
  MapPin,
  Sparkles,
  X,
} from 'lucide-react';
import { IUIIcon } from '../../icons/iconRegistry';
import { sanitizeExternalHref, sanitizeImageUrl } from '../../security/securityBoundary';
import {
  CachedImageItem,
  fetchEntityImages,
  getCachedImagesSync,
  markImageUrlFailed,
} from '../../images/imageCache';

/* ---------------- SHARED THUMBNAIL + LIGHTBOX ---------------- */

const SideSquarePhoto: React.FC<{
  query?: string;
  src?: string;
  alt: string;
  isPlace?: boolean;
  onOpen: (img: CachedImageItem) => void;
}> = ({ query, src, alt, isPlace = false, onOpen }) => {
  const safeDirect = sanitizeImageUrl(src);
  const trimmedQuery = typeof query === 'string' ? query.trim() : '';

  const [fetched, setFetched] = useState<CachedImageItem[]>(() =>
    !safeDirect && trimmedQuery ? getCachedImagesSync(trimmedQuery) || [] : []
  );
  const [loading, setLoading] = useState<boolean>(
    Boolean(!safeDirect && trimmedQuery && getCachedImagesSync(trimmedQuery) === null)
  );
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [directFailed, setDirectFailed] = useState(false);

  useEffect(() => {
    setCandidateIdx(0);
    setDirectFailed(false);
    if (safeDirect || !trimmedQuery) {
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
  }, [safeDirect, trimmedQuery]);

  const useDirect = Boolean(safeDirect && !directFailed);
  const img: CachedImageItem | null = useDirect
    ? { src: safeDirect!, alt }
    : fetched[candidateIdx] || null;

  if (loading && !img) {
    return (
      <div className="h-[92px] w-[92px] sm:h-[110px] sm:w-[110px] shrink-0 rounded-2xl bg-slate-200/70 dark:bg-white/[0.07] animate-pulse" />
    );
  }

  if (!img) {
    return (
      <div className="flex h-[92px] w-[92px] sm:h-[110px] sm:w-[110px] shrink-0 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--muted)]">
        {isPlace ? (
          <MapPin className="h-6 w-6 opacity-60" strokeWidth={1.6} />
        ) : (
          <ImageIcon className="h-6 w-6 opacity-60" strokeWidth={1.6} />
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onOpen(img)}
      aria-label={`View photo of ${alt}`}
      className="group relative h-[92px] w-[92px] sm:h-[110px] sm:w-[110px] shrink-0 overflow-hidden rounded-2xl bg-slate-200/60 dark:bg-white/[0.05] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
    >
      <img
        src={img.src}
        alt={img.alt || alt}
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => {
          if (useDirect) {
            setDirectFailed(true);
          } else {
            markImageUrlFailed(img.src);
            setCandidateIdx((i) => i + 1);
          }
        }}
        className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.04]"
      />
    </button>
  );
};

/* ---------------- 1. MEDIA LIST (IMAGE ONE SIDE + TEXT WITH IT) ---------------- */

export interface MediaListItem {
  title?: string;
  name?: string;
  time?: string;
  slot?: string;
  badge?: string;
  location?: string;
  area?: string;
  duration?: string;
  subtitle?: string;
  description?: string;
  summary?: string;
  highlight?: string;
  whyVisit?: string;
  highlightLabel?: string;
  query?: string;
  src?: string;
  image?: string;
  url?: string;
  mapsUrl?: string;
  accent?: 'green' | 'neutral' | 'blue';
  prompt?: string;
}

function synthesizeVisualStepQuery(
  item: MediaListItem,
  cleanName: string,
  listTitle?: string,
  topicProp?: string
): string {
  const explicit = typeof item.query === 'string' ? item.query.trim() : '';
  if (explicit && explicit.split(/\s+/).length >= 3) {
    return explicit;
  }

  const topicContext = (topicProp || listTitle || '')
    .replace(/\b(step-by-step|step by step|instructions|guide|tutorial|steps|how to make|recipe for)\b/gi, '')
    .trim();

  const titleLower = cleanName.toLowerCase();
  const descLower = (item.description || item.summary || '').toLowerCase();
  const combined = `${titleLower} ${descLower}`;

  // Culinary / Cooking / Baking heuristics
  if (/preheat|oven|grease|parchment|line\b|baking pan|cake tin|baking sheet|prep\b/i.test(combined)) {
    return `${topicContext} grease baking tin parchment paper`.trim();
  }
  if (/dry ingredient|flour|cocoa|sift|baking powder|baking soda|dry\b/i.test(combined)) {
    return `${topicContext} sift flour cocoa powder mixing bowl`.trim();
  }
  if (/wet ingredient|whisk|egg|eggs|milk|oil|vanilla|wet\b/i.test(combined)) {
    return `${topicContext} whisk eggs milk oil batter bowl`.trim();
  }
  if (/hot water|warm water|pour.*water|water.*batter|water\b/i.test(combined)) {
    return `${topicContext} mixing batter bowl hot water`.trim();
  }
  if (/pour.*pan|pour.*tin|pour.*batter|batter.*pan|into the (pan|tin)|bake for/i.test(combined)) {
    return `${topicContext} pouring batter round baking pan`.trim();
  }
  if (/cool|frost|frosting|ganache|wire rack|icing|glaze|decorate/i.test(combined)) {
    return `${topicContext} frosted cake ganache slice plate`.trim();
  }
  if (/slice|serve|plated|enjoy|portion/i.test(combined)) {
    return `${topicContext} slice on plate`.trim();
  }

  // Fitness / Workout heuristics
  if (/warmup|stretch|mobil/i.test(combined)) {
    return `${topicContext} warmup dynamic stretch exercise`.trim();
  }
  if (/pushup|press|chest/i.test(combined)) {
    return `${topicContext} pushups exercise workout`.trim();
  }
  if (/squat|lunge|leg/i.test(combined)) {
    return `${topicContext} squats workout exercise`.trim();
  }

  // Fallback: combine topic and explicit query or clean name
  if (explicit) {
    return topicContext ? `${topicContext} ${explicit}` : explicit;
  }
  return topicContext ? `${topicContext} ${cleanName}` : cleanName;
}

export const MediaListWidget: React.FC<{
  title?: string;
  subtitle?: string;
  topic?: string;
  dish?: string;
  items?: MediaListItem[];
  footerNote?: string;
  numbered?: boolean;
  showMaps?: boolean;
  onSendPrompt?: (prompt: string) => void;
  headingFontFamily?: string;
}> = ({
  title,
  subtitle,
  topic,
  dish,
  items = [],
  footerNote,
  numbered = true,
  showMaps,
  onSendPrompt,
  headingFontFamily,
}) => {
  const [lightboxImg, setLightboxImg] = useState<CachedImageItem | null>(null);

  useEffect(() => {
    if (!lightboxImg) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImg(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxImg]);

  const safeItems = useMemo(() => {
    if (!Array.isArray(items)) return [];
    return items
      .slice(0, 16)
      .filter((it) => it && typeof it === 'object' && (it.title || it.name || it.description));
  }, [items]);

  if (safeItems.length === 0) return null;

  const resolvedTopic = topic || dish;

  return (
    <div className="space-y-3 text-[var(--foreground)]">
      {(title || subtitle) && (
        <div className="space-y-1">
          {title && (
            <h3
              className="text-[19px] sm:text-[21px] font-bold tracking-tight text-[var(--foreground)]"
              style={headingFontFamily ? { fontFamily: headingFontFamily } : undefined}
            >
              {title}
            </h3>
          )}
          {subtitle && (
            <p className="text-[13px] sm:text-[13.5px] leading-relaxed text-[var(--muted)]">
              {subtitle}
            </p>
          )}
        </div>
      )}

      <div className="divide-y divide-[var(--border)]">
        {safeItems.map((item, idx) => {
          const rawTitle = String(item.title || item.name || `Step ${idx + 1}`).trim();
          const cleanName = rawTitle.replace(/^\d+\.\s*/, '');
          const alreadyNumbered = /^\d+\.\s/.test(rawTitle);
          const displayTitle = numbered && !alreadyNumbered ? `${idx + 1}. ${rawTitle}` : rawTitle;
          const timeTag = item.time || item.slot || item.badge;
          const metaLine =
            item.subtitle ||
            [item.location || item.area, item.duration].filter(Boolean).join(' · ');
          const bodyText = item.description || item.summary;
          const highlightText = item.highlight || item.whyVisit;
          const highlightPrefix = item.highlightLabel || (item.highlight ? 'Tip' : 'Why visit');
          const isGreenBadge =
            item.accent === 'green' || (item.accent === undefined && (idx === 0 || idx === safeItems.length - 1));
          const hasPlaceMeta = Boolean(item.mapsUrl || item.url || item.location || item.area);
          const renderMapsLink = showMaps === true || (showMaps !== false && hasPlaceMeta);
          const mapsHref = sanitizeExternalHref(item.mapsUrl || item.url);
          const placeSearchHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            [cleanName, item.location || item.area].filter(Boolean).join(' ')
          )}`;
          const resolvedHref = mapsHref || placeSearchHref;
          const visualStepQuery = synthesizeVisualStepQuery(item, cleanName, title, resolvedTopic);

          return (
            <div
              key={`${rawTitle}-${idx}`}
              className="flex items-start gap-3.5 sm:gap-4 py-4 first:pt-1 last:pb-1"
            >
              <SideSquarePhoto
                query={visualStepQuery}
                src={item.src || item.image}
                alt={rawTitle}
                isPlace={renderMapsLink}
                onOpen={setLightboxImg}
              />

              <div className="min-w-0 flex-1 space-y-1.5">
                {timeTag && (
                  <div>
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11.5px] font-medium tabular-nums ${
                        isGreenBadge
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-[var(--surface-secondary)] text-[var(--muted)]'
                      }`}
                    >
                      {timeTag}
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  {onSendPrompt ? (
                    <button
                      type="button"
                      onClick={() =>
                        onSendPrompt(
                          item.prompt ||
                            (renderMapsLink
                              ? `Tell me visitor tips, ticket info, and nearby food spots for ${cleanName}.`
                              : `Give helpful technique tips and details for "${cleanName}".`)
                        )
                      }
                      className={`text-left text-[15.5px] sm:text-[16.5px] font-semibold tracking-tight text-[var(--foreground)] hover:text-[#0284C7] dark:hover:text-[#38BDF8] transition-colors cursor-pointer ${
                        renderMapsLink
                          ? 'underline decoration-dotted decoration-[var(--muted)]/75 underline-offset-4'
                          : ''
                      }`}
                    >
                      {displayTitle}
                    </button>
                  ) : renderMapsLink ? (
                    <a
                      href={resolvedHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[15.5px] sm:text-[16.5px] font-semibold tracking-tight text-[var(--foreground)] underline decoration-dotted decoration-[var(--muted)]/75 underline-offset-4 hover:text-[#0284C7] dark:hover:text-[#38BDF8] transition-colors"
                    >
                      {displayTitle}
                    </a>
                  ) : (
                    <h4 className="text-[15.5px] sm:text-[16.5px] font-semibold tracking-tight text-[var(--foreground)]">
                      {displayTitle}
                    </h4>
                  )}

                  {renderMapsLink && (
                    <a
                      href={resolvedHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-[var(--muted)] hover:bg-[var(--surface-secondary)] hover:text-[var(--foreground)] transition-colors"
                      title={`Open ${cleanName} in Google Maps`}
                    >
                      <MapPin className="h-3 w-3" strokeWidth={1.8} />
                      <span>Maps</span>
                      <ExternalLink className="h-2.5 w-2.5 opacity-70" />
                    </a>
                  )}
                </div>

                {metaLine && (
                  <div className="text-[12.5px] text-[var(--muted)] leading-snug">
                    {metaLine}
                  </div>
                )}

                {bodyText && (
                  <p className="text-[13.5px] sm:text-[14px] leading-relaxed text-[var(--foreground)]/88">
                    {bodyText}
                  </p>
                )}

                {highlightText && (
                  <p className="text-[13.5px] sm:text-[14px] leading-relaxed text-[var(--foreground)]/90">
                    <strong className="font-semibold text-[var(--foreground)]">
                      {highlightPrefix}:{' '}
                    </strong>
                    <span>{highlightText}</span>
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {footerNote && (
        <p className="pt-1 text-[12.5px] italic leading-relaxed text-[var(--muted)]">
          {footerNote}
        </p>
      )}

      {lightboxImg && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/92 p-4 backdrop-blur-md"
          onClick={() => setLightboxImg(null)}
        >
          <div
            className="relative flex max-w-3xl flex-col items-center gap-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxImg(null)}
              aria-label="Close photo"
              className="absolute -top-2 -right-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={lightboxImg.src}
              alt={lightboxImg.alt || 'Photo'}
              className="max-h-[78vh] w-auto max-w-full rounded-xl object-contain"
            />
            {lightboxImg.alt && (
              <div className="text-[12px] text-white/75 text-center">
                {lightboxImg.alt}
                {lightboxImg.attribution ? ` · ${lightboxImg.attribution}` : ''}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- 2. AT-A-GLANCE 2x2 SUMMARY PANEL ---------------- */

export interface StatGroupItem {
  label: string;
  value: string | number;
  subtitle?: string;
}

export const StatGroupWidget: React.FC<{
  title?: string;
  items?: StatGroupItem[];
  headingFontFamily?: string;
}> = ({ title, items = [], headingFontFamily }) => {
  const safeItems = useMemo(
    () =>
      Array.isArray(items)
        ? items.slice(0, 8).filter((it) => it && typeof it === 'object' && it.label)
        : [],
    [items]
  );

  if (safeItems.length === 0) return null;

  return (
    <div className="space-y-3 text-[var(--foreground)]">
      {title && (
        <h3
          className="text-[19px] sm:text-[21px] font-bold tracking-tight text-[var(--foreground)]"
          style={headingFontFamily ? { fontFamily: headingFontFamily } : undefined}
        >
          {title}
        </h3>
      )}

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/70 p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-x-6 gap-y-5">
          {safeItems.map((item, idx) => (
            <div key={idx} className="min-w-0 space-y-1">
              <div className="text-[12.5px] text-[var(--muted)] leading-snug truncate">
                {item.label}
              </div>
              <div className="text-[22px] sm:text-[25px] font-semibold tracking-tight tabular-nums leading-tight text-[var(--foreground)]">
                {String(item.value ?? '—')}
              </div>
              {item.subtitle && (
                <div className="text-[11.5px] text-[var(--muted)] leading-snug">
                  {item.subtitle}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------- 3. CUSTOM TEXT PROMPTING & PREFERENCE BUILDER ---------------- */

export type PromptQuestionType = 'radio' | 'select' | 'dropdown' | 'checkbox' | 'multiselect' | 'text';

export interface PromptOption {
  label: string;
  value: string;
}

export interface PromptQuestion {
  id?: string;
  key?: string;
  label?: string;
  question?: string;
  title?: string;
  type?: PromptQuestionType;
  options?: Array<string | PromptOption>;
  defaultValue?: string | string[];
  placeholder?: string;
  allowCustomOption?: boolean;
}

function normalizeOptions(raw?: Array<string | PromptOption>): PromptOption[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((o) =>
      typeof o === 'object' && o
        ? { label: String(o.label ?? o.value ?? ''), value: String(o.value ?? o.label ?? '') }
        : { label: String(o), value: String(o) }
    )
    .filter((o) => o.label.trim().length > 0);
}

export const PromptBuilderWidget: React.FC<{
  title?: string;
  subtitle?: string;
  questions?: PromptQuestion[];
  fields?: PromptQuestion[];
  submitLabel?: string;
  buttonLabel?: string;
  promptPrefix?: string;
  allowCustomNote?: boolean;
  customNotePlaceholder?: string;
  onSendPrompt?: (prompt: string) => void;
  headingFontFamily?: string;
}> = ({
  title,
  subtitle,
  questions,
  fields,
  submitLabel,
  buttonLabel,
  promptPrefix = 'Update my plan with these preferences:',
  allowCustomNote = true,
  customNotePlaceholder = 'Any custom route tweak, stop, or extra request (optional)...',
  onSendPrompt,
  headingFontFamily,
}) => {
  const safeQuestions = useMemo(() => {
    const src = Array.isArray(questions) && questions.length > 0 ? questions : Array.isArray(fields) ? fields : [];
    return src.slice(0, 10).filter((q) => q && typeof q === 'object');
  }, [questions, fields]);

  const [answers, setAnswers] = useState<Record<string, string | string[]>>(() => {
    const initial: Record<string, string | string[]> = {};
    safeQuestions.forEach((q, idx) => {
      const qKey = String(q.id || q.key || `q_${idx}`);
      const opts = normalizeOptions(q.options);
      const qType = q.type || (opts.length > 0 ? 'radio' : 'text');
      if (q.defaultValue !== undefined) {
        initial[qKey] = q.defaultValue;
      } else if (qType === 'checkbox' || qType === 'multiselect') {
        initial[qKey] = opts.length > 0 ? [opts[0].value] : [];
      } else if (opts.length > 0) {
        initial[qKey] = opts[0].value;
      } else {
        initial[qKey] = '';
      }
    });
    return initial;
  });

  const [customOptionText, setCustomOptionText] = useState<Record<string, string>>({});
  const [customNote, setCustomNote] = useState('');
  const [submittedPrompt, setSubmittedPrompt] = useState<string | null>(null);

  if (safeQuestions.length === 0 && !allowCustomNote) return null;

  const setFieldValue = (qKey: string, val: string | string[]) => {
    setSubmittedPrompt(null);
    setAnswers((prev) => ({ ...prev, [qKey]: val }));
  };

  const toggleMultiValue = (qKey: string, val: string) => {
    setSubmittedPrompt(null);
    setAnswers((prev) => {
      const curr = Array.isArray(prev[qKey]) ? (prev[qKey] as string[]) : [];
      const exists = curr.includes(val);
      return {
        ...prev,
        [qKey]: exists ? curr.filter((v) => v !== val) : [...curr, val],
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parts: string[] = [];

    safeQuestions.forEach((q, idx) => {
      const qKey = String(q.id || q.key || `q_${idx}`);
      const qLabel = String(q.question || q.label || q.title || `Preference ${idx + 1}`).replace(/[:?]+$/, '');
      const val = answers[qKey];
      if (Array.isArray(val)) {
        if (val.length > 0) parts.push(`${qLabel}: ${val.join(', ')}`);
      } else if (typeof val === 'string' && val.trim()) {
        const extra = customOptionText[qKey]?.trim();
        const combined =
          /somewhere else|other|custom/i.test(val) && extra ? `${val} (${extra})` : val.trim();
        parts.push(`${qLabel}: ${combined}`);
      }
    });

    if (customNote.trim()) {
      parts.push(`Custom details: ${customNote.trim()}`);
    }

    if (parts.length === 0) return;

    const finalPrompt = `${promptPrefix.trim()} ${parts.join('; ')}.`;
    setSubmittedPrompt(finalPrompt);
    onSendPrompt?.(finalPrompt);
  };

  const ctaLabel = submitLabel || buttonLabel || 'Next';

  return (
    <div className="space-y-3 text-[var(--foreground)]">
      {(title || subtitle) && (
        <div className="space-y-1">
          {title && (
            <h4
              className="text-[15px] sm:text-[16px] font-semibold tracking-tight text-[var(--foreground)]"
              style={headingFontFamily ? { fontFamily: headingFontFamily } : undefined}
            >
              {title}
            </h4>
          )}
          {subtitle && (
            <p className="text-[12.5px] leading-relaxed text-[var(--muted)]">{subtitle}</p>
          )}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)]/75 overflow-hidden"
      >
        <div className="divide-y divide-[var(--border)]">
          {safeQuestions.map((q, idx) => {
            const qKey = String(q.id || q.key || `q_${idx}`);
            const qHeading = q.question || q.label || q.title || `Option ${idx + 1}`;
            const opts = normalizeOptions(q.options);
            const rawType = q.type || (opts.length > 0 ? 'radio' : 'text');
            const qType =
              rawType === 'dropdown'
                ? 'select'
                : rawType === 'multiselect'
                ? 'checkbox'
                : rawType;
            const currentVal = answers[qKey];

            return (
              <div key={qKey} className="p-4 sm:p-5 space-y-3">
                <div className="text-[14px] sm:text-[14.5px] font-semibold text-[var(--foreground)]">
                  {qHeading}
                </div>

                {qType === 'select' && opts.length > 0 && (
                  <div className="relative">
                    <select
                      aria-label={qHeading}
                      value={typeof currentVal === 'string' ? currentVal : opts[0].value}
                      onChange={(e) => setFieldValue(qKey, e.target.value)}
                      className="min-h-[44px] w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--background)] pl-3.5 pr-10 py-2.5 text-[14px] text-[var(--foreground)] outline-none transition-colors focus:border-[#0284C7] dark:focus:border-[#38BDF8] cursor-pointer"
                    >
                      {opts.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
                      strokeWidth={1.8}
                    />
                  </div>
                )}

                {qType === 'radio' && opts.length > 0 && (
                  <div className="space-y-1.5" role="radiogroup" aria-label={qHeading}>
                    {opts.map((opt) => {
                      const isSelected = currentVal === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => setFieldValue(qKey, opt.value)}
                          className="flex min-h-[40px] w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left text-[14px] transition-colors hover:bg-[var(--background)]/55 cursor-pointer"
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              isSelected
                                ? 'border-[var(--foreground)] bg-[var(--foreground)]'
                                : 'border-[var(--muted)]/60 bg-transparent'
                            }`}
                          >
                            {isSelected && (
                              <span className="h-2 w-2 rounded-full bg-[var(--background)]" />
                            )}
                          </span>
                          <span
                            className={
                              isSelected
                                ? 'font-medium text-[var(--foreground)]'
                                : 'text-[var(--foreground)]/85'
                            }
                          >
                            {opt.label}
                          </span>
                        </button>
                      );
                    })}
                    {typeof currentVal === 'string' &&
                      (q.allowCustomOption || /somewhere else|other|custom/i.test(currentVal)) && (
                        <input
                          type="text"
                          value={customOptionText[qKey] || ''}
                          onChange={(e) => {
                            setSubmittedPrompt(null);
                            setCustomOptionText((prev) => ({ ...prev, [qKey]: e.target.value }));
                          }}
                          placeholder="Specify your exact starting spot or preference..."
                          className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2 text-[13.5px] text-[var(--foreground)] placeholder:text-[var(--muted)] outline-none focus:border-[#0284C7] dark:focus:border-[#38BDF8]"
                        />
                      )}
                  </div>
                )}

                {qType === 'checkbox' && opts.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {opts.map((opt) => {
                      const picked = Array.isArray(currentVal) && currentVal.includes(opt.value);
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={picked}
                          onClick={() => toggleMultiValue(qKey, opt.value)}
                          className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3 py-1.5 text-[13px] font-medium transition-all cursor-pointer ${
                            picked
                              ? 'border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)]'
                              : 'border-[var(--border)] bg-[var(--background)]/65 text-[var(--foreground)] hover:bg-[var(--surface-secondary)]'
                          }`}
                        >
                          {picked && <Check className="h-3.5 w-3.5" strokeWidth={2.3} />}
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {qType === 'text' && (
                  <input
                    type="text"
                    value={typeof currentVal === 'string' ? currentVal : ''}
                    onChange={(e) => setFieldValue(qKey, e.target.value)}
                    placeholder={q.placeholder || 'Enter your custom preference...'}
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-[14px] text-[var(--foreground)] placeholder:text-[var(--muted)] outline-none transition-colors focus:border-[#0284C7] dark:focus:border-[#38BDF8]"
                  />
                )}
              </div>
            );
          })}

          {allowCustomNote && (
            <div className="p-4 sm:p-5 space-y-2">
              <label className="flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--muted)]">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span>Custom prompt addition (optional)</span>
              </label>
              <input
                type="text"
                value={customNote}
                onChange={(e) => {
                  setSubmittedPrompt(null);
                  setCustomNote(e.target.value);
                }}
                placeholder={customNotePlaceholder}
                className="min-h-[44px] w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-[13.5px] text-[var(--foreground)] placeholder:text-[var(--muted)] outline-none transition-colors focus:border-[#0284C7] dark:focus:border-[#38BDF8]"
              />
            </div>
          )}
        </div>

        <div className="border-t border-[var(--border)] bg-[var(--surface)]/90 px-4 py-3.5 sm:px-5">
          <button
            type="submit"
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#0F172A] dark:bg-white px-5 py-2.5 text-[14.5px] font-semibold text-white dark:text-[#0B0F17] transition-all hover:opacity-90 active:scale-[0.99] cursor-pointer"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
          </button>

          {submittedPrompt && (
            <div className="mt-2.5 flex items-center gap-1.5 text-[12px] text-emerald-600 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
              <span className="truncate">Sent preferences to update your response</span>
            </div>
          )}
        </div>
      </form>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export interface OrgLogoItem {
  name: string;
  domain?: string;
  subtitle?: string;
  role?: string;
  kind?: 'logo' | 'flag';
  flagUrl?: string;
  countryCode?: string;
}

interface ResolvedLogo {
  logoUrl: string;
  altUrl?: string;
  fallbackUrl?: string;
  domain: string;
  kind: 'logo' | 'flag';
  source?: string;
}

const clientLogoCache = new Map<string, ResolvedLogo>();

function getKnownDomainClient(name: string, explicitDomain?: string): string {
  if (explicitDomain) return explicitDomain.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
  const lower = name.toLowerCase();
  if (lower.includes('google')) return 'google.com';
  if (lower.includes('guinness')) return 'guinnessworldrecords.com';
  if (lower.includes('fifa')) return 'fifa.com';
  if (lower.includes('uefa')) return 'uefa.com';
  if (lower.includes('al nassr') || lower.includes('al-nassr') || lower.includes('alnassr')) return 'alnassr.sa';
  if (lower.includes('al hilal') || lower.includes('al-hilal')) return 'alhilal.com';
  if (lower.includes('inter miami')) return 'intermiamicf.com';
  if (lower.includes('real madrid')) return 'realmadrid.com';
  if (lower.includes('barcelona')) return 'fcbarcelona.com';
  if (lower.includes('manchester united') || lower.includes('man utd')) return 'manutd.com';
  if (lower.includes('liverpool')) return 'liverpoolfc.com';
  if (lower.includes('juventus')) return 'juventus.com';
  if (lower.includes('psg') || lower.includes('paris saint')) return 'psg.fr';
  if (lower.includes('bayern')) return 'fcbayern.com';
  if (lower.includes('sporting')) return 'sporting.pt';
  if (lower.includes('saudi pro league')) return 'spl.com.sa';
  if (lower.includes('premier league')) return 'premierleague.com';
  if (lower.includes('la liga') || lower.includes('laliga')) return 'laliga.com';
  if (lower.includes('ballon')) return 'francefootball.fr';
  if (lower.includes('government of bangladesh') || lower.includes('bangladesh government')) return 'bangladesh.gov.bd';
  if (lower.includes('government of india') || lower.includes('indian government')) return 'india.gov.in';
  if (lower.includes('government of pakistan') || lower.includes('pakistan government')) return 'pakistan.gov.pk';
  if (lower.includes('government of saudi') || lower.includes('saudi government')) return 'my.gov.sa';
  if (lower.includes('united states government') || lower.includes('u.s. government')) return 'usa.gov';
  if (lower.includes('white house')) return 'whitehouse.gov';
  if (lower.includes('united kingdom government') || lower.includes('british government') || lower.includes('uk government')) return 'gov.uk';
  if (lower.includes('fbi')) return 'fbi.gov';
  if (lower.includes('nasa')) return 'nasa.gov';
  if (lower.includes('olympic')) return 'olympics.com';
  if (lower.includes('nobel')) return 'nobelprize.org';
  if (lower.includes('unesco')) return 'unesco.org';
  if (lower.includes('unicef')) return 'unicef.org';
  if (lower.includes('nato')) return 'nato.int';
  if (lower.includes('european union')) return 'europa.eu';
  if (lower.includes('world bank')) return 'worldbank.org';
  if (lower.includes('united nations')) return 'un.org';
  if (lower.includes('world health')) return 'who.int';
  if (lower.includes('apple')) return 'apple.com';
  if (lower.includes('microsoft')) return 'microsoft.com';
  if (lower.includes('openai')) return 'openai.com';
  if (lower.includes('spacex')) return 'spacex.com';
  if (lower.includes('tesla')) return 'tesla.com';
  if (lower.includes('youtube')) return 'youtube.com';
  if (lower.includes('netflix')) return 'netflix.com';
  if (lower.includes('amazon')) return 'amazon.com';
  if (lower.includes('nvidia')) return 'nvidia.com';
  if (lower.includes('bbc')) return 'bbc.com';
  if (lower.includes('espn')) return 'espn.com';
  if (lower.includes('formula 1') || lower.includes('formula one')) return 'formula1.com';
  if (lower.includes('nba')) return 'nba.com';
  if (lower.includes('github')) return 'github.com';
  return '';
}

const OrgLogoCard: React.FC<{ item: OrgLogoItem; idx: number; compact?: boolean }> = ({
  item,
  idx,
  compact = false,
}) => {
  const directFlagUrl =
    item.flagUrl ||
    (item.countryCode ? `https://flagcdn.com/w320/${item.countryCode.toLowerCase()}.png` : '');
  const isDirectFlag = Boolean(directFlagUrl) || item.kind === 'flag';

  const knownDomain = getKnownDomainClient(item.name, item.domain);
  const cacheKey = isDirectFlag && directFlagUrl
    ? `flag::${directFlagUrl}`
    : `${item.name.toLowerCase()}::${knownDomain.toLowerCase()}`;

  const [resolved, setResolved] = useState<ResolvedLogo | null>(() => {
    if (directFlagUrl) {
      return {
        logoUrl: directFlagUrl,
        domain: '',
        kind: 'flag',
        source: 'flag',
      };
    }
    return clientLogoCache.get(cacheKey) || null;
  });
  const [candidateIdx, setCandidateIdx] = useState(0);

  useEffect(() => {
    setCandidateIdx(0);
    if (directFlagUrl) {
      setResolved({
        logoUrl: directFlagUrl,
        domain: '',
        kind: 'flag',
        source: 'flag',
      });
      return;
    }
    const cached = clientLogoCache.get(cacheKey);
    if (cached) {
      setResolved(cached);
      return;
    }
    const controller = new AbortController();
    const qs = new URLSearchParams({ name: item.name });
    if (knownDomain) qs.set('domain', knownDomain);

    fetch(`/api/org-logo?${qs.toString()}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!controller.signal.aborted && data) {
          const entry: ResolvedLogo = {
            logoUrl: data.logoUrl || '',
            altUrl: data.altUrl || undefined,
            fallbackUrl: data.fallbackUrl || undefined,
            domain: data.domain || knownDomain || '',
            kind: data.kind === 'flag' ? 'flag' : 'logo',
            source: data.source || 'none',
          };
          clientLogoCache.set(cacheKey, entry);
          setResolved(entry);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setResolved({
            logoUrl: '',
            domain: knownDomain,
            kind: item.kind === 'flag' ? 'flag' : 'logo',
            source: 'none',
          });
        }
      });
    return () => controller.abort();
  }, [cacheKey, directFlagUrl, item.kind, item.name, knownDomain]);

  const effectiveKind: 'logo' | 'flag' =
    resolved?.kind === 'flag' || isDirectFlag ? 'flag' : 'logo';

  const candidates = Array.from(
    new Set(
      [resolved?.logoUrl, resolved?.altUrl, resolved?.fallbackUrl].filter(
        (u): u is string => Boolean(u && /^https?:\/\//i.test(u))
      )
    )
  );
  const activeSrc = resolved ? candidates[candidateIdx] : undefined;

  const initials = item.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  const subtitleText =
    item.subtitle ||
    item.role ||
    (effectiveKind === 'flag' ? 'Official National Flag' : resolved?.domain || knownDomain || '');

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: Math.min(idx * 0.05, 0.25), ease: [0.22, 1, 0.36, 1] }}
      className={`flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)] shadow-xs min-w-0 ${
        compact ? 'px-3 py-2' : 'px-3.5 py-2.5 sm:px-4 sm:py-3'
      }`}
    >
      <div
        className={
          effectiveKind === 'flag'
            ? `flex shrink-0 items-center justify-center rounded-md border border-slate-200/90 overflow-hidden bg-slate-100 shadow-[0_1px_2px_rgba(0,0,0,0.06)] ${
                compact ? 'h-8 w-12' : 'h-9 w-[54px] sm:h-10 sm:w-[60px]'
              }`
            : `flex shrink-0 items-center justify-center rounded-lg bg-white border border-slate-200/80 overflow-hidden px-1.5 py-1 ${
                compact ? 'h-10 w-12' : 'h-11 w-14 sm:h-12 sm:w-14'
              }`
        }
      >
        {activeSrc ? (
          <img
            src={activeSrc}
            alt={effectiveKind === 'flag' ? `Flag of ${item.name}` : `${item.name} official logo`}
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setCandidateIdx((i) => i + 1)}
            className={
              effectiveKind === 'flag'
                ? 'h-full w-full object-cover'
                : 'h-full w-full object-contain'
            }
          />
        ) : !resolved ? (
          <div className="h-full w-full animate-pulse rounded bg-slate-100" />
        ) : (
          <span className="text-[12px] font-bold tracking-tight text-slate-700">{initials}</span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div
          className={`font-semibold tracking-tight text-[var(--foreground)] truncate ${
            compact ? 'text-[12.5px]' : 'text-[13.5px] sm:text-[14px]'
          }`}
        >
          {item.name}
        </div>
        {subtitleText && (
          <div className="text-[11px] sm:text-[11.5px] text-[var(--muted)] truncate">
            {subtitleText}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export const OrgLogosWidget: React.FC<{
  title?: string;
  items?: OrgLogoItem[];
  name?: string;
  domain?: string;
  subtitle?: string;
  kind?: 'logo' | 'flag';
  flagUrl?: string;
  countryCode?: string;
  compact?: boolean;
}> = ({ title, items, name, domain, subtitle, kind, flagUrl, countryCode, compact = false }) => {
  const list: OrgLogoItem[] =
    Array.isArray(items) && items.length > 0
      ? items
          .filter((it) => it && typeof it.name === 'string' && it.name.trim())
          .slice(0, 8)
      : name
      ? [{ name, domain, subtitle, kind, flagUrl, countryCode }]
      : [];

  if (list.length === 0) return null;

  return (
    <div className="min-w-0 w-full max-w-full space-y-2">
      {title && (
        <div className="text-[12.5px] font-semibold tracking-tight text-[var(--muted)]">
          {title}
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5">
        {list.map((it, idx) => (
          <OrgLogoCard
            key={`${it.name}-${idx}`}
            item={it}
            idx={idx}
            compact={compact}
          />
        ))}
      </div>
    </div>
  );
};

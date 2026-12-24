import { lookupCountryFlag } from './countryFlags';

export interface OrgLogoResult {
  name: string;
  domain: string;
  logoUrl: string;
  altUrl?: string;
  fallbackUrl?: string;
  kind: 'logo' | 'flag';
  countryCode?: string;
  source: 'flag' | 'curated' | 'wikidata' | 'wikimedia' | 'bing' | 'favicon' | 'none';
}

interface KnownOrgEntry {
  canonical: string;
  domain: string;
  wikiTitle?: string;
  wikidataQuery?: string;
  /** Exact verified Wikimedia Commons or English Wikipedia Special:FilePath URL (HTTP 200 image/png) */
  directLogoUrl?: string;
  altLogoUrl?: string;
  bingQuery?: string;
  patterns: RegExp[];
  kind?: 'logo' | 'flag';
}

const commonsFile = (filename: string, width = 320) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(filename)}?width=${width}`;

const enWikiFile = (filename: string, width = 320) =>
  `https://en.wikipedia.org/wiki/Special:FilePath/${encodeURIComponent(filename)}?width=${width}`;

export const KNOWN_ORGANIZATIONS: KnownOrgEntry[] = [
  // ---- Global Tech & Records ----
  {
    canonical: 'Google',
    domain: 'google.com',
    directLogoUrl: commonsFile('Google 2026 logo.svg'),
    altLogoUrl: 'https://www.google.com/s2/favicons?domain=google.com&sz=256',
    patterns: [/\bgoogle\b/i],
  },
  {
    canonical: 'Guinness World Records',
    domain: 'guinnessworldrecords.com',
    directLogoUrl: commonsFile('Guinnessworldrecords.svg'),
    wikiTitle: 'Guinness World Records',
    patterns: [/\bguinness\s+world\s+records?\b/i, /\bguinness\s+record\b/i],
  },
  // ---- Football Federations, Leagues & Awards ----
  {
    canonical: 'FIFA',
    domain: 'fifa.com',
    directLogoUrl: commonsFile('FIFA logo without slogan.svg'),
    altLogoUrl: commonsFile('Flag of FIFA.svg'),
    wikiTitle: 'FIFA',
    patterns: [/\bfifa\b/i],
  },
  {
    canonical: 'UEFA',
    domain: 'uefa.com',
    directLogoUrl: commonsFile('UEFA logo.svg'),
    wikiTitle: 'UEFA',
    patterns: [/\buefa\b/i],
  },
  {
    canonical: 'Premier League',
    domain: 'premierleague.com',
    directLogoUrl: enWikiFile('Premier League Logo.svg'),
    wikiTitle: 'Premier League',
    patterns: [/\bpremier\s+league\b/i],
  },
  {
    canonical: 'La Liga',
    domain: 'laliga.com',
    directLogoUrl: commonsFile('LaLiga EA Sports 2023 Vertical Logo.svg'),
    wikiTitle: 'La Liga',
    patterns: [/\bla\s*liga\b/i],
  },
  {
    canonical: 'Saudi Pro League',
    domain: 'spl.com.sa',
    directLogoUrl: commonsFile('Saudi Pro League Logo.svg'),
    wikiTitle: 'Saudi Pro League',
    patterns: [/\bsaudi\s+pro\s+league\b/i],
  },
  {
    canonical: "Ballon d'Or",
    domain: 'francefootball.fr',
    wikidataQuery: "Ballon d'Or",
    wikiTitle: "Ballon d'Or",
    bingQuery: "Ballon d'Or official logo france football",
    patterns: [/\bballon\s*d'?or\b/i],
  },
  // ---- Football Clubs ----
  {
    canonical: 'Al Nassr',
    domain: 'alnassr.sa',
    directLogoUrl: commonsFile('Nassr FC Logo.svg'),
    wikiTitle: 'Al-Nassr FC',
    patterns: [/\bal[\s-]?nassr\b/i],
  },
  {
    canonical: 'Al Hilal',
    domain: 'alhilal.com',
    directLogoUrl: commonsFile('Al Hilal SFC Logo.svg'),
    wikiTitle: 'Al-Hilal SFC',
    patterns: [/\bal[\s-]?hilal\b/i],
  },
  {
    canonical: 'Inter Miami CF',
    domain: 'intermiamicf.com',
    directLogoUrl: enWikiFile('Inter Miami CF logo.svg'),
    altLogoUrl: commonsFile('Inter Miami CF wordmark-full pink.png'),
    wikiTitle: 'Inter Miami CF',
    patterns: [/\binter\s+miami\b/i],
  },
  {
    canonical: 'Real Madrid',
    domain: 'realmadrid.com',
    directLogoUrl: enWikiFile('Real Madrid CF.svg'),
    wikiTitle: 'Real Madrid CF',
    patterns: [/\breal\s+madrid\b/i],
  },
  {
    canonical: 'FC Barcelona',
    domain: 'fcbarcelona.com',
    directLogoUrl: enWikiFile('FC Barcelona (crest).svg'),
    wikiTitle: 'FC Barcelona',
    patterns: [/\bfc\s+barcelona\b/i, /\bbarcelona\b/i],
  },
  {
    canonical: 'Manchester United',
    domain: 'manutd.com',
    directLogoUrl: enWikiFile('Manchester United FC crest.svg'),
    wikiTitle: 'Manchester United F.C.',
    patterns: [/\bmanchester\s+united\b/i, /\bman\s+utd\b/i],
  },
  {
    canonical: 'Liverpool FC',
    domain: 'liverpoolfc.com',
    directLogoUrl: enWikiFile('Liverpool FC.svg'),
    wikiTitle: 'Liverpool F.C.',
    patterns: [/\bliverpool\s+fc\b/i, /\bliverpool\b/i],
  },
  {
    canonical: 'Juventus',
    domain: 'juventus.com',
    directLogoUrl: enWikiFile('Juventus FC 2017 icon (black).svg'),
    wikiTitle: 'Juventus FC',
    patterns: [/\bjuventus\b/i],
  },
  {
    canonical: 'Paris Saint-Germain',
    domain: 'psg.fr',
    directLogoUrl: commonsFile('PSG Logo.svg'),
    wikiTitle: 'Paris Saint-Germain F.C.',
    patterns: [/\bpsg\b/i, /\bparis\s+saint[\s-]germain\b/i],
  },
  {
    canonical: 'Bayern Munich',
    domain: 'fcbayern.com',
    directLogoUrl: commonsFile('FC Bayern München logo (2017).svg'),
    wikiTitle: 'FC Bayern Munich',
    patterns: [/\bbayern\s+munich\b/i, /\bfc\s+bayern\b/i],
  },
  {
    canonical: 'Sporting CP',
    domain: 'sporting.pt',
    wikidataQuery: 'Sporting CP',
    wikiTitle: 'Sporting CP',
    bingQuery: 'Sporting CP Lisbon official crest logo',
    patterns: [/\bsporting\s+cp\b/i, /\bsporting\s+lisbon\b/i],
  },
  // ---- Governments, Agencies & International Bodies ----
  {
    canonical: 'Government of Bangladesh',
    domain: 'bangladesh.gov.bd',
    directLogoUrl: commonsFile('Government Seal of Bangladesh.svg'),
    altLogoUrl: commonsFile('National emblem of Bangladesh.svg'),
    wikiTitle: 'Government of Bangladesh',
    patterns: [/\bgovernment\s+of\s+bangladesh\b/i, /\bbangladesh\s+government\b/i],
  },
  {
    canonical: 'Government of India',
    domain: 'india.gov.in',
    directLogoUrl: commonsFile('Government of India logo.svg'),
    altLogoUrl: commonsFile('Emblem of India.svg'),
    wikiTitle: 'Government of India',
    patterns: [/\bgovernment\s+of\s+india\b/i, /\bindian\s+government\b/i],
  },
  {
    canonical: 'Government of Pakistan',
    domain: 'pakistan.gov.pk',
    directLogoUrl: commonsFile('State emblem of Pakistan.svg'),
    wikiTitle: 'Government of Pakistan',
    patterns: [/\bgovernment\s+of\s+pakistan\b/i, /\bpakistan\s+government\b/i],
  },
  {
    canonical: 'Government of Saudi Arabia',
    domain: 'my.gov.sa',
    directLogoUrl: commonsFile('Emblem of Saudi Arabia.svg'),
    wikiTitle: 'Government of Saudi Arabia',
    patterns: [/\bgovernment\s+of\s+saudi\s+arabia\b/i, /\bsaudi\s+government\b/i],
  },
  {
    canonical: 'United States Government',
    domain: 'usa.gov',
    directLogoUrl: commonsFile('Great Seal of the United States (obverse).svg'),
    wikiTitle: 'Federal government of the United States',
    patterns: [/\b(u\.?s\.?|united\s+states)\s+government\b/i, /\bgovernment\s+of\s+the\s+united\s+states\b/i],
  },
  {
    canonical: 'White House',
    domain: 'whitehouse.gov',
    directLogoUrl: commonsFile('Seal of the President of the United States.svg'),
    wikiTitle: 'White House',
    patterns: [/\bwhite\s+house\b/i],
  },
  {
    canonical: 'United Kingdom Government',
    domain: 'gov.uk',
    directLogoUrl: commonsFile('Royal Coat of Arms of the United Kingdom (2022).svg'),
    wikiTitle: 'Government of the United Kingdom',
    patterns: [/\b(u\.?k\.?|united\s+kingdom|british)\s+government\b/i, /\bgovernment\s+of\s+the\s+united\s+kingdom\b/i],
  },
  {
    canonical: 'FBI',
    domain: 'fbi.gov',
    directLogoUrl: commonsFile('Seal of the Federal Bureau of Investigation.svg'),
    wikiTitle: 'Federal Bureau of Investigation',
    patterns: [/\bfbi\b/i, /\bfederal\s+bureau\s+of\s+investigation\b/i],
  },
  {
    canonical: 'NASA',
    domain: 'nasa.gov',
    directLogoUrl: commonsFile('NASA seal.svg'),
    wikiTitle: 'NASA',
    patterns: [/\bnasa\b/i],
  },
  {
    canonical: 'United Nations',
    domain: 'un.org',
    directLogoUrl: commonsFile('Logo of the United Nations.svg'),
    altLogoUrl: commonsFile('UN emblem blue.svg'),
    wikiTitle: 'United Nations',
    patterns: [/\bunited\s+nations\b/i],
  },
  {
    canonical: 'World Health Organization',
    domain: 'who.int',
    directLogoUrl: commonsFile('WHO logo.svg'),
    wikiTitle: 'World Health Organization',
    patterns: [/\bworld\s+health\s+organization\b/i],
  },
  {
    canonical: 'UNESCO',
    domain: 'unesco.org',
    directLogoUrl: commonsFile('UNESCO logo.svg'),
    wikiTitle: 'UNESCO',
    patterns: [/\bunesco\b/i],
  },
  {
    canonical: 'UNICEF',
    domain: 'unicef.org',
    directLogoUrl: commonsFile('UNICEF Logo.png'),
    wikiTitle: 'UNICEF',
    patterns: [/\bunicef\b/i],
  },
  {
    canonical: 'NATO',
    domain: 'nato.int',
    directLogoUrl: commonsFile('Flag of NATO.svg'),
    wikiTitle: 'NATO',
    patterns: [/\bnato\b/i],
  },
  {
    canonical: 'European Union',
    domain: 'europa.eu',
    directLogoUrl: commonsFile('Flag of Europe.svg'),
    kind: 'flag',
    wikiTitle: 'European Union',
    patterns: [/\beuropean\s+union\b/i],
  },
  {
    canonical: 'World Bank',
    domain: 'worldbank.org',
    directLogoUrl: commonsFile('The World Bank logo.svg'),
    wikiTitle: 'World Bank',
    patterns: [/\bworld\s+bank\b/i],
  },
  {
    canonical: 'Olympic Games',
    domain: 'olympics.com',
    directLogoUrl: commonsFile('Olympic rings without rims.svg'),
    wikiTitle: 'Olympic symbols',
    patterns: [/\bolympics?\b/i, /\bioc\b/i],
  },
  {
    canonical: 'Nobel Prize',
    domain: 'nobelprize.org',
    wikidataQuery: 'Nobel Prize',
    wikiTitle: 'Nobel Prize',
    bingQuery: 'Nobel Prize official gold medal logo',
    patterns: [/\bnobel\s+prize\b/i],
  },
  // ---- Major Brands & Media ----
  {
    canonical: 'Apple',
    domain: 'apple.com',
    directLogoUrl: 'https://www.google.com/s2/favicons?domain=apple.com&sz=256',
    patterns: [/\bapple\s+(?:inc|company|iphone|mac|ipad|watch)\b/i],
  },
  {
    canonical: 'Microsoft',
    domain: 'microsoft.com',
    directLogoUrl: 'https://www.google.com/s2/favicons?domain=microsoft.com&sz=256',
    patterns: [/\bmicrosoft\b/i],
  },
  {
    canonical: 'OpenAI',
    domain: 'openai.com',
    directLogoUrl: 'https://www.google.com/s2/favicons?domain=openai.com&sz=256',
    patterns: [/\bopenai\b/i],
  },
  {
    canonical: 'SpaceX',
    domain: 'spacex.com',
    wikidataQuery: 'SpaceX',
    wikiTitle: 'SpaceX',
    bingQuery: 'SpaceX official logo',
    patterns: [/\bspacex\b/i],
  },
  {
    canonical: 'Tesla',
    domain: 'tesla.com',
    directLogoUrl: 'https://www.google.com/s2/favicons?domain=tesla.com&sz=256',
    patterns: [/\btesla\b/i],
  },
  {
    canonical: 'Meta',
    domain: 'meta.com',
    directLogoUrl: 'https://www.google.com/s2/favicons?domain=meta.com&sz=256',
    patterns: [/\bmeta\s+platforms\b/i, /\bfacebook\b/i],
  },
  {
    canonical: 'Amazon',
    domain: 'amazon.com',
    directLogoUrl: 'https://www.google.com/s2/favicons?domain=amazon.com&sz=256',
    patterns: [/\bamazon\b/i],
  },
  {
    canonical: 'Nvidia',
    domain: 'nvidia.com',
    directLogoUrl: 'https://www.google.com/s2/favicons?domain=nvidia.com&sz=256',
    patterns: [/\bnvidia\b/i],
  },
  {
    canonical: 'YouTube',
    domain: 'youtube.com',
    directLogoUrl: 'https://www.google.com/s2/favicons?domain=youtube.com&sz=256',
    patterns: [/\byoutube\b/i],
  },
  {
    canonical: 'Netflix',
    domain: 'netflix.com',
    directLogoUrl: 'https://www.google.com/s2/favicons?domain=netflix.com&sz=256',
    patterns: [/\bnetflix\b/i],
  },
  {
    canonical: 'Wikipedia',
    domain: 'wikipedia.org',
    directLogoUrl: 'https://www.google.com/s2/favicons?domain=wikipedia.org&sz=256',
    patterns: [/\bwikipedia\b/i],
  },
  {
    canonical: 'BBC',
    domain: 'bbc.com',
    wikidataQuery: 'BBC',
    bingQuery: 'BBC official logo blocks',
    patterns: [/\bbbc\b/i],
  },
  {
    canonical: 'ESPN',
    domain: 'espn.com',
    wikidataQuery: 'ESPN',
    bingQuery: 'ESPN official logo',
    patterns: [/\bespn\b/i],
  },
  {
    canonical: 'National Geographic',
    domain: 'nationalgeographic.com',
    wikidataQuery: 'National Geographic',
    bingQuery: 'National Geographic official yellow logo',
    patterns: [/\bnational\s+geographic\b/i],
  },
  {
    canonical: 'Formula 1',
    domain: 'formula1.com',
    wikidataQuery: 'Formula One',
    bingQuery: 'Formula 1 F1 official red logo',
    patterns: [/\bformula\s*1\b/i, /\bformula\s+one\b/i],
  },
  {
    canonical: 'NBA',
    domain: 'nba.com',
    wikidataQuery: 'National Basketball Association',
    bingQuery: 'NBA official logo',
    patterns: [/\bnba\b/i],
  },
  {
    canonical: 'MIT',
    domain: 'mit.edu',
    wikidataQuery: 'Massachusetts Institute of Technology',
    bingQuery: 'MIT Massachusetts Institute of Technology logo',
    patterns: [/\bmit\b/],
  },
  {
    canonical: 'Harvard University',
    domain: 'harvard.edu',
    wikidataQuery: 'Harvard University',
    bingQuery: 'Harvard University official crest logo',
    patterns: [/\bharvard\b/i],
  },
  {
    canonical: 'GitHub',
    domain: 'github.com',
    directLogoUrl: 'https://www.google.com/s2/favicons?domain=github.com&sz=256',
    patterns: [/\bgithub\b/i],
  },
  {
    canonical: 'Sony',
    domain: 'sony.com',
    directLogoUrl: 'https://www.google.com/s2/favicons?domain=sony.com&sz=256',
    patterns: [/\bsony\b/i],
  },
  {
    canonical: 'Samsung',
    domain: 'samsung.com',
    wikidataQuery: 'Samsung',
    bingQuery: 'Samsung official blue logo',
    patterns: [/\bsamsung\b/i],
  },
  {
    canonical: 'Nike',
    domain: 'nike.com',
    wikidataQuery: 'Nike, Inc.',
    bingQuery: 'Nike swoosh official black logo',
    patterns: [/\bnike\b/i],
  },
  {
    canonical: 'Adidas',
    domain: 'adidas.com',
    wikidataQuery: 'Adidas',
    bingQuery: 'Adidas official logo',
    patterns: [/\badidas\b/i],
  },
];

const logoCache = new Map<string, { ts: number; data: OrgLogoResult }>();
const LOGO_CACHE_TTL_MS = 6 * 60 * 60 * 1000;

const WIKI_UA = 'CortexChats/1.0 (https://cortex-chats.app; contact@cortexchats.app)';
const BING_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

const EXACT_ACRONYM_ALIASES: Record<string, string> = {
  who: 'World Health Organization',
  un: 'United Nations',
  eu: 'European Union',
  ioc: 'Olympic Games',
  f1: 'Formula 1',
  gwr: 'Guinness World Records',
  spl: 'Saudi Pro League',
  psg: 'Paris Saint-Germain',
  ucl: 'UEFA',
  barca: 'FC Barcelona',
};

function findKnownOrg(nameOrDomain: string): KnownOrgEntry | null {
  const clean = nameOrDomain.trim().toLowerCase();
  if (!clean) return null;
  const aliasCanonical = EXACT_ACRONYM_ALIASES[clean];
  if (aliasCanonical) {
    const hit = KNOWN_ORGANIZATIONS.find((o) => o.canonical === aliasCanonical);
    if (hit) return hit;
  }
  for (const org of KNOWN_ORGANIZATIONS) {
    if (org.canonical.toLowerCase() === clean || org.domain.toLowerCase() === clean) {
      return org;
    }
    if (org.patterns.some((re) => re.test(nameOrDomain))) {
      return org;
    }
  }
  return null;
}

export function detectMentionedOrgs(
  text: string,
  maxCount = 4
): Array<{ name: string; domain: string; kind: 'logo' | 'flag' }> {
  const found: Array<{ name: string; domain: string; kind: 'logo' | 'flag' }> = [];
  const seen = new Set<string>();
  const sample = (text || '').slice(0, 2400);

  for (const org of KNOWN_ORGANIZATIONS) {
    if (seen.has(org.canonical)) continue;
    if (org.patterns.some((re) => re.test(sample))) {
      seen.add(org.canonical);
      found.push({
        name: org.canonical,
        domain: org.domain,
        kind: org.kind || 'logo',
      });
      if (found.length >= maxCount) break;
    }
  }
  return found;
}

function getSignificantTokens(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(
      (t) =>
        t.length >= 2 &&
        !/^(the|of|and|for|in|at|to|inc|ltd|llc|corp|org|official|logo|crest|emblem|seal|coat|arms|flag|fc|cf|sc|afc|sfc|club|association|national)$/i.test(
          t
        )
    );
}

function tokenMatchRatio(tokens: string[], hay: string): number {
  if (tokens.length === 0) return 0;
  const lower = hay.toLowerCase();
  let hits = 0;
  for (const tok of tokens) {
    if (lower.includes(tok)) hits++;
  }
  return hits / tokens.length;
}

/**
 * Dynamic Wikidata lookup for ANY club, government ministry/agency, emblem, or organization.
 * Reads P154 (logo image), P158 (seal image), P94 (coat of arms), and P41 (flag image).
 * Verifies entity label relevance so random disambiguation stubs are never chosen.
 */
async function fetchWikidataOfficialImage(
  query: string
): Promise<{ url: string; kind: 'logo' | 'flag' } | null> {
  try {
    const searchRes = await fetch(
      `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(
        query
      )}&language=en&limit=4&format=json&origin=*`,
      {
        headers: { 'User-Agent': WIKI_UA },
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!searchRes.ok) return null;
    const sJson: any = await searchRes.json();
    const hits: any[] = Array.isArray(sJson?.search) ? sJson.search : [];
    if (hits.length === 0) return null;

    const queryTokens = getSignificantTokens(query);
    const rankedIds = hits
      .map((h) => {
        const label = String(h?.label || '');
        const desc = String(h?.description || '').toLowerCase();
        let score = 0;
        if (label.toLowerCase() === query.toLowerCase()) score += 50;
        score += Math.round(tokenMatchRatio(queryTokens, `${label} ${desc}`) * 40);
        if (/\b(club|team|league|federation|government|ministry|department|agency|organization|company|university|institution|association|authority|parliament|bank|broadcaster|award|trophy|corporation|institute)\b/i.test(desc)) {
          score += 20;
        }
        if (/\b(disambiguation|wikimedia|episode|album|song|film|novel|surname|given name|list of)\b/i.test(desc)) {
          score -= 80;
        }
        return { id: String(h?.id || ''), score };
      })
      .filter((x) => x.id && x.score >= 25)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    if (rankedIds.length === 0) return null;

    const entitiesRes = await fetch(
      `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${rankedIds
        .map((x) => x.id)
        .join('|')}&props=claims&format=json&origin=*`,
      {
        headers: { 'User-Agent': WIKI_UA },
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!entitiesRes.ok) return null;
    const eJson: any = await entitiesRes.json();
    const entities = eJson?.entities || {};

    const preferFlagFirst = /\bflag\b/i.test(query);
    const propOrder: Array<{ prop: string; kind: 'logo' | 'flag' }> = preferFlagFirst
      ? [
          { prop: 'P41', kind: 'flag' },
          { prop: 'P154', kind: 'logo' },
          { prop: 'P158', kind: 'logo' },
          { prop: 'P94', kind: 'logo' },
        ]
      : [
          { prop: 'P154', kind: 'logo' },
          { prop: 'P158', kind: 'logo' },
          { prop: 'P94', kind: 'logo' },
          { prop: 'P41', kind: 'flag' },
        ];

    for (const candidate of rankedIds) {
      const claims = entities?.[candidate.id]?.claims;
      if (!claims) continue;
      for (const { prop, kind } of propOrder) {
        const list = Array.isArray(claims[prop]) ? claims[prop] : [];
        for (const item of list) {
          const filename = item?.mainsnak?.datavalue?.value;
          if (typeof filename !== 'string' || !filename.trim()) continue;
          // Reject plain solid color bars, maps, old logos, stadiums, or photos
          if (/(map|member_associations|series_logo|hex-|600px_|building|stadium|hq|\b19[0-9]{2}\b|\b200[0-9]\b|\b201[0-3]\b)/i.test(filename)) {
            continue;
          }
          return {
            url: commonsFile(filename, 320),
            kind,
          };
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Fetches exact current official logo/crest directly from Wikipedia article lead image,
 * strictly validating the article title matches the requested entity and rejecting maps/buildings/old logos.
 */
async function fetchWikipediaArticleCrest(
  wikiTitle: string,
  expectedName: string
): Promise<string | null> {
  try {
    const wikiRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&redirects=1&titles=${encodeURIComponent(
        wikiTitle
      )}&prop=pageimages&piprop=thumbnail&pithumbsize=320&format=json&origin=*`,
      {
        headers: { 'User-Agent': WIKI_UA },
        signal: AbortSignal.timeout(3500),
      }
    );
    if (!wikiRes.ok) return null;
    const wJson: any = await wikiRes.json();
    const page: any = Object.values(wJson?.query?.pages || {})[0];
    if (!page || page.missing !== undefined) return null;
    const resolvedTitle = String(page?.title || '');
    const tokens = getSignificantTokens(expectedName);
    if (tokens.length > 0 && tokenMatchRatio(tokens, resolvedTitle) < 0.5) {
      return null;
    }
    const thumb = typeof page?.thumbnail?.source === 'string' ? page.thumbnail.source : '';
    if (!thumb || !/^https:\/\//i.test(thumb)) return null;
    if (/(map|member_associations|series_logo|2010|2011|2012|2013|199\d|198\d|building|stadium|hq|portrait|headshot)/i.test(thumb)) {
      return null;
    }
    return thumb;
  } catch {
    return null;
  }
}

/**
 * Strictly-verified Bing official logo fallback.
 * REQUIRES strong token match with the requested entity name AND preserves full logo aspect ratio (c=0, NO center-crop!).
 */
async function fetchBingOfficialLogo(query: string, entityName: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://www.bing.com/images/search?q=${encodeURIComponent(query)}&form=HDRSC2&first=1`,
      {
        headers: {
          'User-Agent': BING_UA,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: AbortSignal.timeout(4000),
      }
    );
    if (!res.ok) return null;
    const html = await res.text();
    const matches = [...html.matchAll(/m="(\{[^"]+\})"/g)];
    const tokens = getSignificantTokens(entityName);
    const minRatio = tokens.length <= 1 ? 1 : 0.6;

    const scored: Array<{ url: string; score: number }> = [];
    for (const m of matches) {
      try {
        const raw = m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&');
        const parsed = JSON.parse(raw);
        const turl = typeof parsed.turl === 'string' ? parsed.turl : '';
        const desc = String(parsed.desc || '').toLowerCase();
        const purl = String(parsed.purl || '').toLowerCase();
        if (!turl.includes('mm.bing.net')) continue;
        const idMatch = turl.match(/[?&]id=([^&]+)/);
        const idVal = idMatch ? idMatch[1] : '';
        if (!idVal.startsWith('OIP.')) continue;

        // STRICT RELEVANCE GATE: reject ANY logo result whose title/page does not clearly match this entity!
        const ratio = tokenMatchRatio(tokens, `${desc} ${purl}`);
        if (tokens.length > 0 && ratio < minRatio) continue;

        // Reject unrelated content types
        if (/\b(old|retro|vintage|history\s+of|evolution|19\d\d|200\d|201[0-4]|jersey|shirt|kit|wallpaper|stadium|player|meme|map|fan\s*art|concept|fake)\b/i.test(desc)) {
          continue;
        }

        // Preserve FULL aspect ratio (no c=7 center crop that chops wide wordmarks in half!)
        const base = turl.split('&')[0].split('?')[0];
        const cleanUrl = `${base}?id=${idVal}&w=400&h=400&c=0&rs=1&qlt=92&pid=Api`;
        let score = Math.round(ratio * 50);
        if (/\b(official|logo|crest|emblem|seal|coat\s+of\s+arms|png|svg|transparent)\b/i.test(desc)) score += 24;
        if (/wikipedia|wikimedia|logopedia|seeklogo|brandfetch|worldvectorlogo|1000logos|logos-world|\.gov\b|\.edu\b|\.org\b/i.test(purl)) {
          score += 22;
        }
        if (score >= 45) scored.push({ url: cleanUrl, score });
        if (scored.length >= 10) break;
      } catch {}
    }

    scored.sort((a, b) => b.score - a.score);
    return scored[0]?.url || null;
  } catch {
    return null;
  }
}

export async function lookupOrgLogo(name: string, explicitDomain?: string): Promise<OrgLogoResult> {
  const cleanName = (name || '').trim();

  // 1. Country Flags ALWAYS resolve immediately to exact official ISO 3166-1 flagcdn.com PNG
  const country = lookupCountryFlag(cleanName);
  if (country) {
    return {
      name: country.name,
      domain: '',
      logoUrl: country.flagUrl,
      altUrl: country.largeFlagUrl,
      kind: 'flag',
      countryCode: country.code,
      source: 'flag',
    };
  }

  const known = findKnownOrg(cleanName || explicitDomain || '');
  const canonicalName = known?.canonical || cleanName || explicitDomain || 'Organization';
  const cleanExplicitDomain = explicitDomain
    ? explicitDomain.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]
    : '';
  // NEVER blindly invent `${slug}.com` for unknown clubs/government agencies — only trust verified/explicit domains
  const domain = known?.domain || cleanExplicitDomain || '';
  const cacheKey = `${canonicalName.toLowerCase()}::${domain.toLowerCase()}`;

  const cached = logoCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < LOGO_CACHE_TTL_MS) {
    return cached.data;
  }

  const faviconUrl = domain
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`
    : undefined;

  let result: OrgLogoResult;

  // 2. Verified curated official URL (instant HTTP 200 PNG, zero API rate-limit risk)
  if (known?.directLogoUrl) {
    result = {
      name: canonicalName,
      domain,
      logoUrl: known.directLogoUrl,
      altUrl: known.altLogoUrl || faviconUrl,
      fallbackUrl: faviconUrl,
      kind: known.kind || 'logo',
      source: 'curated',
    };
  } else {
    // 3. Authoritative Wikidata official logo/seal/coat-of-arms/flag + Wikipedia article lead crest
    const wdQuery = known?.wikidataQuery || canonicalName;
    const [wikidataHit, wikiCrest] = await Promise.all([
      fetchWikidataOfficialImage(wdQuery),
      known?.wikiTitle
        ? fetchWikipediaArticleCrest(known.wikiTitle, canonicalName)
        : fetchWikipediaArticleCrest(canonicalName, canonicalName),
    ]);

    if (wikidataHit) {
      result = {
        name: canonicalName,
        domain,
        logoUrl: wikidataHit.url,
        altUrl: wikiCrest || faviconUrl,
        fallbackUrl: faviconUrl,
        kind: wikidataHit.kind,
        source: 'wikidata',
      };
    } else if (wikiCrest) {
      result = {
        name: canonicalName,
        domain,
        logoUrl: wikiCrest,
        altUrl: faviconUrl,
        fallbackUrl: faviconUrl,
        kind: 'logo',
        source: 'wikimedia',
      };
    } else {
      // 4. Strictly-verified Bing official logo fallback (NO center crop, strict entity match)
      const bingLogo = await fetchBingOfficialLogo(
        known?.bingQuery || `${canonicalName} official logo emblem seal png`,
        canonicalName
      );
      if (bingLogo) {
        result = {
          name: canonicalName,
          domain,
          logoUrl: bingLogo,
          altUrl: faviconUrl,
          fallbackUrl: faviconUrl,
          kind: 'logo',
          source: 'bing',
        };
      } else if (faviconUrl) {
        result = {
          name: canonicalName,
          domain,
          logoUrl: faviconUrl,
          fallbackUrl: faviconUrl,
          kind: 'logo',
          source: 'favicon',
        };
      } else {
        // Return 'none' so the client shows a clean monogram instead of a wrong random image!
        result = {
          name: canonicalName,
          domain: '',
          logoUrl: '',
          kind: 'logo',
          source: 'none',
        };
      }
    }
  }

  if (logoCache.size >= 300) {
    const oldest = logoCache.keys().next().value;
    if (oldest) logoCache.delete(oldest);
  }
  logoCache.set(cacheKey, { ts: Date.now(), data: result });
  return result;
}

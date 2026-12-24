export interface CountryFlagInfo {
  name: string;
  code: string;
  flagUrl: string;
  largeFlagUrl: string;
}

interface CountryEntry {
  name: string;
  code: string;
  aliases?: string[];
  safeAcronym?: string[]; // Case-sensitive uppercase-only acronyms (e.g. USA, UK, UAE)
}

export const COUNTRIES: CountryEntry[] = [
  { name: 'Afghanistan', code: 'af' },
  { name: 'Albania', code: 'al' },
  { name: 'Algeria', code: 'dz' },
  { name: 'Andorra', code: 'ad' },
  { name: 'Angola', code: 'ao' },
  { name: 'Antigua and Barbuda', code: 'ag' },
  { name: 'Argentina', code: 'ar' },
  { name: 'Armenia', code: 'am' },
  { name: 'Australia', code: 'au' },
  { name: 'Austria', code: 'at' },
  { name: 'Azerbaijan', code: 'az' },
  { name: 'Bahamas', code: 'bs' },
  { name: 'Bahrain', code: 'bh' },
  { name: 'Bangladesh', code: 'bd' },
  { name: 'Barbados', code: 'bb' },
  { name: 'Belarus', code: 'by' },
  { name: 'Belgium', code: 'be' },
  { name: 'Belize', code: 'bz' },
  { name: 'Benin', code: 'bj' },
  { name: 'Bhutan', code: 'bt' },
  { name: 'Bolivia', code: 'bo' },
  { name: 'Bosnia and Herzegovina', code: 'ba', aliases: ['bosnia'] },
  { name: 'Botswana', code: 'bw' },
  { name: 'Brazil', code: 'br', aliases: ['brasil'] },
  { name: 'Brunei', code: 'bn' },
  { name: 'Bulgaria', code: 'bg' },
  { name: 'Burkina Faso', code: 'bf' },
  { name: 'Burundi', code: 'bi' },
  { name: 'Cambodia', code: 'kh' },
  { name: 'Cameroon', code: 'cm' },
  { name: 'Canada', code: 'ca' },
  { name: 'Cape Verde', code: 'cv', aliases: ['cabo verde'] },
  { name: 'Central African Republic', code: 'cf' },
  { name: 'Chad', code: 'td' },
  { name: 'Chile', code: 'cl' },
  { name: 'China', code: 'cn', aliases: ["people's republic of china"] },
  { name: 'Colombia', code: 'co' },
  { name: 'Comoros', code: 'km' },
  { name: 'Congo', code: 'cg', aliases: ['republic of the congo'] },
  { name: 'Democratic Republic of the Congo', code: 'cd', aliases: ['dr congo'] },
  { name: 'Costa Rica', code: 'cr' },
  { name: 'Croatia', code: 'hr' },
  { name: 'Cuba', code: 'cu' },
  { name: 'Cyprus', code: 'cy' },
  { name: 'Czech Republic', code: 'cz', aliases: ['czechia'] },
  { name: 'Denmark', code: 'dk' },
  { name: 'Djibouti', code: 'dj' },
  { name: 'Dominica', code: 'dm' },
  { name: 'Dominican Republic', code: 'do' },
  { name: 'Ecuador', code: 'ec' },
  { name: 'Egypt', code: 'eg' },
  { name: 'El Salvador', code: 'sv' },
  { name: 'England', code: 'gb-eng' },
  { name: 'Equatorial Guinea', code: 'gq' },
  { name: 'Eritrea', code: 'er' },
  { name: 'Estonia', code: 'ee' },
  { name: 'Eswatini', code: 'sz', aliases: ['swaziland'] },
  { name: 'Ethiopia', code: 'et' },
  { name: 'Fiji', code: 'fj' },
  { name: 'Finland', code: 'fi' },
  { name: 'France', code: 'fr' },
  { name: 'Gabon', code: 'ga' },
  { name: 'Gambia', code: 'gm' },
  { name: 'Georgia', code: 'ge' },
  { name: 'Germany', code: 'de' },
  { name: 'Ghana', code: 'gh' },
  { name: 'Greece', code: 'gr' },
  { name: 'Grenada', code: 'gd' },
  { name: 'Guatemala', code: 'gt' },
  { name: 'Guinea', code: 'gn' },
  { name: 'Guinea-Bissau', code: 'gw' },
  { name: 'Guyana', code: 'gy' },
  { name: 'Haiti', code: 'ht' },
  { name: 'Honduras', code: 'hn' },
  { name: 'Hong Kong', code: 'hk' },
  { name: 'Hungary', code: 'hu' },
  { name: 'Iceland', code: 'is' },
  { name: 'India', code: 'in', aliases: ['republic of india'] },
  { name: 'Indonesia', code: 'id' },
  { name: 'Iran', code: 'ir' },
  { name: 'Iraq', code: 'iq' },
  { name: 'Ireland', code: 'ie' },
  { name: 'Israel', code: 'il' },
  { name: 'Italy', code: 'it' },
  { name: 'Ivory Coast', code: 'ci', aliases: ["cote d'ivoire", "côte d'ivoire"] },
  { name: 'Jamaica', code: 'jm' },
  { name: 'Japan', code: 'jp' },
  { name: 'Jordan', code: 'jo' },
  { name: 'Kazakhstan', code: 'kz' },
  { name: 'Kenya', code: 'ke' },
  { name: 'Kiribati', code: 'ki' },
  { name: 'Kosovo', code: 'xk' },
  { name: 'Kuwait', code: 'kw' },
  { name: 'Kyrgyzstan', code: 'kg' },
  { name: 'Laos', code: 'la' },
  { name: 'Latvia', code: 'lv' },
  { name: 'Lebanon', code: 'lb' },
  { name: 'Lesotho', code: 'ls' },
  { name: 'Liberia', code: 'lr' },
  { name: 'Libya', code: 'ly' },
  { name: 'Liechtenstein', code: 'li' },
  { name: 'Lithuania', code: 'lt' },
  { name: 'Luxembourg', code: 'lu' },
  { name: 'Madagascar', code: 'mg' },
  { name: 'Malawi', code: 'mw' },
  { name: 'Malaysia', code: 'my' },
  { name: 'Maldives', code: 'mv' },
  { name: 'Mali', code: 'ml' },
  { name: 'Malta', code: 'mt' },
  { name: 'Marshall Islands', code: 'mh' },
  { name: 'Mauritania', code: 'mr' },
  { name: 'Mauritius', code: 'mu' },
  { name: 'Mexico', code: 'mx' },
  { name: 'Micronesia', code: 'fm' },
  { name: 'Moldova', code: 'md' },
  { name: 'Monaco', code: 'mc' },
  { name: 'Mongolia', code: 'mn' },
  { name: 'Montenegro', code: 'me' },
  { name: 'Morocco', code: 'ma' },
  { name: 'Mozambique', code: 'mz' },
  { name: 'Myanmar', code: 'mm', aliases: ['burma'] },
  { name: 'Namibia', code: 'na' },
  { name: 'Nauru', code: 'nr' },
  { name: 'Nepal', code: 'np' },
  { name: 'Netherlands', code: 'nl', aliases: ['holland'] },
  { name: 'New Zealand', code: 'nz' },
  { name: 'Nicaragua', code: 'ni' },
  { name: 'Niger', code: 'ne' },
  { name: 'Nigeria', code: 'ng' },
  { name: 'North Korea', code: 'kp' },
  { name: 'North Macedonia', code: 'mk', aliases: ['macedonia'] },
  { name: 'Northern Ireland', code: 'gb-nir' },
  { name: 'Norway', code: 'no' },
  { name: 'Oman', code: 'om' },
  { name: 'Pakistan', code: 'pk' },
  { name: 'Palau', code: 'pw' },
  { name: 'Palestine', code: 'ps' },
  { name: 'Panama', code: 'pa' },
  { name: 'Papua New Guinea', code: 'pg' },
  { name: 'Paraguay', code: 'py' },
  { name: 'Peru', code: 'pe' },
  { name: 'Philippines', code: 'ph' },
  { name: 'Poland', code: 'pl' },
  { name: 'Portugal', code: 'pt' },
  { name: 'Puerto Rico', code: 'pr' },
  { name: 'Qatar', code: 'qa' },
  { name: 'Romania', code: 'ro' },
  { name: 'Russia', code: 'ru', aliases: ['russian federation'] },
  { name: 'Rwanda', code: 'rw' },
  { name: 'Saint Kitts and Nevis', code: 'kn' },
  { name: 'Saint Lucia', code: 'lc' },
  { name: 'Saint Vincent and the Grenadines', code: 'vc' },
  { name: 'Samoa', code: 'ws' },
  { name: 'San Marino', code: 'sm' },
  { name: 'Saudi Arabia', code: 'sa', aliases: ['kingdom of saudi arabia'], safeAcronym: ['KSA'] },
  { name: 'Scotland', code: 'gb-sct' },
  { name: 'Senegal', code: 'sn' },
  { name: 'Serbia', code: 'rs' },
  { name: 'Seychelles', code: 'sc' },
  { name: 'Sierra Leone', code: 'sl' },
  { name: 'Singapore', code: 'sg' },
  { name: 'Slovakia', code: 'sk' },
  { name: 'Slovenia', code: 'si' },
  { name: 'Solomon Islands', code: 'sb' },
  { name: 'Somalia', code: 'so' },
  { name: 'South Africa', code: 'za' },
  { name: 'South Korea', code: 'kr', aliases: ['republic of korea'] },
  { name: 'South Sudan', code: 'ss' },
  { name: 'Spain', code: 'es' },
  { name: 'Sri Lanka', code: 'lk' },
  { name: 'Sudan', code: 'sd' },
  { name: 'Suriname', code: 'sr' },
  { name: 'Sweden', code: 'se' },
  { name: 'Switzerland', code: 'ch' },
  { name: 'Syria', code: 'sy' },
  { name: 'Taiwan', code: 'tw' },
  { name: 'Tajikistan', code: 'tj' },
  { name: 'Tanzania', code: 'tz' },
  { name: 'Thailand', code: 'th' },
  { name: 'Timor-Leste', code: 'tl', aliases: ['east timor'] },
  { name: 'Togo', code: 'tg' },
  { name: 'Tonga', code: 'to' },
  { name: 'Trinidad and Tobago', code: 'tt' },
  { name: 'Tunisia', code: 'tn' },
  { name: 'Turkey', code: 'tr', aliases: ['türkiye', 'turkiye'] },
  { name: 'Turkmenistan', code: 'tm' },
  { name: 'Tuvalu', code: 'tv' },
  { name: 'Uganda', code: 'ug' },
  { name: 'Ukraine', code: 'ua' },
  { name: 'United Arab Emirates', code: 'ae', safeAcronym: ['UAE'] },
  { name: 'United Kingdom', code: 'gb', aliases: ['great britain', 'britain'], safeAcronym: ['UK'] },
  {
    name: 'United States',
    code: 'us',
    aliases: ['united states of america', 'u.s.a.', 'u.s.'],
    safeAcronym: ['USA'],
  },
  { name: 'Uruguay', code: 'uy' },
  { name: 'Uzbekistan', code: 'uz' },
  { name: 'Vanuatu', code: 'vu' },
  { name: 'Vatican City', code: 'va', aliases: ['holy see'] },
  { name: 'Venezuela', code: 've' },
  { name: 'Vietnam', code: 'vn', aliases: ['viet nam'] },
  { name: 'Wales', code: 'gb-wls' },
  { name: 'Yemen', code: 'ye' },
  { name: 'Zambia', code: 'zm' },
  { name: 'Zimbabwe', code: 'zw' },
];

// Sort longest names first so "South Korea" matches before "Korea", "United States" before "States", "Saudi Arabia" before "Arabia", etc.
const COMPILED_COUNTRIES = COUNTRIES.map((entry) => {
  const names = [entry.name, ...(entry.aliases || [])].sort((a, b) => b.length - a.length);
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return {
    entry,
    nameRegexes: names.map((n) => new RegExp(`\\b${escape(n)}\\b`, 'i')),
    acronymRegexes: (entry.safeAcronym || []).map((a) => new RegExp(`\\b${escape(a)}\\b`)),
  };
}).sort((a, b) => b.entry.name.length - a.entry.name.length);

// Exact lookup map for fast direct name/code matching
const EXACT_COUNTRY_MAP = new Map<string, CountryEntry>();
for (const c of COUNTRIES) {
  EXACT_COUNTRY_MAP.set(c.name.toLowerCase(), c);
  EXACT_COUNTRY_MAP.set(c.code.toLowerCase(), c);
  for (const a of c.aliases || []) {
    EXACT_COUNTRY_MAP.set(a.toLowerCase(), c);
  }
  for (const ac of c.safeAcronym || []) {
    EXACT_COUNTRY_MAP.set(ac.toLowerCase(), c);
  }
}

export function buildFlagInfo(entry: CountryEntry): CountryFlagInfo {
  return {
    name: entry.name,
    code: entry.code,
    flagUrl: `https://flagcdn.com/w320/${entry.code}.png`,
    largeFlagUrl: `https://flagcdn.com/w640/${entry.code}.png`,
  };
}

/**
 * Matches a country name, alias, ISO code, or "<country> flag" / "flag of <country>" phrase.
 * Explicitly skips government/agency queries like "Government of Bangladesh" so those resolve to official government seals instead!
 */
export function lookupCountryFlag(input: string): CountryFlagInfo | null {
  const raw = (input || '').trim();
  if (!raw) return null;

  // Do NOT treat government agencies, ministries, parliaments, or clubs as bare country flags
  if (
    /\b(government|ministry|department|parliament|embassy|commission|bureau|agency|police|army|navy|air\s+force|bank|university|fc|sc|club|federation|association|league|championship|cup|seal|coat\s+of\s+arms|emblem)\b/i.test(
      raw
    )
  ) {
    return null;
  }

  // Strip common flag phrasing: "flag of Bangladesh", "Bangladesh national flag", etc.
  const stripped = raw
    .replace(/\b(official|national|country|the|of|flag|flags|banner|photo|image|picture)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  if (!stripped) return null;

  const exact = EXACT_COUNTRY_MAP.get(stripped) || EXACT_COUNTRY_MAP.get(raw.toLowerCase());
  if (exact) return buildFlagInfo(exact);

  return null;
}

/**
 * Returns true if the image search query explicitly asks for a country flag.
 */
export function lookupFlagForImageQuery(query: string): CountryFlagInfo | null {
  const raw = (query || '').trim();
  if (!raw) return null;
  if (!/\bflag\b/i.test(raw)) return null;
  return lookupCountryFlag(raw);
}

/**
 * Detects countries mentioned in a prompt or response text (prioritizing prompt mentions first).
 * Skips ambiguous standalone words like "Turkey" when clearly about food ("roast turkey", "turkey recipe").
 */
export function detectMentionedCountries(text: string, maxCount = 4): CountryFlagInfo[] {
  const sample = (text || '').slice(0, 2600);
  if (!sample.trim()) return [];

  const isFoodTurkey =
    /\b(roast|roasted|stuffed|baked|smoked|grilled|recipe|thanksgiving|gravy|breast|sandwich|slices|cook|cooking)\s+turkey\b|\bturkey\s+(recipe|sandwich|burger|gravy|meat|breast|wrap|soup|dinner)\b/i.test(
      sample
    );
  const isStateGeorgia =
    /\b(atlanta|savannah|state of georgia|georgia tech|georgia,\s*(us|usa|united states))\b/i.test(
      sample
    );
  const isPeopleJordan = /\bmichael\s+jordan\b|\bair\s+jordan\b/i.test(sample);
  const isFruitName = /\b(nigerian|guinea\s+pig)\b/i.test(sample);

  const found: CountryFlagInfo[] = [];
  const seen = new Set<string>();

  for (const item of COMPILED_COUNTRIES) {
    const code = item.entry.code;
    if (seen.has(code)) continue;

    // Disambiguate common non-country collisions
    if (code === 'tr' && isFoodTurkey && !/\b(istanbul|ankara|ottoman|türkiye|turkiye|country|republic of turkey)\b/i.test(sample)) {
      continue;
    }
    if (code === 'ge' && isStateGeorgia && !/\b(tbilisi|caucasus|country of georgia)\b/i.test(sample)) {
      continue;
    }
    if (code === 'jo' && isPeopleJordan && !/\b(amman|petra|dead sea|hashemite|kingdom of jordan)\b/i.test(sample)) {
      continue;
    }
    if (code === 'gn' && isFruitName && !/\b(conakry|west africa)\b/i.test(sample)) {
      continue;
    }
    // Avoid "India ink" / "Niger" inside "Nigeria" (handled by word boundary + longest-first)
    if (code === 'ne' && /\bnigeria\b/i.test(sample) && !/\bniger\b(?!ia)/i.test(sample)) {
      continue;
    }
    if (code === 'gb' && /\b(england|scotland|wales)\b/i.test(sample) && !/\b(united kingdom|great britain|britain|\bUK\b)\b/i.test(sample)) {
      continue;
    }
    // Avoid "Jordan" alone matching Michael Jordan if no context
    if (code === 'jo' && /\bjordan\b/i.test(sample) && /\b(nba|basketball|bulls|goat|sneakers|lebron|kobe)\b/i.test(sample) && !/\b(amman|petra|middle east)\b/i.test(sample)) {
      continue;
    }

    const matched =
      item.nameRegexes.some((re) => re.test(sample)) ||
      item.acronymRegexes.some((re) => re.test(sample));

    if (matched) {
      seen.add(code);
      found.push(buildFlagInfo(item.entry));
      if (found.length >= maxCount) break;
    }
  }

  return found;
}

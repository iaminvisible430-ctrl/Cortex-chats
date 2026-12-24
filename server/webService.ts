import dns from 'dns/promises';
import net from 'net';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

export interface WebSearchResult {
  title: string;
  snippet: string;
  url: string;
  domain: string;
  source: string;
}

export interface WebSearchResponse {
  success: boolean;
  query: string;
  results: WebSearchResult[];
  error?: string;
}

export interface WebsiteAnalysisResponse {
  success: boolean;
  url: string;
  domain?: string;
  statusCode?: number;
  title?: string;
  description?: string;
  siteName?: string;
  ogImage?: string;
  headings?: Array<{ level: string; text: string }>;
  sampleLinks?: Array<{ text: string; href: string }>;
  wordCount?: number;
  techStack?: string[];
  extractedText?: string;
  metaTags?: Record<string, string>;
  error?: string;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_m, code) => {
      const n = Number(code);
      return Number.isFinite(n) && n > 0 && n < 1114111 ? String.fromCodePoint(n) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const n = parseInt(hex, 16);
      return Number.isFinite(n) && n > 0 && n < 1114111 ? String.fromCodePoint(n) : '';
    });
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

function isPrivateIp(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (family === 6) {
    const lower = ip.toLowerCase();
    if (lower === '::' || lower === '::1') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
    if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) {
      return true;
    }
    if (lower.startsWith('::ffff:')) {
      return isPrivateIp(lower.slice(7));
    }
    return false;
  }
  return true;
}

async function assertPublicHttpUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL format');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS URLs are supported');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    throw new Error('Private or local network URLs are not allowed');
  }

  // Literal IP check
  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      throw new Error('Private or reserved IP addresses are not allowed');
    }
    return parsed;
  }

  // Resolve DNS records to block private/metadata targets
  const addresses = await dns.lookup(host, { all: true });
  if (!addresses.length) {
    throw new Error('Could not resolve hostname');
  }
  for (const addr of addresses) {
    if (isPrivateIp(addr.address)) {
      throw new Error('Resolved address points to a restricted network');
    }
  }

  return parsed;
}

function normalizeHttpUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

function isSafeExternalUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function runWebSearch(query: string, maxResults = 6): Promise<WebSearchResponse> {
  const limit = Math.max(1, Math.min(12, Math.floor(maxResults || 6)));
  const results: WebSearchResult[] = [];

  // 1. Primary: DuckDuckGo Lite HTML endpoint via native fetch
  try {
    const body = new URLSearchParams({ q: query }).toString();
    const res = await fetch('https://lite.duckduckgo.com/lite/', {
      method: 'POST',
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
      signal: AbortSignal.timeout(7000),
    });

    if (res.ok) {
      const html = await res.text();
      const linkRegex =
        /<a\s+rel=["']nofollow["']\s+href=["']([^"']+)["']\s+class=["']result-link["']>([\s\S]*?)<\/a>/gi;
      const snippetRegex = /<td\s+class=["']result-snippet["']>([\s\S]*?)<\/td>/gi;

      const linkMatches: Array<{ href: string; title: string }> = [];
      let m: RegExpExecArray | null;
      while ((m = linkRegex.exec(html)) !== null) {
        linkMatches.push({ href: decodeHtmlEntities(m[1]), title: stripTags(m[2]) });
      }

      const snippetMatches: string[] = [];
      while ((m = snippetRegex.exec(html)) !== null) {
        snippetMatches.push(stripTags(m[1]));
      }

      for (let i = 0; i < linkMatches.length; i++) {
        const { href, title } = linkMatches[i];
        if (
          href.includes('duckduckgo.com/y.js') ||
          href.includes('ad_provider=') ||
          href.includes('bing.com/aclick')
        ) {
          continue;
        }

        let cleanUrl = href;
        if (href.includes('uddg=')) {
          try {
            const parsedRedirect = new URL(href.startsWith('http') ? href : `https:${href}`);
            const uddg = parsedRedirect.searchParams.get('uddg');
            if (uddg) cleanUrl = uddg;
          } catch {
            // Keep original href
          }
        }

        if (!isSafeExternalUrl(cleanUrl) || !title) continue;
        if (results.some((r) => r.url === cleanUrl)) continue;

        let domain = 'web';
        try {
          domain = new URL(cleanUrl).hostname.replace(/^www\./, '');
        } catch {
          domain = 'web';
        }

        results.push({
          title,
          snippet: snippetMatches[i] || `Web search results for ${query}`,
          url: cleanUrl,
          domain,
          source: 'Web Search',
        });

        if (results.length >= limit) break;
      }
    }
  } catch {
    // Fall through to instant API fallback
  }

  // 2. Fallback: DuckDuckGo Instant Answer JSON API
  if (results.length < 2) {
    try {
      const apiUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
      const res = await fetch(apiUrl, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(5000),
      });

      if (res.ok) {
        const data: any = await res.json();
        if (data?.AbstractText && data?.AbstractURL && isSafeExternalUrl(data.AbstractURL)) {
          const domain = new URL(data.AbstractURL).hostname.replace(/^www\./, '');
          if (!results.some((r) => r.url === data.AbstractURL)) {
            results.push({
              title: data.Heading || query,
              snippet: data.AbstractText,
              url: data.AbstractURL,
              domain,
              source: 'Web Instant',
            });
          }
        }

        if (Array.isArray(data?.RelatedTopics)) {
          for (const topic of data.RelatedTopics) {
            if (results.length >= limit) break;
            if (topic && typeof topic === 'object' && topic.Text && topic.FirstURL && isSafeExternalUrl(topic.FirstURL)) {
              const domain = new URL(topic.FirstURL).hostname.replace(/^www\./, '');
              if (!results.some((r) => r.url === topic.FirstURL)) {
                results.push({
                  title: String(topic.Text).split(' - ')[0],
                  snippet: String(topic.Text),
                  url: topic.FirstURL,
                  domain,
                  source: 'Web',
                });
              }
            }
          }
        }
      }
    } catch {
      // Return whatever results we gathered
    }
  }

  return {
    success: true,
    query,
    results: results.slice(0, limit),
  };
}

function extractMetaTags(html: string): Record<string, string> {
  const tags: Record<string, string> = {};
  const metaRegex = /<meta\s+([^>]+)>/gi;
  let m: RegExpExecArray | null;
  while ((m = metaRegex.exec(html)) !== null) {
    const attrs = m[1];
    const nameMatch = attrs.match(/(?:name|property)=["']([^"']+)["']/i);
    const contentMatch = attrs.match(/content=["']([^"']*)["']/i);
    if (nameMatch && contentMatch) {
      tags[nameMatch[1].toLowerCase()] = decodeHtmlEntities(contentMatch[1]).trim();
    }
  }
  return tags;
}

export async function runWebsiteAnalysis(rawUrl: string): Promise<WebsiteAnalysisResponse> {
  const normalized = normalizeHttpUrl(rawUrl);

  try {
    let currentUrl = await assertPublicHttpUrl(normalized);
    let response: Response | null = null;

    // Follow up to 3 redirects safely, validating every hop against SSRF rules
    for (let hop = 0; hop <= 3; hop++) {
      const res = await fetch(currentUrl.toString(), {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        redirect: 'manual',
        signal: AbortSignal.timeout(8000),
      });

      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        if (!loc || hop === 3) {
          throw new Error('Too many redirects');
        }
        const nextUrl = new URL(loc, currentUrl).toString();
        currentUrl = await assertPublicHttpUrl(nextUrl);
        continue;
      }

      response = res;
      break;
    }

    if (!response) {
      throw new Error('No response received from website');
    }

    const contentLength = Number(response.headers.get('content-length') || 0);
    if (contentLength > 2_500_000) {
      throw new Error('Target page exceeds maximum supported size');
    }

    const rawBuffer = await response.text();
    const rawHtml = rawBuffer.slice(0, 2_000_000);
    const finalUrl = currentUrl.toString();
    const domain = currentUrl.hostname.replace(/^www\./, '');

    const metaTags = extractMetaTags(rawHtml);
    const titleMatch = rawHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title =
      (titleMatch ? stripTags(titleMatch[1]) : '') ||
      metaTags['og:title'] ||
      metaTags['twitter:title'] ||
      'Website Document';
    const description =
      metaTags.description || metaTags['og:description'] || metaTags['twitter:description'] || '';
    const ogImage = metaTags['og:image'] || metaTags['twitter:image'] || '';
    const siteName = metaTags['og:site_name'] || domain;

    // Extract headings (h1-h4)
    const headings: Array<{ level: string; text: string }> = [];
    const headingRegex = /<(h[1-4])[^>]*>([\s\S]*?)<\/\1>/gi;
    let hm: RegExpExecArray | null;
    while ((hm = headingRegex.exec(rawHtml)) !== null && headings.length < 12) {
      const text = stripTags(hm[2]);
      if (text.length > 2) {
        headings.push({ level: hm[1].toUpperCase(), text });
      }
    }

    // Extract sample safe links
    const sampleLinks: Array<{ text: string; href: string }> = [];
    const linkRegex = /<a\s+[^>]*href=["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let lm: RegExpExecArray | null;
    while ((lm = linkRegex.exec(rawHtml)) !== null && sampleLinks.length < 10) {
      const hrefRaw = decodeHtmlEntities(lm[1]).trim();
      const text = stripTags(lm[2]).slice(0, 60);
      if (text.length <= 2) continue;
      try {
        const resolvedHref = new URL(hrefRaw, finalUrl).toString();
        if (isSafeExternalUrl(resolvedHref)) {
          sampleLinks.push({ text, href: resolvedHref });
        }
      } catch {
        // Ignore malformed links
      }
    }

    // Clean body text
    const strippedBody = rawHtml
      .replace(/<(script|style|noscript|svg|head|iframe)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' ');
    const cleanBody = decodeHtmlEntities(strippedBody).replace(/\s+/g, ' ').trim();
    const words = cleanBody ? cleanBody.split(' ') : [];
    const wordCount = words.length;
    const extractedText = words.slice(0, 1500).join(' ');

    // Detect front-end tech signals
    const htmlLower = rawHtml.toLowerCase();
    const techStack: string[] = [];
    if (htmlLower.includes('react') || htmlLower.includes('_next')) techStack.push('React / Next.js');
    if (htmlLower.includes('tailwind')) techStack.push('Tailwind CSS');
    if (htmlLower.includes('vue') || htmlLower.includes('nuxt')) techStack.push('Vue.js / Nuxt');
    if (htmlLower.includes('bootstrap')) techStack.push('Bootstrap');
    if (htmlLower.includes('wordpress') || htmlLower.includes('wp-content')) techStack.push('WordPress');
    if (htmlLower.includes('shopify')) techStack.push('Shopify');
    if (htmlLower.includes('cloudflare')) techStack.push('Cloudflare CDN');
    if (htmlLower.includes('google-analytics') || htmlLower.includes('gtag')) {
      techStack.push('Google Analytics');
    }

    const filteredMeta: Record<string, string> = {};
    for (const key of ['author', 'keywords', 'theme-color', 'viewport', 'og:type']) {
      if (metaTags[key]) filteredMeta[key] = metaTags[key];
    }

    return {
      success: true,
      url: finalUrl,
      domain,
      statusCode: response.status,
      title,
      description,
      siteName,
      ogImage: ogImage && isSafeExternalUrl(ogImage) ? ogImage : '',
      headings,
      sampleLinks,
      wordCount,
      techStack,
      extractedText,
      metaTags: filteredMeta,
    };
  } catch (err: any) {
    return {
      success: false,
      url: normalized,
      error: err?.message || 'Failed to analyze website',
    };
  }
}

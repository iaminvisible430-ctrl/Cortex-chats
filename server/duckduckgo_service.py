#!/usr/bin/env python3
"""
DuckDuckGo Web Search & Deep Website Analysis Engine
Fast, resilient organic web search & website crawler.
"""

import sys
import json
import urllib.request
import urllib.parse
import urllib.error
import re
import ssl
from html.parser import HTMLParser

ssl_context = ssl._create_unverified_context()
USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"

class HTMLPageExtractor(HTMLParser):
    def __init__(self):
        super().__init__()
        self.reset()
        self.text_parts = []
        self.title = ""
        self.in_title = False
        self.meta_tags = {}
        self.headings = []
        self.current_heading_tag = None
        self.current_heading_text = ""
        self.links = []
        self.current_link = None
        self.current_link_text = ""
        self.ignore_tags = {"script", "style", "noscript", "svg", "path", "head", "iframe"}
        self.current_ignore = False

    def handle_starttag(self, tag, attrs):
        attr_dict = dict(attrs)
        tag_lower = tag.lower()

        if tag_lower in self.ignore_tags:
            self.current_ignore = True
            return

        if tag_lower == "title":
            self.in_title = True
        elif tag_lower == "meta":
            name = attr_dict.get("name", "").lower() or attr_dict.get("property", "").lower()
            content = attr_dict.get("content", "")
            if name and content:
                self.meta_tags[name] = content
        elif tag_lower in {"h1", "h2", "h3", "h4"}:
            self.current_heading_tag = tag_lower
            self.current_heading_text = ""
        elif tag_lower == "a" and "href" in attr_dict:
            self.current_link = attr_dict["href"]
            self.current_link_text = ""

    def handle_endtag(self, tag):
        tag_lower = tag.lower()
        if tag_lower in self.ignore_tags:
            self.current_ignore = False
        elif tag_lower == "title":
            self.in_title = False
        elif tag_lower in {"h1", "h2", "h3", "h4"} and self.current_heading_tag:
            clean_h = self.current_heading_text.strip()
            if clean_h and len(clean_h) > 2:
                self.headings.append({"level": self.current_heading_tag.upper(), "text": clean_h})
            self.current_heading_tag = None
        elif tag_lower == "a" and self.current_link:
            clean_t = self.current_link_text.strip()
            if clean_t and len(clean_t) > 2 and not self.current_link.startswith("#"):
                self.links.append({"text": clean_t[:60], "href": self.current_link})
            self.current_link = None

    def handle_data(self, data):
        if self.current_ignore:
            return
        if self.in_title:
            self.title += data
        elif self.current_heading_tag:
            self.current_heading_text += data
        elif self.current_link:
            self.current_link_text += data

        cleaned = re.sub(r'\s+', ' ', data)
        if cleaned.strip():
            self.text_parts.append(cleaned)

    def get_text(self):
        return ' '.join(self.text_parts)


def duckduckgo_search(query: str, max_results: int = 6):
    """
    Search DuckDuckGo returning organic results.
    """
    results = []
    
    # 1. Primary: DuckDuckGo Lite endpoint
    try:
        url = 'https://lite.duckduckgo.com/lite/'
        data = urllib.parse.urlencode({'q': query}).encode('utf-8')
        req = urllib.request.Request(url, data=data, headers={
            'User-Agent': USER_AGENT,
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Content-Type': 'application/x-www-form-urlencoded'
        })
        with urllib.request.urlopen(req, timeout=7, context=ssl_context) as res:
            html = res.read().decode('utf-8', errors='ignore')
            
            link_matches = re.findall(r'<a\s+rel=[\"\']nofollow[\"\']\s+href=[\"\']([^\"\']+)[\"\']\s+class=[\"\']result-link[\"\']>(.*?)</a>', html, re.DOTALL)
            snippet_matches = re.findall(r'<td\s+class=[\"\']result-snippet[\"\']>(.*?)</td>', html, re.DOTALL)
            
            for i, (link_url, title_raw) in enumerate(link_matches):
                # Filter out ads and tracking redirects
                if 'duckduckgo.com/y.js' in link_url or 'ad_provider=' in link_url or 'bing.com/aclick' in link_url:
                    continue

                title = re.sub(r'<[^>]+>', '', title_raw).strip()
                snippet = ''
                if i < len(snippet_matches):
                    snippet = re.sub(r'<[^>]+>', '', snippet_matches[i]).strip()
                
                clean_url = link_url
                if 'uddg=' in link_url:
                    parsed_qs = urllib.parse.parse_qs(urllib.parse.urlparse(link_url).query)
                    if 'uddg' in parsed_qs:
                        clean_url = parsed_qs['uddg'][0]
                
                domain = urllib.parse.urlparse(clean_url).netloc.replace('www.', '')
                if clean_url and title and not any(r['url'] == clean_url for r in results):
                    results.append({
                        'title': title,
                        'snippet': snippet or f'Web search results for {query}',
                        'url': clean_url,
                        'domain': domain or 'web',
                        'source': 'DuckDuckGo Web'
                    })
                if len(results) >= max_results:
                    break
    except Exception:
        pass

    # 2. Fallback: DuckDuckGo Instant API
    if len(results) < 2:
        try:
            api_url = f"https://api.duckduckgo.com/?q={urllib.parse.quote_plus(query)}&format=json&no_html=1&skip_disambig=1"
            req = urllib.request.Request(api_url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=5, context=ssl_context) as response:
                if response.status == 200:
                    data = json.loads(response.read().decode('utf-8', errors='ignore'))
                    if data.get("AbstractText") and data.get("AbstractURL"):
                        results.append({
                            "title": data.get("Heading") or query,
                            "snippet": data.get("AbstractText"),
                            "url": data.get("AbstractURL"),
                            "domain": urllib.parse.urlparse(data.get("AbstractURL")).netloc.replace("www.", ""),
                            "source": "DuckDuckGo Instant"
                        })
                    for topic in data.get("RelatedTopics", []):
                        if isinstance(topic, dict) and topic.get("Text") and topic.get("FirstURL"):
                            url_t = topic.get("FirstURL")
                            domain = urllib.parse.urlparse(url_t).netloc.replace("www.", "")
                            results.append({
                                "title": topic.get("Text").split(" - ")[0],
                                "snippet": topic.get("Text"),
                                "url": url_t,
                                "domain": domain,
                                "source": "DuckDuckGo"
                            })
                            if len(results) >= max_results:
                                break
        except Exception:
            pass

    return results[:max_results]


def analyze_website(url: str):
    """
    Crawls and extracts full content, meta tags, headers, and site stats.
    """
    if not url.startswith("http://") and not url.startswith("https://"):
        url = "https://" + url

    try:
        req = urllib.request.Request(url, headers={
            "User-Agent": USER_AGENT,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9"
        })
        with urllib.request.urlopen(req, timeout=8, context=ssl_context) as response:
            final_url = response.geturl()
            status_code = response.status
            raw_html = response.read().decode('utf-8', errors='ignore')
            
            parser = HTMLPageExtractor()
            parser.feed(raw_html)
            
            title = parser.title.strip() or parser.meta_tags.get("og:title", "") or parser.meta_tags.get("twitter:title", "")
            description = parser.meta_tags.get("description") or parser.meta_tags.get("og:description") or parser.meta_tags.get("twitter:description") or ""
            og_image = parser.meta_tags.get("og:image") or parser.meta_tags.get("twitter:image") or ""
            site_name = parser.meta_tags.get("og:site_name") or urllib.parse.urlparse(final_url).netloc.replace("www.", "")
            
            clean_body = parser.get_text()
            words = clean_body.split()
            word_count = len(words)
            extracted_text = ' '.join(words[:1500])

            # Detect front-end tech and framework signals
            tech_stack = []
            html_lower = raw_html.lower()
            if "react" in html_lower or "_next" in html_lower:
                tech_stack.append("React / Next.js")
            if "tailwind" in html_lower:
                tech_stack.append("Tailwind CSS")
            if "vue" in html_lower or "nuxt" in html_lower:
                tech_stack.append("Vue.js / Nuxt")
            if "bootstrap" in html_lower:
                tech_stack.append("Bootstrap")
            if "wordpress" in html_lower or "wp-content" in html_lower:
                tech_stack.append("WordPress")
            if "shopify" in html_lower:
                tech_stack.append("Shopify")
            if "cloudflare" in html_lower:
                tech_stack.append("Cloudflare CDN")
            if "google-analytics" in html_lower or "gtag" in html_lower:
                tech_stack.append("Google Analytics")

            return {
                "success": True,
                "url": final_url,
                "domain": urllib.parse.urlparse(final_url).netloc.replace("www.", ""),
                "statusCode": status_code,
                "title": title or "Website Document",
                "description": description,
                "siteName": site_name,
                "ogImage": og_image,
                "headings": parser.headings[:12],
                "sampleLinks": parser.links[:10],
                "wordCount": word_count,
                "techStack": tech_stack,
                "extractedText": extracted_text,
                "metaTags": {k: v for k, v in parser.meta_tags.items() if k in ["author", "keywords", "theme-color", "viewport", "og:type"]}
            }
    except Exception as e:
        return {
            "success": False,
            "url": url,
            "error": str(e)
        }


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(json.dumps({"error": "Usage: python duckduckgo_service.py [search|analyze] <target> [limit]"}))
        sys.exit(1)

    action = sys.argv[1]
    target = sys.argv[2]
    
    if action == "search":
        limit = int(sys.argv[3]) if len(sys.argv) > 3 else 6
        results = duckduckgo_search(target, limit)
        print(json.dumps({"success": True, "query": target, "results": results}))
    elif action == "analyze":
        analysis = analyze_website(target)
        print(json.dumps(analysis))
    else:
        print(json.dumps({"error": f"Unknown action {action}"}))

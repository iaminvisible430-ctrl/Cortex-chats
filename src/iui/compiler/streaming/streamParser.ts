import { ParsedMessageChunk } from '../../core/protocol/types';
import { compileEnvelope } from '../uiCompiler';
import { IUI_LIMITS } from '../../security/securityBoundary';

const OPEN_TAG_RE = /<iui(?:\s[^>]*)?>/i;
const CLOSE_TAG_RE = /<\/iui\s*>/i;

type BlockKind = 'xml-iui' | 'fence-iui' | 'fence-svg' | 'fence-mermaid';

interface FoundBlock {
  kind: BlockKind;
  start: number;
  bodyStart: number;
  closeStart: number;
  end: number;
  incomplete: boolean;
}

/**
 * Character-by-character sanitizer that fixes the #1, #2, #3 LLM JSON failures:
 * - Literal newlines, carriage returns, and tabs inside quoted strings
 * - Invalid backslash escapes (like LaTeX \alpha, \frac, \sqrt inside strings)
 * - Unescaped double quotes inside HTML attributes (class="card" -> class='card')
 * - Template literal backticks (`...`)
 */
function sanitizeJsonTextStatefully(input: string): string {
  // First convert backtick template literals (commonly used by LLMs for "html": `...`)
  let src = input.replace(/:\s*`([\s\S]*?)`/g, (_match, inner: string) => {
    return `: ${JSON.stringify(inner)}`;
  });

  // Walk characters and track string boundaries carefully
  let out = '';
  let inStr = false;
  let quoteChar = '"';

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];

    if (!inStr) {
      if (ch === '"' || ch === "'") {
        // Normalize single-quoted JSON keys/strings to double quotes
        inStr = true;
        quoteChar = ch;
        out += '"';
      } else {
        out += ch;
      }
      continue;
    }

    // Inside a string literal
    if (ch === '\\') {
      const next = src[i + 1];
      if (next === undefined) {
        out += '\\\\';
        break;
      }
      // Valid JSON escape sequences
      if (next === '"' || next === '\\' || next === '/' || next === 'b' || next === 'f' || next === 'n' || next === 'r' || next === 't') {
        // If quoteChar was single-quote and next is single-quote, unescape to plain apostrophe
        out += ch + next;
        i++;
      } else if (next === 'u' && /^[0-9a-fA-F]{4}$/.test(src.slice(i + 2, i + 6))) {
        out += src.slice(i, i + 6);
        i += 5;
      } else if (next === "'") {
        out += "'";
        i++;
      } else {
        // Invalid JSON escape (e.g. \alpha, \beta, \theta, \pi, \int) -> double-escape backslash
        out += '\\\\' + next;
        i++;
      }
      continue;
    }

    if (ch === '\n') {
      out += '\\n';
      continue;
    }
    if (ch === '\r') {
      out += '\\r';
      continue;
    }
    if (ch === '\t') {
      out += '\\t';
      continue;
    }

    if (ch === quoteChar) {
      // Heuristic: if this is a double quote inside an HTML attribute (e.g. class="card"),
      // peek ahead to see if the next non-space char is a real JSON delimiter.
      if (quoteChar === '"') {
        const rest = src.slice(i + 1);
        const nextNonWsMatch = rest.match(/^\s*([\s\S]?)/);
        const nextNonWs = nextNonWsMatch ? nextNonWsMatch[1] : '';
        const isJsonDelimiter =
          nextNonWs === '' ||
          nextNonWs === ':' ||
          nextNonWs === ',' ||
          nextNonWs === '}' ||
          nextNonWs === ']' ||
          // Also allow closing quote before a newline that leads into a JSON key/delimiter
          /^\s*\r?\n\s*["'}\]a-zA-Z_]/.test(rest);

        if (!isJsonDelimiter) {
          // Probably an unescaped quote inside HTML/prose -> emit escaped quote
          out += '\\"';
          continue;
        }
      }
      inStr = false;
      out += '"';
      continue;
    }

    if (quoteChar === "'" && ch === '"') {
      out += '\\"';
      continue;
    }

    out += ch;
  }

  if (inStr) {
    out += '"';
  }

  return out;
}

/**
 * Quotes unquoted JavaScript object literal keys outside strings
 * (e.g. `{ component: "Hero", props: { title: "Hi" } }`).
 */
function quoteUnquotedKeys(src: string): string {
  return src.replace(
    /("(\\.|[^"\\])*")|([{,]\s*)([A-Za-z_$][A-Za-z0-9_$-]*)(\s*:)/g,
    (match, quotedStr: string, _esc: string, prefix: string, key: string, colon: string) => {
      if (quotedStr) return quotedStr;
      return `${prefix}"${key}"${colon}`;
    }
  );
}

/**
 * Strips // and /* *\/ comments outside double-quoted string literals.
 * Leaves URLs like https://... inside strings completely intact.
 */
function stripCommentsOutsideStrings(src: string): string {
  let out = '';
  let inStr = false;
  let escaped = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    const next = src[i + 1];
    if (inStr) {
      out += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inStr = false;
      }
      continue;
    }
    if (ch === '"') {
      inStr = true;
      out += ch;
      continue;
    }
    if (ch === '/' && next === '/') {
      while (i < src.length && src[i] !== '\n') i++;
      out += '\n';
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i++;
      continue;
    }
    out += ch;
  }
  return out;
}

function balanceDelimiters(src: string): string {
  const stack: string[] = [];
  let inStr = false;
  let escaped = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (inStr) {
      if (ch === '\\') escaped = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
    } else if (ch === '{') {
      stack.push('}');
    } else if (ch === '[') {
      stack.push(']');
    } else if (ch === '}' || ch === ']') {
      if (stack.length > 0 && stack[stack.length - 1] === ch) {
        stack.pop();
      }
    }
  }
  let res = src;
  while (stack.length > 0) {
    res += stack.pop();
  }
  return res.replace(/,\s*([}\]])/g, '$1');
}

/**
 * Multi-stage resilient parser for LLM-generated <iui> envelopes.
 */
function repairAndParseIUIJson(raw: string): unknown {
  const trimmed = raw
    .replace(/^```(?:json|iui)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  // Stage 1: direct fast-path
  try {
    return JSON.parse(trimmed);
  } catch {
    // continue to conservative repair
  }

  // Stage 2: slice to outermost JSON object/array in case leading/trailing prose slipped in
  const firstObj = trimmed.indexOf('{');
  const firstArr = trimmed.indexOf('[');
  let sliceStart = -1;
  if (firstObj !== -1 && (firstArr === -1 || firstObj < firstArr)) sliceStart = firstObj;
  else if (firstArr !== -1) sliceStart = firstArr;

  let candidate = sliceStart !== -1 ? trimmed.slice(sliceStart) : trimmed;
  if (candidate.startsWith('{')) {
    const lastBrace = candidate.lastIndexOf('}');
    if (lastBrace !== -1) candidate = candidate.slice(0, lastBrace + 1);
  } else if (candidate.startsWith('[')) {
    const lastBracket = candidate.lastIndexOf(']');
    if (lastBracket !== -1) candidate = candidate.slice(0, lastBracket + 1);
  }

  // Normalize smart quotes
  candidate = candidate
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'");

  // Stage 2b: strip comments + trailing commas only
  try {
    const clean = stripCommentsOutsideStrings(candidate).replace(/,\s*([}\]])/g, '$1');
    return JSON.parse(clean);
  } catch {
    // continue
  }

  // Stage 3: stateful escape/newline/html-quote/template-literal repair + unquoted keys + balancing
  let repaired = stripCommentsOutsideStrings(candidate);
  repaired = sanitizeJsonTextStatefully(repaired);
  repaired = quoteUnquotedKeys(repaired);
  // Insert missing commas between adjacent objects/arrays (common LLM typo)
  repaired = repaired.replace(/}\s*{/g, '},{').replace(/]\s*\[/g, '],[');
  repaired = repaired.replace(/,\s*([}\]])/g, '$1');
  repaired = balanceDelimiters(repaired);

  try {
    return JSON.parse(repaired);
  } catch {
    // Stage 4: if there's an unescaped quote inside an HTML/SVG property value, swap inner quotes to single quotes
    const htmlPropFix = repaired.replace(
      /("(?:html|svg|code)"\s*:\s*")([\s\S]*?)("\s*[,}])/g,
      (_m, pre: string, body: string, post: string) => {
        const safeBody = body
          .replace(/\\"/g, "'")
          .replace(/(?<!\\)"/g, "'");
        return `${pre}${safeBody}${post}`;
      }
    );
    return JSON.parse(balanceDelimiters(htmlPropFix.replace(/,\s*([}\]])/g, '$1')));
  }
}

/**
 * Detects when the AI wrote direct SVG or Mermaid markup straight inside <iui>...</iui>.
 */
function buildDirectMarkupEnvelope(rawBody: string): Record<string, unknown> | null {
  const trimmed = rawBody.trim();
  if (!trimmed) return null;

  if (/^<svg[\s>]/i.test(trimmed)) {
    return {
      protocol: 'r/md.e:m',
      version: '1.0',
      segments: [{ type: 'svg', title: 'Vector Graphic', svg: trimmed }],
    };
  }

  if (/^(?:graph|flowchart)\s+(?:TD|TB|BT|RL|LR)\b|^pie\b/i.test(trimmed)) {
    return {
      protocol: 'r/md.e:m',
      version: '1.0',
      segments: [{ type: 'mermaid', title: 'Diagram', code: trimmed }],
    };
  }

  return null;
}

/**
 * Last-resort extractor: salvage embedded SVG if JSON is deeply malformed.
 */
function salvageMalformedIUI(rawBody: string): Record<string, unknown> | null {
  const svgMatch = rawBody.match(/<svg[\s\S]*?<\/svg>/i);
  if (svgMatch) {
    return {
      protocol: 'r/md.e:m',
      version: '1.0',
      segments: [{ type: 'svg', title: 'Vector Graphic', svg: svgMatch[0] }],
    };
  }

  return null;
}

function detectPendingLabel(kind: BlockKind, partialBody: string): string {
  if (kind === 'fence-svg') return 'Rendering vector illustration...';
  if (kind === 'fence-mermaid') return 'Drawing diagram...';
  const compMatch = partialBody.match(/"?component"?\s*:\s*["']([A-Za-z0-9_-]{2,24})["']/);
  if (compMatch) {
    return `Building ${compMatch[1].toLowerCase()} interface...`;
  }
  return 'Building interactive view...';
}

function closeUnclosedHtmlTags(raw: string): string {
  let out = raw;
  const openStyles = (out.match(/<style\b/gi) || []).length;
  const closeStyles = (out.match(/<\/style\s*>/gi) || []).length;
  if (openStyles > closeStyles) out += '\n</style>';

  const openScripts = (out.match(/<script\b/gi) || []).length;
  const closeScripts = (out.match(/<\/script\s*>/gi) || []).length;
  if (openScripts > closeScripts) out += '\n</script>';

  return out;
}

function closeUnclosedSvg(raw: string): string {
  if (/<svg[\s>]/i.test(raw) && !/<\/svg\s*>/i.test(raw)) {
    return `${raw}\n</svg>`;
  }
  return raw;
}

function findNextInteractiveBlock(
  raw: string,
  cursor: number,
  allowInlineMultiLang: boolean,
  isStreaming: boolean
): FoundBlock | null {
  const candidates: Array<{ kind: BlockKind; start: number; headerLen: number }> = [];

  const sub = raw.slice(cursor);
  const xmlOpenMatch = OPEN_TAG_RE.exec(sub);
  if (xmlOpenMatch) {
    candidates.push({
      kind: 'xml-iui',
      start: cursor + xmlOpenMatch.index,
      headerLen: xmlOpenMatch[0].length,
    });
  }

  const fenceRegex = allowInlineMultiLang
    ? /```(iui|svg|mermaid)\b/gi
    : /```(iui)\b/gi;
  const match = fenceRegex.exec(sub);
  if (match) {
    const lang = match[1].toLowerCase();
    const kind: BlockKind =
      lang === 'svg'
        ? 'fence-svg'
        : lang === 'mermaid'
        ? 'fence-mermaid'
        : 'fence-iui';
    candidates.push({ kind, start: cursor + match.index, headerLen: match[0].length });
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.start - b.start);
  const best = candidates[0];

  if (best.kind === 'xml-iui') {
    const bodyStart = best.start + best.headerLen;
    const closeMatch = CLOSE_TAG_RE.exec(raw.slice(bodyStart));
    if (!closeMatch) {
      return {
        kind: best.kind,
        start: best.start,
        bodyStart,
        closeStart: raw.length,
        end: raw.length,
        incomplete: true,
      };
    }
    const closeIdx = bodyStart + closeMatch.index;
    return {
      kind: best.kind,
      start: best.start,
      bodyStart,
      closeStart: closeIdx,
      end: closeIdx + closeMatch[0].length,
      incomplete: false,
    };
  }

  const headerEnd = raw.indexOf('\n', best.start);
  const bodyStart = headerEnd === -1 ? raw.length : headerEnd + 1;
  const closeFence = headerEnd === -1 ? -1 : raw.indexOf('```', bodyStart);
  if (closeFence === -1) {
    // When finished streaming, recover if the model wrote a complete </html> or </svg> tag
    // but forgot the closing ``` fence before continuing prose or ending the message.
    if (!isStreaming && headerEnd !== -1) {
      const rest = raw.slice(bodyStart);
      if (best.kind === 'fence-svg') {
        const svgEnd = /<\/svg\s*>/i.exec(rest);
        if (svgEnd) {
          const endIdx = bodyStart + svgEnd.index + svgEnd[0].length;
          return {
            kind: best.kind,
            start: best.start,
            bodyStart,
            closeStart: endIdx,
            end: endIdx,
            incomplete: false,
          };
        }
      }
    }
    return {
      kind: best.kind,
      start: best.start,
      bodyStart,
      closeStart: raw.length,
      end: raw.length,
      incomplete: true,
    };
  }
  return {
    kind: best.kind,
    start: best.start,
    bodyStart,
    closeStart: closeFence,
    end: closeFence + 3,
    incomplete: false,
  };
}

export interface ParseStreamingOptions {
  allowInlineMultiLang?: boolean;
  isStreaming?: boolean;
}

export function parseStreamingIUIMessage(
  rawContent: string,
  messageId = 'msg',
  options: ParseStreamingOptions = {}
): ParsedMessageChunk[] {
  if (!rawContent) return [];

  const allowInlineMultiLang = Boolean(options.allowInlineMultiLang);
  const isStreaming = options.isStreaming !== undefined ? options.isStreaming : true;
  const chunks: ParsedMessageChunk[] = [];
  let cursor = 0;
  let segmentIndex = 0;

  while (cursor < rawContent.length) {
    const found = findNextInteractiveBlock(rawContent, cursor, allowInlineMultiLang, isStreaming);

    if (!found) {
      const tail = rawContent.slice(cursor);
      const partialMatch = allowInlineMultiLang
        ? tail.match(/(?:<(?:i(?:u(?:i)?)?)?|```(?:i(?:u(?:i)?)?|s(?:v(?:g)?)?|m(?:e(?:r(?:m(?:a(?:i(?:d)?)?)?)?)?)?)?)$/i)
        : tail.match(/(?:<(?:i(?:u(?:i)?)?)?|```i(?:u(?:i)?)?)$/i);
      const cleanTail =
        isStreaming && partialMatch && partialMatch[0].length >= 2
          ? tail.slice(0, tail.length - partialMatch[0].length)
          : tail.replace(/(?:<(?:i(?:u(?:i)?)?)?|```(?:iui|svg|mermaid)?)$/i, '');

      if (cleanTail.trim()) {
        chunks.push({
          kind: 'markdown',
          key: `${messageId}:md:${segmentIndex}`,
          content: cleanTail,
        });
      }
      if (isStreaming && cleanTail.length < tail.length) {
        chunks.push({
          kind: 'ui-pending',
          key: `${messageId}:pending:${segmentIndex}`,
          pendingLabel: 'Designing interactive view...',
        });
      }
      break;
    }

    if (found.start > cursor) {
      const before = rawContent.slice(cursor, found.start);
      if (before.trim()) {
        chunks.push({
          kind: 'markdown',
          key: `${messageId}:md:${segmentIndex++}`,
          content: before,
        });
      }
    }

    if (found.incomplete && isStreaming) {
      chunks.push({
        kind: 'ui-pending',
        key: `${messageId}:pending:${segmentIndex}`,
        pendingLabel: detectPendingLabel(found.kind, rawContent.slice(found.bodyStart)),
      });
      break;
    }

    const rawBodyRaw = rawContent.slice(found.bodyStart, found.closeStart).trim();
    const rawBody =
      found.incomplete && found.kind === 'fence-svg'
        ? closeUnclosedSvg(rawBodyRaw)
        : rawBodyRaw;
    const blockKey = `${messageId}:ui:${segmentIndex++}`;

    // Skip empty truncated blocks instead of stalling on a spinner
    if (found.incomplete && !rawBody) {
      break;
    }

    // Native diagram & vector inline blocks
    if (found.kind === 'fence-svg' || found.kind === 'fence-mermaid') {
      if (found.incomplete) {
        if (found.kind === 'fence-svg' && !/<svg[\s>]/i.test(rawBody)) {
          break;
        }
        if (found.kind === 'fence-mermaid' && rawBody.length < 6) {
          break;
        }
      }
      const syntheticEnvelope =
        found.kind === 'fence-mermaid'
          ? {
              protocol: 'r/md.e:m',
              version: '1.0',
              segments: [{ type: 'mermaid', title: 'Diagram', code: rawBody }],
            }
          : {
              protocol: 'r/md.e:m',
              version: '1.0',
              segments: [{ type: 'svg', title: 'Vector Graphic', svg: rawBody }],
            };

      const compiled = compileEnvelope(syntheticEnvelope, blockKey, true);
      if (compiled.envelope && compiled.segments.length > 0) {
        chunks.push({
          kind: 'ui-envelope',
          key: blockKey,
          envelope: compiled.envelope,
          compiledSegments: compiled.segments,
          issues: compiled.issues,
        });
      }
      cursor = found.end;
      continue;
    }

    if (rawBody.length > IUI_LIMITS.MAX_ENVELOPE_BYTES) {
      chunks.push({
        kind: 'ui-envelope',
        key: blockKey,
        compiledSegments: [
          {
            kind: 'error',
            id: `${blockKey}:sizeerr`,
            message: 'Interactive block exceeded maximum allowed size.',
          },
        ],
        issues: [{ path: '$', reason: 'Envelope size limit exceeded' }],
      });
      cursor = found.end;
      continue;
    }

    // 1. Direct HTML / SVG / Mermaid placed right inside <iui>...</iui>
    const directMarkup = buildDirectMarkupEnvelope(rawBody);
    if (directMarkup) {
      const compiled = compileEnvelope(directMarkup, blockKey, true);
      if (compiled.envelope && compiled.segments.length > 0) {
        chunks.push({
          kind: 'ui-envelope',
          key: blockKey,
          envelope: compiled.envelope,
          compiledSegments: compiled.segments,
          issues: compiled.issues,
        });
        cursor = found.end;
        continue;
      }
    }

    // 2. Resilient multi-stage JSON parse + schema compile
    let parsed: unknown = null;
    try {
      parsed = repairAndParseIUIJson(rawBody);
    } catch {
      // 3. Salvage any embedded HTML/SVG before falling back
      parsed = salvageMalformedIUI(rawBody);
    }

    if (parsed) {
      try {
        const compiled = compileEnvelope(parsed, blockKey, true);
        if (compiled.envelope && compiled.segments.length > 0) {
          chunks.push({
            kind: 'ui-envelope',
            key: blockKey,
            envelope: compiled.envelope,
            compiledSegments: compiled.segments,
            issues: compiled.issues,
          });
          cursor = found.end;
          continue;
        }
        // Gracefully skip empty/unvalidatable envelopes instead of showing an error box in the chat
        cursor = found.end;
        continue;
      } catch {
        cursor = found.end;
        continue;
      }
    } else {
      // Salvage readable fallback prose only if non-JSON text exists; otherwise skip cleanly
      cursor = found.end;
      continue;
    }

    cursor = found.end;
  }

  return chunks;
}

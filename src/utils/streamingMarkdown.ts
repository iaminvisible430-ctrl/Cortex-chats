/**
 * Utilities for parsing <thinking>...</thinking> reasoning blocks, splitting Markdown
 * into memoizable top-level blocks for smooth 60fps streaming, and stabilizing
 * partially streamed Markdown, tables, and math expressions so raw syntax never flashes.
 */

export interface ParsedThinkingResult {
  thinking: string;
  content: string;
  isThinkingOpen: boolean;
}

const THINKING_OPEN_TAG = '<thinking>';

/**
 * Splits AI output into an optional <thinking> summary and the visible answer.
 * Supports standard <thinking>...</thinking> as well as mirrored <thinking>...<thinking> tags,
 * and trims any incomplete trailing XML tag prefix while streaming so raw tags never flicker.
 */
export function extractThinkingSections(raw: string): ParsedThinkingResult {
  if (!raw) {
    return { thinking: '', content: '', isThinkingOpen: false };
  }

  let working = raw;
  const thinkingParts: string[] = [];
  let isThinkingOpen = false;

  while (true) {
    const lower = working.toLowerCase();
    const openIdx = lower.indexOf(THINKING_OPEN_TAG);
    if (openIdx === -1) break;

    const afterOpen = openIdx + THINKING_OPEN_TAG.length;
    const closeTagIdx = lower.indexOf('</thinking>', afterOpen);
    const mirroredCloseIdx = lower.indexOf('<thinking>', afterOpen);

    let closeIdx = -1;
    let closeLen = 0;

    if (closeTagIdx !== -1 && (mirroredCloseIdx === -1 || closeTagIdx < mirroredCloseIdx)) {
      closeIdx = closeTagIdx;
      closeLen = '</thinking>'.length;
    } else if (mirroredCloseIdx !== -1) {
      closeIdx = mirroredCloseIdx;
      closeLen = '<thinking>'.length;
    }

    if (closeIdx === -1) {
      isThinkingOpen = true;
      let partialThinking = working.slice(afterOpen);
      partialThinking = stripTrailingTagFragment(partialThinking, ['</thinking>', '<thinking>']);
      if (partialThinking.trim()) {
        thinkingParts.push(partialThinking.trimStart());
      }
      working = working.slice(0, openIdx);
      break;
    }

    const blockText = working.slice(afterOpen, closeIdx).trim();
    if (blockText) {
      thinkingParts.push(blockText);
    }

    working = `${working.slice(0, openIdx)}${working.slice(closeIdx + closeLen)}`;
  }

  if (!isThinkingOpen) {
    working = stripTrailingTagFragment(working, ['<thinking>', '</thinking>']);
  }

  return {
    thinking: thinkingParts.join('\n\n').trim(),
    content: working.replace(/^\s+/, ''),
    isThinkingOpen,
  };
}

function stripTrailingTagFragment(text: string, tags: string[]): string {
  const maxCheck = Math.max(...tags.map((t) => t.length));
  const tailStart = Math.max(0, text.length - maxCheck);
  const tail = text.slice(tailStart);
  const ltIdx = tail.lastIndexOf('<');
  if (ltIdx === -1) return text;

  const fragment = tail.slice(ltIdx).toLowerCase();
  const matchesPrefix = tags.some((tag) => tag.startsWith(fragment) && fragment.length < tag.length);
  if (matchesPrefix) {
    return text.slice(0, tailStart + ltIdx);
  }
  return text;
}

/**
 * Splits a Markdown document into independent top-level blocks (respecting fenced code blocks
 * and display math $$...$$ blocks) so completed blocks can be memoized and NEVER re-parsed
 * or re-animated while new tokens stream into the final block.
 */
export function splitMarkdownBlocks(markdown: string): string[] {
  if (!markdown) return [];

  const lines = markdown.split('\n');
  const blocks: string[] = [];
  let current: string[] = [];
  let inCodeFence = false;
  let inDisplayMath = false;

  const flush = () => {
    if (current.length > 0) {
      const joined = current.join('\n');
      if (joined.trim().length > 0) {
        blocks.push(joined);
      }
      current = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Track fenced code blocks (```)
    if (trimmed.startsWith('```')) {
      if (!inCodeFence) {
        // Start of a new code block — flush previous non-code paragraph if non-empty
        if (current.length > 0 && current[current.length - 1].trim() !== '') {
          flush();
        }
        inCodeFence = true;
        current.push(line);
      } else {
        current.push(line);
        inCodeFence = false;
        flush();
      }
      continue;
    }

    if (inCodeFence) {
      current.push(line);
      continue;
    }

    // Track display math blocks ($$)
    const dollarPairs = (line.match(/\$\$/g) || []).length;
    if (dollarPairs === 1) {
      if (!inDisplayMath) {
        if (current.length > 0 && current[current.length - 1].trim() !== '') {
          flush();
        }
        inDisplayMath = true;
        current.push(line);
      } else {
        current.push(line);
        inDisplayMath = false;
        flush();
      }
      continue;
    }

    if (inDisplayMath) {
      current.push(line);
      continue;
    }

    // Blank line outside fenced code & display math separates top-level blocks
    if (trimmed === '') {
      flush();
      continue;
    }

    current.push(line);
  }

  flush();
  return blocks;
}

/**
 * Safely auto-balances braces and trims dangling backslash commands in a partial math
 * expression so KaTeX renders equations & variables live as tokens stream in.
 */
function autoCloseMathFragment(expr: string): string {
  let cleaned = expr.trimEnd();
  // Remove a dangling incomplete LaTeX command stub like "\fr" or "\" at the very tail
  cleaned = cleaned.replace(/\\[a-zA-Z]*$/, '');
  cleaned = cleaned.replace(/[_^]$/, '');

  // Balance curly braces { ... }
  let openBraces = 0;
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (ch === '\\') {
      i++;
      continue;
    }
    if (ch === '{') openBraces++;
    else if (ch === '}' && openBraces > 0) openBraces--;
  }
  if (openBraces > 0) {
    cleaned += '}'.repeat(openBraces);
  }

  // Balance \left ... \right
  const leftCount = (cleaned.match(/\\left\b/g) || []).length;
  const rightCount = (cleaned.match(/\\right\b/g) || []).length;
  if (leftCount > rightCount) {
    cleaned += ' \\right.'.repeat(leftCount - rightCount);
  }

  return cleaned.trim();
}

/**
 * If a block starts looking like a Markdown pipe table header (e.g. "| Metric | Value |")
 * and doesn't yet have the GFM separator row ("| --- | --- |"), synthesize it on the fly
 * so the table structure renders beautifully from the very first streamed row!
 */
function stabilizeStreamingTable(block: string): string {
  const lines = block.split('\n');
  if (lines.length === 0) return block;

  const first = lines[0].trim();
  // Needs at least 2 pipes indicating table columns
  const looksLikePipeRow = first.startsWith('|') && (first.match(/\|/g) || []).length >= 2;
  if (!looksLikePipeRow) return block;

  // Check if line 2 is already a valid separator row
  if (lines.length >= 2) {
    const second = lines[1].trim();
    if (/^\|?[\s:|-]+\|[\s:|-]*$/.test(second) && second.includes('-')) {
      return block;
    }
  }

  // Only synthesize if the header row itself ends with a closing pipe
  if (!first.endsWith('|')) {
    return block;
  }

  const cells = first
    .split('|')
    .slice(1, -1);
  if (cells.length === 0) return block;

  const separator = `| ${cells.map(() => '---').join(' | ')} |`;
  return [lines[0], separator, ...lines.slice(1)].join('\n');
}

/**
 * Normalizes and auto-closes incomplete Markdown, GFM tables, and math syntax during streaming
 * so users always see live rendered bold, bullets, tables, code, and math instead of raw syntax.
 */
export function stabilizeStreamingMarkdown(raw: string): string {
  if (!raw) return '';

  let s = raw;

  // 1. Handle fenced code blocks (```lang ... ```)
  const fenceMatches = s.match(/```/g);
  const fenceCount = fenceMatches ? fenceMatches.length : 0;
  if (fenceCount % 2 === 1) {
    const lastFenceIdx = s.lastIndexOf('```');
    const afterFence = s.slice(lastFenceIdx + 3);
    if (!afterFence.includes('\n')) {
      return s.slice(0, lastFenceIdx).trimEnd();
    }
    return `${s}\n\`\`\``;
  }

  // Hide lone trailing incomplete code fence opener
  s = s.replace(/(^|\n)[ \t]{0,3}`{1,2}$/, '$1');

  // 2. Stabilize pipe tables immediately from row 1
  s = stabilizeStreamingTable(s);

  // 3. Stabilize block display math ($$ ... $$) — auto-close live when content is present
  const displayParts = s.split('$$');
  if (displayParts.length % 2 === 0) {
    const before = displayParts.slice(0, -1).join('$$');
    const inner = displayParts[displayParts.length - 1];
    const balanced = autoCloseMathFragment(inner);
    if (balanced.length > 0) {
      return `${before}$$\n${balanced}\n$$`;
    }
    return before.trimEnd();
  }

  // 4. Trim lone trailing heading/list markers with no text yet
  s = s.replace(/(^|\n)[ \t]{0,3}#{1,6}[ \t]*$/, '$1');
  s = s.replace(/(^|\n)[ \t]{0,3}[-*+][ \t]+$/, '$1');
  s = s.replace(/(^|\n)[ \t]{0,3}>[ \t]*$/, '$1');

  // 5. Clean incomplete trailing link/image syntax
  s = s.replace(/!?\[([^\]\n]*)\]\([^)\n]*$/, '$1');
  s = s.replace(/!\[([^\]\n]*)$/, '');

  // 6. Auto-close inline formatting on the active paragraph/line
  const lastNewline = s.lastIndexOf('\n');
  const stableLines = lastNewline !== -1 ? s.slice(0, lastNewline + 1) : '';
  let activeLine = lastNewline !== -1 ? s.slice(lastNewline + 1) : s;

  // Inline code (`)
  const singleTicks = (activeLine.match(/`/g) || []).length;
  if (singleTicks % 2 === 1) {
    activeLine = activeLine.endsWith('`') ? activeLine.slice(0, -1) : `${activeLine}\``;
  } else {
    // Inline math ($...$) — auto-close balanced expression so variables render live!
    const singleDollars = (activeLine.match(/(?<!\\)\$/g) || []).length;
    if (singleDollars % 2 === 1) {
      const lastDollar = activeLine.lastIndexOf('$');
      const beforeDollar = activeLine.slice(0, lastDollar);
      const mathBody = activeLine.slice(lastDollar + 1);
      const balancedMath = autoCloseMathFragment(mathBody);
      activeLine = balancedMath ? `${beforeDollar}$${balancedMath}$` : beforeDollar.trimEnd();
    }

    // Bold (** ... **)
    const doubleAsterisks = (activeLine.match(/\*\*/g) || []).length;
    if (doubleAsterisks % 2 === 1) {
      activeLine = activeLine.endsWith('**') ? activeLine.slice(0, -2) : `${activeLine}**`;
    }

    // Bold (__ ... __)
    const doubleUnderscores = (activeLine.match(/__/g) || []).length;
    if (doubleUnderscores % 2 === 1) {
      activeLine = activeLine.endsWith('__') ? activeLine.slice(0, -2) : `${activeLine}__`;
    }

    // Italic (* ... *) excluding bullet list markers & ** pairs
    const strippedForSingleStar = activeLine
      .replace(/\*\*/g, '')
      .replace(/^[ \t]*\*[ \t]+/, ' ');
    const singleStars = (strippedForSingleStar.match(/\*/g) || []).length;
    if (singleStars % 2 === 1) {
      activeLine = activeLine.endsWith('*') ? activeLine.slice(0, -1) : `${activeLine}*`;
    }

    // Unclosed bracket `[word`
    if (/\[[^\]]*$/.test(activeLine) && !activeLine.startsWith('|')) {
      activeLine = activeLine.replace(/\[([^\]]*)$/, '$1');
    }
  }

  activeLine = activeLine.replace(/(^|\s)(\*\*|\*|__|_)$/, '$1');
  return `${stableLines}${activeLine}`;
}

import React, { useState, useMemo, useContext, createContext } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { Check, Copy, Code2, ExternalLink } from 'lucide-react';
import { splitMarkdownBlocks, stabilizeStreamingMarkdown } from '../utils/streamingMarkdown';

interface MarkdownRendererProps {
  content: string;
  animateReveal?: boolean;
  compact?: boolean;
}

interface MarkdownRenderContextValue {
  animateReveal: boolean;
  compact: boolean;
}

const MarkdownRenderContext = createContext<MarkdownRenderContextValue>({
  animateReveal: false,
  compact: false,
});

// Constant plugin arrays so ReactMarkdown never rebuilds its remark/rehype pipeline
const REMARK_PLUGINS = [remarkGfm, remarkMath];
const REHYPE_PLUGINS = [
  [rehypeKatex, { throwOnError: false, strict: false, errorColor: 'transparent' }] as [
    typeof rehypeKatex,
    { throwOnError: boolean; strict: boolean; errorColor: string },
  ],
  rehypeRaw,
];

/**
 * Splits a text string into stable word/token spans so each newly streamed word
 * smoothly unblurs from frosted glass to crisp focus ONCE without exploding DOM
 * node counts or re-animating earlier tokens.
 */
function renderGlassWords(text: string): React.ReactNode {
  if (!text) return null;
  const tokens = text.match(/\S+|\s+/g);
  if (!tokens) return text;

  return tokens.map((token, idx) => {
    if (/^\s+$/.test(token)) {
      return <React.Fragment key={`ws-${idx}`}>{token}</React.Fragment>;
    }
    return (
      <span key={`w-${idx}`} className="cx-glass-word">
        {token}
      </span>
    );
  });
}

function animateMarkdownChildren(children: React.ReactNode, enabled: boolean): React.ReactNode {
  if (!enabled) return children;
  return React.Children.map(children, (child, idx) => {
    if (typeof child === 'string') {
      return <React.Fragment key={`str-${idx}`}>{renderGlassWords(child)}</React.Fragment>;
    }
    if (React.isValidElement(child)) {
      const props = child.props as { className?: string; children?: React.ReactNode };
      // Let KaTeX math nodes animate via .markdown-streaming .katex without mutating internal DOM
      if (props.className && (props.className.includes('katex') || props.className.includes('cx-glass'))) {
        return child;
      }
      if (props.children !== undefined) {
        return React.cloneElement(
          child as React.ReactElement<{ children?: React.ReactNode }>,
          undefined,
          animateMarkdownChildren(props.children, enabled)
        );
      }
    }
    return child;
  });
}

// Module-level stable component renderers — NEVER recreated across streaming ticks
const MdH1: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { animateReveal, compact } = useContext(MarkdownRenderContext);
  return (
    <h1
      className={`font-display ${
        compact
          ? 'text-[15px] mt-2 mb-1'
          : 'text-[20px] mt-5 mb-2 pb-1.5 border-b border-black/[0.08] dark:border-white/[0.1]'
      } font-normal text-[#0F172A] dark:text-[#F1F5FC] tracking-[-0.015em] ${
        animateReveal ? 'cx-glass-block' : ''
      }`}
    >
      {animateMarkdownChildren(children, animateReveal)}
    </h1>
  );
};

const MdH2: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { animateReveal, compact } = useContext(MarkdownRenderContext);
  return (
    <h2
      className={`font-display ${
        compact ? 'text-[14px] mt-2 mb-1' : 'text-[17px] mt-4 mb-1.5'
      } font-normal text-[#0F172A] dark:text-[#F1F5FC] tracking-[-0.01em] ${
        animateReveal ? 'cx-glass-block' : ''
      }`}
    >
      {animateMarkdownChildren(children, animateReveal)}
    </h2>
  );
};

const MdH3: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { animateReveal, compact } = useContext(MarkdownRenderContext);
  return (
    <h3
      className={`${
        compact ? 'text-[13px] mt-1.5 mb-0.5' : 'text-[15px] mt-3 mb-1'
      } font-medium text-[#0F172A] dark:text-[#F1F5FC] ${
        animateReveal ? 'cx-glass-block' : ''
      }`}
    >
      {animateMarkdownChildren(children, animateReveal)}
    </h3>
  );
};

const MdH4: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { animateReveal, compact } = useContext(MarkdownRenderContext);
  return (
    <h4
      className={`${
        compact ? 'text-[12.5px] mt-1.5 mb-0.5' : 'text-[14px] mt-2.5 mb-1'
      } font-medium text-slate-700 dark:text-[#CBD5E1] ${
        animateReveal ? 'cx-glass-block' : ''
      }`}
    >
      {animateMarkdownChildren(children, animateReveal)}
    </h4>
  );
};

const MdP: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { animateReveal, compact } = useContext(MarkdownRenderContext);
  return (
    <p
      className={`${
        compact
          ? 'my-1 leading-[1.6] text-slate-600 dark:text-[#A3B1C6] text-[13px]'
          : 'my-1.5 leading-[1.7] text-slate-800 dark:text-[#DCE4F0] text-[15px]'
      } font-normal`}
    >
      {animateMarkdownChildren(children, animateReveal)}
    </p>
  );
};

const MdStrong: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { animateReveal } = useContext(MarkdownRenderContext);
  return (
    <strong className="font-semibold text-[#0F172A] dark:text-[#F1F5FC]">
      {animateMarkdownChildren(children, animateReveal)}
    </strong>
  );
};

const MdEm: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { animateReveal } = useContext(MarkdownRenderContext);
  return <em className="italic">{animateMarkdownChildren(children, animateReveal)}</em>;
};

const MdUl: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { compact } = useContext(MarkdownRenderContext);
  return (
    <ul
      className={`list-disc pl-5 ${
        compact
          ? 'my-1 space-y-1 text-slate-600 dark:text-[#A3B1C6] text-[13px]'
          : 'my-2 space-y-1.5 text-slate-800 dark:text-[#DCE4F0] text-[15px]'
      } marker:text-slate-400 dark:marker:text-[#64748B]`}
    >
      {children}
    </ul>
  );
};

const MdOl: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { compact } = useContext(MarkdownRenderContext);
  return (
    <ol
      className={`list-decimal pl-5 ${
        compact
          ? 'my-1 space-y-1 text-slate-600 dark:text-[#A3B1C6] text-[13px]'
          : 'my-2 space-y-1.5 text-slate-800 dark:text-[#DCE4F0] text-[15px]'
      } marker:text-slate-500 dark:marker:text-[#94A3B8]`}
    >
      {children}
    </ol>
  );
};

const MdLi: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { animateReveal } = useContext(MarkdownRenderContext);
  return (
    <li className={`leading-[1.65] ${animateReveal ? 'cx-glass-block' : ''}`}>
      {animateMarkdownChildren(children, animateReveal)}
    </li>
  );
};

const MdBlockquote: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { animateReveal } = useContext(MarkdownRenderContext);
  return (
    <blockquote
      className={`border-l-2 border-slate-300 dark:border-white/[0.2] pl-4 py-0.5 my-3 text-slate-600 dark:text-[#94A3B8] text-[14.5px] ${
        animateReveal ? 'cx-glass-block' : ''
      }`}
    >
      {animateMarkdownChildren(children, animateReveal)}
    </blockquote>
  );
};

const MdTable: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { animateReveal } = useContext(MarkdownRenderContext);
  return (
    <div
      className={`overflow-x-auto my-3 rounded-xl border border-black/[0.08] dark:border-white/[0.1] bg-white/60 dark:bg-white/[0.02] backdrop-blur-md ${
        animateReveal ? 'cx-glass-block' : ''
      }`}
    >
      <table className="min-w-full divide-y divide-black/[0.08] dark:divide-white/[0.08] text-[13.5px]">
        {children}
      </table>
    </div>
  );
};

const MdTr: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { animateReveal } = useContext(MarkdownRenderContext);
  return <tr className={animateReveal ? 'cx-glass-row' : undefined}>{children}</tr>;
};

const MdTh: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { animateReveal } = useContext(MarkdownRenderContext);
  return (
    <th className="bg-slate-100/90 dark:bg-white/[0.06] px-3.5 py-2 text-left font-medium text-[#0F172A] dark:text-[#F1F5FC]">
      {animateMarkdownChildren(children, animateReveal)}
    </th>
  );
};

const MdTd: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { animateReveal } = useContext(MarkdownRenderContext);
  return (
    <td className="px-3.5 py-2 border-t border-black/[0.06] dark:border-white/[0.06] text-slate-700 dark:text-[#CBD5E1]">
      {animateMarkdownChildren(children, animateReveal)}
    </td>
  );
};

const MdA: React.FC<{ href?: string; children?: React.ReactNode }> = ({ href, children }) => {
  const { animateReveal } = useContext(MarkdownRenderContext);
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className="text-[#0284C7] dark:text-[#38BDF8] hover:underline decoration-[#0284C7]/40 dark:decoration-[#38BDF8]/40 font-normal inline-flex items-center gap-0.5 transition-colors"
    >
      {animateMarkdownChildren(children, animateReveal)}
      <ExternalLink className="w-3 h-3 inline-block opacity-70 ml-0.5" />
    </a>
  );
};

const MdCode: React.FC<{
  className?: string;
  children?: React.ReactNode;
}> = ({ className, children, ...props }) => {
  const { animateReveal, compact } = useContext(MarkdownRenderContext);
  const [copied, setCopied] = useState(false);

  const match = /language-(\w+)/.exec(className || '');
  const rawCode = String(children).replace(/\n$/, '');
  const lang = match ? match[1] : '';
  const isMultiLine = rawCode.includes('\n');

  if (!match && !isMultiLine) {
    return (
      <code
        className={`bg-slate-100 dark:bg-white/[0.08] text-[#0F172A] dark:text-[#E2E8F0] px-1.5 py-0.5 rounded-[5px] ${
          compact ? 'text-[11.5px]' : 'text-[13px]'
        } font-mono border border-black/[0.07] dark:border-white/[0.1]`}
        {...props}
      >
        {animateReveal ? renderGlassWords(rawCode) : children}
      </code>
    );
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(rawCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className={`my-3.5 rounded-xl overflow-hidden border border-slate-800/80 dark:border-white/[0.11] bg-[#0B0F17] text-[#E6E9EF] shadow-[0_12px_36px_-18px_rgba(0,0,0,0.55)] ${
        animateReveal ? 'cx-glass-block' : ''
      }`}
    >
      <div className="flex items-center justify-between px-3.5 py-2 bg-[#101622] border-b border-white/[0.08] text-xs text-[#94A3B8] select-none">
        <span className="font-mono text-[#E2E8F0] font-normal flex items-center gap-1.5">
          <Code2 className="w-3.5 h-3.5 text-[#38BDF8]" />
          {lang || 'code'}
        </span>

        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1 px-2 py-1 rounded-md hover:bg-white/[0.08] text-[#CBD5E1] hover:text-white transition-colors cursor-pointer text-[11px]"
          title="Copy code"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-400 font-normal">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      <div className="p-4 overflow-x-auto text-[13px] font-mono leading-[1.6] bg-[#0B0F17]">
        <pre className="m-0 text-[#E2E8F0]">{rawCode}</pre>
      </div>
    </div>
  );
};

const MdHr: React.FC = () => (
  <hr className="my-4 border-t border-black/[0.08] dark:border-white/[0.09]" />
);

// Module-level constant components map — zero DOM remounts during streaming
const MARKDOWN_COMPONENTS: Components = {
  h1: MdH1,
  h2: MdH2,
  h3: MdH3,
  h4: MdH4,
  p: MdP,
  strong: MdStrong,
  em: MdEm,
  ul: MdUl,
  ol: MdOl,
  li: MdLi,
  blockquote: MdBlockquote,
  table: MdTable,
  tr: MdTr,
  th: MdTh,
  td: MdTd,
  a: MdA,
  code: MdCode,
  hr: MdHr,
};

// Individual memoized block: completed earlier paragraphs/tables/math NEVER re-parse!
const MarkdownBlock = React.memo<{
  content: string;
  isLiveTail: boolean;
  compact: boolean;
}>(({ content, isLiveTail, compact }) => {
  const renderedContent = useMemo(() => {
    const base = isLiveTail ? stabilizeStreamingMarkdown(content) : content;
    return base.replace(/<\/?iui(?:\s[^>]*)?>/gi, '');
  }, [content, isLiveTail]);

  const ctx = useMemo(
    () => ({ animateReveal: isLiveTail, compact }),
    [isLiveTail, compact]
  );

  return (
    <MarkdownRenderContext.Provider value={ctx}>
      <ReactMarkdown
        remarkPlugins={REMARK_PLUGINS}
        rehypePlugins={REHYPE_PLUGINS}
        components={MARKDOWN_COMPONENTS}
      >
        {renderedContent}
      </ReactMarkdown>
    </MarkdownRenderContext.Provider>
  );
});
MarkdownBlock.displayName = 'MarkdownBlock';

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  animateReveal = false,
  compact = false,
}) => {
  // When NOT streaming, render cleanly in one pass with zero extra spans
  const blocks = useMemo(
    () => (animateReveal ? splitMarkdownBlocks(content) : [content]),
    [content, animateReveal]
  );

  return (
    <div
      className={`markdown-content leading-relaxed ${
        animateReveal ? 'markdown-streaming' : ''
      } ${
        compact
          ? 'text-slate-600 dark:text-[#A3B1C6] space-y-1.5'
          : 'text-slate-800 dark:text-[#E2E8F0] space-y-3'
      }`}
    >
      {blocks.map((block, idx) => (
        <MarkdownBlock
          key={idx}
          content={block}
          isLiveTail={animateReveal && idx === blocks.length - 1}
          compact={compact}
        />
      ))}
    </div>
  );
};

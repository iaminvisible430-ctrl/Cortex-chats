import React, { useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import { IUINodeRenderer } from '../components/registry';
import { MarkdownRenderer } from '../../components/MarkdownRenderer';
import { parseStreamingIUIMessage } from '../compiler/streaming/streamParser';
import { CompiledSegment } from '../core/protocol/types';
import { resolveIUIDesign } from '../design/designSystem';
import { InlineImage } from '../images/InlineImage';
import {
  IUIComponentErrorBoundary,
  IUIRuntimeProvider,
} from '../runtime/state/runtimeContext';
import { useTheme } from '../../contexts/ThemeContext';

interface IUIRendererProps {
  messageId: string;
  content: string;
  protocol?: string;
  animateReveal?: boolean;
  onSendPrompt?: (prompt: string) => void;
}

const CompiledSegmentView: React.FC<{
  segment: CompiledSegment;
  onSendPrompt?: (prompt: string) => void;
}> = React.memo(({ segment, onSendPrompt }) => {
  const { theme } = useTheme();
  const segDesign = useMemo(
    () =>
      segment.kind === 'ui' && segment.design
        ? resolveIUIDesign(segment.design, theme === 'dark')
        : null,
    [segment, theme]
  );

  switch (segment.kind) {
    case 'markdown':
      return <MarkdownRenderer content={segment.content} />;
    case 'code': {
      const fenced = `\`\`\`${segment.language || 'text'}\n${segment.content}\n\`\`\``;
      return (
        <div className="space-y-1.5">
          {segment.title && (
            <div className="text-[11.5px] font-medium text-[var(--muted)]">{segment.title}</div>
          )}
          <MarkdownRenderer content={fenced} />
        </div>
      );
    }
    case 'image':
      return <InlineImage {...segment.props} />;
    case 'ui': {
      const inner = (
        <IUIComponentErrorBoundary name={segment.node.component}>
          <IUIRuntimeProvider initialState={segment.initialState} onSendPrompt={onSendPrompt}>
            <IUINodeRenderer node={segment.node} />
          </IUIRuntimeProvider>
        </IUIComponentErrorBoundary>
      );
      if (segDesign && (segDesign.hasCustomSurface || segDesign.hasCustomFont)) {
        return (
          <div style={segDesign.styleVars} className={`min-w-0 max-w-full ${segDesign.alignClass || ''}`}>
            {inner}
          </div>
        );
      }
      return inner;
    }
    case 'error':
      return (
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[12px] text-[var(--muted)]">
          {segment.message}
        </div>
      );
    default:
      return null;
  }
});

CompiledSegmentView.displayName = 'CompiledSegmentView';

/**
 * Native In-Chat Renderer for the Intelligent UI Generation Engine.
 * - Live-renders <iui> React components, flow diagrams, and vector illustrations directly inline as they stream.
 * - Zero iframes, zero Canvas drawers, and pure native React controls & reactive visuals.
 */
export const IUIRenderer: React.FC<IUIRendererProps> = ({
  messageId,
  content,
  protocol,
  animateReveal = false,
  onSendPrompt,
}) => {
  const allowInlineDiagrams = protocol !== 'r/md.e:c';
  const hasInteractiveTag = allowInlineDiagrams
    ? /<iui|```(?:iui|svg|mermaid)\b/i.test(content)
    : /<iui|```iui\b/i.test(content);

  const chunks = useMemo(
    () =>
      hasInteractiveTag
        ? parseStreamingIUIMessage(content, messageId, {
            allowInlineMultiLang: allowInlineDiagrams,
            isStreaming: animateReveal,
          })
        : [],
    [content, messageId, hasInteractiveTag, allowInlineDiagrams, animateReveal]
  );

  if (!hasInteractiveTag) {
    return (
      <MarkdownRenderer
        content={content}
        animateReveal={animateReveal}
      />
    );
  }

  return (
    <div className="min-w-0 max-w-full space-y-3">
      {chunks.map((chunk, idx) => {
        const isLast = idx === chunks.length - 1;

        if (chunk.kind === 'markdown' && chunk.content) {
          return (
            <MarkdownRenderer
              key={chunk.key}
              content={chunk.content}
              animateReveal={animateReveal && isLast}
            />
          );
        }

        if (chunk.kind === 'ui-pending') {
          return (
            <div
              key={chunk.key}
              className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 px-3 py-2.5 text-[12px] text-[var(--muted)] backdrop-blur-md"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0 text-[#0284C7] dark:text-[#38BDF8]" strokeWidth={1.8} />
              <span>{chunk.pendingLabel || 'Building interactive view...'}</span>
            </div>
          );
        }

        if (chunk.kind === 'ui-envelope' && chunk.compiledSegments) {
          return (
            <div key={chunk.key} className="min-w-0 max-w-full space-y-2.5 cx-glass-block">
              {chunk.compiledSegments.map((seg) => (
                <CompiledSegmentView
                  key={seg.id}
                  segment={seg}
                  onSendPrompt={onSendPrompt}
                />
              ))}
            </div>
          );
        }

        return null;
      })}
    </div>
  );
};

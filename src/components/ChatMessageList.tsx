import React, { useState } from 'react';
import {
  Copy,
  Check,
  RotateCcw,
  ThumbsUp,
  ThumbsDown,
  Volume2,
  ChevronDown,
  ChevronRight,
  Globe,
  Image as ImageIcon,
  FileText,
  ArrowUpRight,
  Pencil,
  Sparkles,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ChatMessage } from '../types';
import { BrandMark } from './BrandMark';
import { MarkdownRenderer } from './MarkdownRenderer';
import { WebsiteAnalysisCard } from './WebsiteAnalysisCard';
import { extractThinkingSections } from '../utils/streamingMarkdown';
import { IUIRenderer } from '../iui/renderer/IUIRenderer';
import { InlineImage } from '../iui/images/InlineImage';

interface ChatMessageListProps {
  messages: ChatMessage[];
  onRegenerate: () => void;
  onEditMessage?: (messageId: string, newContent: string) => void;
  onSendPrompt?: (prompt: string) => void;
}

export const ChatMessageList: React.FC<ChatMessageListProps> = ({
  messages,
  onRegenerate,
  onEditMessage,
  onSendPrompt,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [thoughtToggleOverrides, setThoughtToggleOverrides] = useState<Record<string, boolean>>({});
  const [feedbackGiven, setFeedbackGiven] = useState<Record<string, 'up' | 'down'>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState<string>('');

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const toggleThought = (msgId: string, currentlyOpen: boolean) => {
    setThoughtToggleOverrides((prev) => ({ ...prev, [msgId]: !currentlyOpen }));
  };

  const handleFeedback = (msgId: string, type: 'up' | 'down') => {
    setFeedbackGiven((prev) => ({ ...prev, [msgId]: type }));
  };

  const handleStartEdit = (msg: ChatMessage) => {
    setEditingId(msg.id);
    setEditText(msg.content);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditText('');
  };

  const handleSaveEdit = (msgId: string) => {
    if (!editText.trim()) return;
    if (onEditMessage) {
      onEditMessage(msgId, editText.trim());
    }
    setEditingId(null);
    setEditText('');
  };

  return (
    <div className="w-full max-w-[740px] mx-auto px-4 sm:px-6 py-4 sm:py-7 space-y-5 sm:space-y-7 select-text overflow-x-hidden">
      {messages.map((msg, index) => {
        const isUser = msg.sender === 'user';

        if (isUser) {
          const isEditing = editingId === msg.id;

          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16 }}
              className="flex justify-end group/user-msg"
            >
              {isEditing ? (
                <div className="liquid-glass w-full max-w-xl rounded-2xl p-4">
                  <textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSaveEdit(msg.id);
                      } else if (e.key === 'Escape') {
                        handleCancelEdit();
                      }
                    }}
                    rows={3}
                    autoFocus
                    className="w-full p-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.04] border border-black/[0.08] dark:border-white/[0.12] focus:border-[#0284C7] dark:focus:border-[#38BDF8] text-[15px] text-[#0F172A] dark:text-[#F1F5FC] outline-none leading-relaxed resize-y"
                    placeholder="Edit your message..."
                  />
                  <div className="mt-3 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="px-3 py-1.5 rounded-lg text-[12.5px] font-normal text-slate-600 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(msg.id)}
                      className="px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium bg-[#0F172A] hover:bg-[#0284C7] dark:bg-[#38BDF8] dark:hover:bg-[#7DD3FC] text-white dark:text-[#06080D] transition-colors cursor-pointer"
                    >
                      Save and send
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-1.5 max-w-[85%]">
                  <div className="opacity-0 group-hover/user-msg:opacity-100 transition-opacity flex items-center gap-0.5 self-center">
                    <button
                      type="button"
                      onClick={() => handleStartEdit(msg)}
                      className="p-1.5 rounded-lg text-slate-400 dark:text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
                      title="Edit"
                      aria-label="Edit message"
                    >
                      <Pencil className="w-3.5 h-3.5 stroke-[1.6]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(msg.content, msg.id)}
                      className="p-1.5 rounded-lg text-slate-400 dark:text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
                      title="Copy"
                      aria-label="Copy message"
                    >
                      {copiedId === msg.id ? (
                        <Check className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] stroke-[2]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 stroke-[1.6]" />
                      )}
                    </button>
                  </div>

                  <div className="bg-slate-200/75 dark:bg-white/[0.07] border border-black/[0.05] dark:border-white/[0.11] text-[#0F172A] dark:text-[#F1F5FC] rounded-2xl px-3.5 py-2 sm:px-4 sm:py-2.5 text-[13.5px] sm:text-[14.5px] font-normal leading-relaxed backdrop-blur-md">
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-2">
                        {msg.attachments.map((att) => (
                          <div
                            key={att.id}
                            className="rounded-xl overflow-hidden border border-black/[0.08] dark:border-white/[0.12] bg-white dark:bg-[#0B0F17]"
                          >
                            {att.previewUrl ? (
                              <img
                                src={att.previewUrl}
                                alt={att.name}
                                className="max-w-[200px] max-h-[160px] object-cover"
                              />
                            ) : (
                              <div className="px-2.5 py-1.5 text-[12px] text-slate-600 dark:text-[#94A3B8] flex items-center gap-1.5">
                                <FileText className="w-3.5 h-3.5" />
                                <span>{att.name}</span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  </div>
                </div>
              )}
            </motion.div>
          );
        }

        // Defensively parse <thinking> tags from content if present in older/raw messages
        const parsed = extractThinkingSections(msg.content);
        const reasoningText = (msg.thoughtProcess || parsed.thinking || '').trim();
        const visibleAnswer = parsed.content;
        const isActivelyThinking = Boolean(msg.isThinkingStreaming || parsed.isThinkingOpen);
        const hasReasoningCard = Boolean(
          reasoningText || isActivelyThinking || (msg.toolUsed === 'thinking' && !msg.isStreaming)
        );
        const defaultExpanded = isActivelyThinking || (Boolean(msg.isStreaming) && Boolean(reasoningText) && !visibleAnswer);
        const isThoughtOpen =
          thoughtToggleOverrides[msg.id] !== undefined
            ? thoughtToggleOverrides[msg.id]
            : defaultExpanded;

        // Assistant Message — full-width on mobile, calm left-rail on desktop
        return (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-3.5"
          >
            <div className="flex items-center gap-2 sm:block shrink-0">
              <div
                className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full border bg-white/80 dark:bg-white/[0.06] text-[#0284C7] dark:text-[#38BDF8] flex items-center justify-center shrink-0 sm:mt-0.5 backdrop-blur-md transition-all duration-300 ${
                  msg.isStreaming
                    ? 'border-[#0284C7]/45 dark:border-[#38BDF8]/50 ring-2 ring-[#0284C7]/15 dark:ring-[#38BDF8]/20'
                    : 'border-black/[0.08] dark:border-white/[0.14]'
                }`}
              >
                <BrandMark size={13} />
              </div>
              <span className="sm:hidden text-[12px] font-medium text-slate-500 dark:text-[#94A3B8]">
                Cortex
              </span>
            </div>

            <div className="w-full sm:flex-1 min-w-0 text-[#0F172A] dark:text-[#F1F5FC] text-[14px] sm:text-[14.5px] leading-[1.6] font-normal">
              {/* AI-Generated Reasoning Steps Summary (<thinking>...</thinking>) */}
              {hasReasoningCard && (
                <div className="mb-3.5">
                  <button
                    type="button"
                    onClick={() => toggleThought(msg.id, isThoughtOpen)}
                    className="group inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/55 hover:bg-white/80 dark:bg-white/[0.04] dark:hover:bg-white/[0.075] border border-black/[0.06] dark:border-white/[0.09] text-[12.5px] transition-all cursor-pointer backdrop-blur-xl"
                  >
                    <Sparkles
                      className={`w-3.5 h-3.5 shrink-0 stroke-[1.7] ${
                        isActivelyThinking
                          ? 'text-[#0284C7] dark:text-[#38BDF8] animate-pulse'
                          : 'text-slate-500 dark:text-[#94A3B8] group-hover:text-[#0284C7] dark:group-hover:text-[#38BDF8]'
                      }`}
                    />
                    <span
                      className={
                        isActivelyThinking
                          ? 'cx-thinking-text font-medium'
                          : 'text-slate-600 dark:text-[#CBD5E1] font-normal'
                      }
                    >
                      {isActivelyThinking ? 'Reasoning through steps...' : 'Reasoning steps'}
                    </span>
                    {isThoughtOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 dark:text-[#64748B]" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-[#64748B]" />
                    )}
                  </button>

                  <AnimatePresence initial={false}>
                    {isThoughtOpen && (
                      <motion.div
                        key="thinking-body"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="mt-2 px-4 py-3 liquid-glass rounded-xl text-[13px] leading-relaxed">
                          {reasoningText ? (
                            <MarkdownRenderer
                              content={reasoningText}
                              animateReveal={Boolean(isActivelyThinking)}
                              compact
                            />
                          ) : (
                            <p className="text-[12.5px] font-light text-slate-500 dark:text-[#94A3B8] cx-glass-block">
                              Broke down the problem into structured steps and checked edge cases before composing the final answer.
                            </p>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Clean unboxed web search citations (no engine disclosure) */}
              {msg.groundingSources && msg.groundingSources.length > 0 && (
                <div className="mb-3.5 pb-3 border-b border-black/[0.07] dark:border-white/[0.08]">
                  <div className="flex items-center gap-1.5 text-[12px] text-slate-500 dark:text-[#64748B] mb-1.5">
                    <Globe className="w-3.5 h-3.5 stroke-[1.6]" />
                    <span>Sources</span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {msg.groundingSources.slice(0, 5).map((source, sIdx) => (
                      <a
                        key={sIdx}
                        href={source.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1 text-[12.5px] text-[#0284C7] dark:text-[#38BDF8] hover:underline max-w-[220px]"
                        title={source.snippet || source.title}
                      >
                        <span className="truncate">{source.title || source.domain || 'Source'}</span>
                        <ArrowUpRight className="w-3 h-3 shrink-0 opacity-70" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Website Analysis Card */}
              {msg.websiteAnalysis && <WebsiteAnalysisCard analysis={msg.websiteAnalysis} />}

              {/* Rendered Markdown + Native Inline Interactive UI Content */}
              <div className="max-w-none min-w-0 w-full">
                {visibleAnswer ? (
                  <IUIRenderer
                    messageId={msg.id}
                    content={visibleAnswer}
                    protocol={msg.protocol}
                    onSendPrompt={onSendPrompt}
                    animateReveal={Boolean(msg.isStreaming)}
                  />
                ) : null}

                {/* Persistent live indicator while response is still generating */}
                {msg.isStreaming && (
                  <div
                    className={`flex items-center gap-2 text-[13px] select-none ${
                      visibleAnswer ? 'mt-2.5 pt-0.5' : 'py-1.5'
                    }`}
                    role="status"
                    aria-live="polite"
                  >
                    <span
                      className="w-2 h-2 rounded-full bg-[#0284C7] dark:bg-[#38BDF8] cx-gen-dot shrink-0 shadow-[0_0_8px_rgba(56,189,248,0.55)]"
                      aria-hidden="true"
                    />
                    <span className="cx-thinking-text font-normal">
                      {!visibleAnswer && msg.toolUsed === 'web-search'
                        ? 'Searching the web...'
                        : !visibleAnswer && msg.toolUsed === 'website-analysis'
                        ? 'Analyzing website...'
                        : isActivelyThinking && !visibleAnswer
                        ? 'Reasoning...'
                        : 'Generating...'}
                    </span>
                  </div>
                )}
              </div>

              {/* Generated image with full inline resize/crop/fit controls */}
              {(msg.generatedImage || msg.toolUsed === 'create-image') && (
                <div className="mt-4 max-w-lg cx-glass-block">
                  {msg.generatedImage ? (
                    <div className="space-y-1.5">
                      <InlineImage
                        src={msg.generatedImage}
                        source="generated"
                        alt="Generated visual"
                        caption="Generated visual"
                        radius="xl"
                        fit="cover"
                        adjustable
                      />
                      <div className="flex justify-end">
                        <a
                          href={msg.generatedImage}
                          download="cortex-visual.png"
                          className="text-[12px] text-[#0284C7] dark:text-[#38BDF8] hover:underline font-medium"
                        >
                          Download PNG
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div className="liquid-glass aspect-video flex flex-col items-center justify-center rounded-2xl text-slate-500 dark:text-[#94A3B8] gap-2 p-4">
                      <ImageIcon className="w-5 h-5 stroke-[1.5]" />
                      <span className="text-[12.5px]">Visual output</span>
                    </div>
                  )}
                </div>
              )}

              {/* Subtle Action Bar */}
              {!msg.isStreaming && (
                <div className="flex items-center gap-1 mt-3.5 text-slate-400 dark:text-[#64748B]">
                  <button
                    type="button"
                    onClick={() => copyToClipboard(visibleAnswer || msg.content, msg.id)}
                    className="p-2 rounded-lg hover:bg-black/[0.05] dark:hover:bg-white/[0.07] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] transition-colors cursor-pointer"
                    title="Copy"
                  >
                    {copiedId === msg.id ? (
                      <Check className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] stroke-[2]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 stroke-[1.6]" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (window.speechSynthesis) {
                        window.speechSynthesis.cancel();
                        const utterance = new SpeechSynthesisUtterance(
                          (visibleAnswer || msg.content).slice(0, 320)
                        );
                        window.speechSynthesis.speak(utterance);
                      }
                    }}
                    className="p-2 rounded-lg hover:bg-black/[0.05] dark:hover:bg-white/[0.07] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] transition-colors cursor-pointer"
                    title="Read aloud"
                  >
                    <Volume2 className="w-3.5 h-3.5 stroke-[1.6]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleFeedback(msg.id, 'up')}
                    className={`p-2 rounded-lg transition-colors cursor-pointer ${
                      feedbackGiven[msg.id] === 'up'
                        ? 'text-[#0F172A] dark:text-[#F1F5FC] bg-black/[0.06] dark:bg-white/[0.08]'
                        : 'hover:bg-black/[0.05] dark:hover:bg-white/[0.07] hover:text-[#0F172A] dark:hover:text-[#F1F5FC]'
                    }`}
                    title="Helpful"
                  >
                    <ThumbsUp className="w-3.5 h-3.5 stroke-[1.6]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleFeedback(msg.id, 'down')}
                    className={`p-2 rounded-lg transition-colors cursor-pointer ${
                      feedbackGiven[msg.id] === 'down'
                        ? 'text-[#0F172A] dark:text-[#F1F5FC] bg-black/[0.06] dark:bg-white/[0.08]'
                        : 'hover:bg-black/[0.05] dark:hover:bg-white/[0.07] hover:text-[#0F172A] dark:hover:text-[#F1F5FC]'
                    }`}
                    title="Not helpful"
                  >
                    <ThumbsDown className="w-3.5 h-3.5 stroke-[1.6]" />
                  </button>

                  {index === messages.length - 1 && (
                    <button
                      type="button"
                      onClick={onRegenerate}
                      className="p-2 rounded-lg hover:bg-black/[0.05] dark:hover:bg-white/[0.07] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] transition-colors cursor-pointer"
                      title="Regenerate"
                    >
                      <RotateCcw className="w-3.5 h-3.5 stroke-[1.6]" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};

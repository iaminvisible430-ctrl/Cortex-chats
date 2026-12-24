import React, { useRef, useState, useEffect } from 'react';
import {
  Plus,
  Mic,
  ArrowUp,
  X,
  Globe,
  Brain,
  FileText,
  Image as ImageIcon,
  Compass,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ActionMenu } from './ActionMenu';
import { ActiveTool, AttachmentFile } from '../types';

interface ChatInputProps {
  onSendMessage: (text: string, attachments: AttachmentFile[], tool: ActiveTool) => void;
  onOpenVoiceMode: () => void;
  onOpenRecentFiles: () => void;
  onOpenProjects: () => void;
  onOpenSketchModal: () => void;
  activeTool: ActiveTool;
  setActiveTool: (tool: ActiveTool) => void;
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
  variant?: 'hero' | 'dock';
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  onOpenVoiceMode,
  onOpenRecentFiles,
  onOpenProjects,
  onOpenSketchModal,
  activeTool,
  setActiveTool,
  menuOpen,
  setMenuOpen,
  variant = 'dock',
}) => {
  const [inputValue, setInputValue] = useState('');
  const [attachments, setAttachments] = useState<AttachmentFile[]>([]);
  const [isListening, setIsListening] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-resize textarea smoothly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const maxHeight = variant === 'hero' ? 180 : 140;
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
  }, [inputValue, variant]);

  // Close popover on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [setMenuOpen]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSubmit = () => {
    if (!inputValue.trim() && attachments.length === 0) return;
    onSendMessage(inputValue, attachments, activeTool);
    setInputValue('');
    setAttachments([]);
    setActiveTool('none');
    setMenuOpen(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newAttachments: AttachmentFile[] = Array.from(files).map((file: File, idx: number) => {
      const isImg = file.type.startsWith('image/');
      return {
        id: `att-${Date.now()}-${idx}`,
        name: file.name,
        size: `${(file.size / 1024).toFixed(1)} KB`,
        type: isImg ? 'image' : 'document',
        previewUrl: isImg ? URL.createObjectURL(file) : undefined,
      };
    });

    setAttachments((prev) => [...prev, ...newAttachments]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((item) => item.id !== id));
  };

  const handleMicClick = () => {
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any })
        .SpeechRecognition ||
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any })
        .webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => setIsListening(true);
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputValue((prev) => (prev ? `${prev} ${transcript}` : transcript));
        setIsListening(false);
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
      recognition.start();
    } else {
      setIsListening(true);
      setTimeout(() => {
        setInputValue((prev) =>
          prev
            ? `${prev} Explain quantum entanglement clearly`
            : 'Explain quantum entanglement clearly'
        );
        setIsListening(false);
      }, 900);
    }
  };

  const toggleTool = (tool: ActiveTool) => {
    setActiveTool(activeTool === tool ? 'none' : tool);
  };

  const activeToolLabel = () => {
    switch (activeTool) {
      case 'web-search':
        return { label: 'Web Search', icon: Globe };
      case 'website-analysis':
        return { label: 'Website Analysis', icon: Compass };
      case 'thinking':
        return { label: 'Reasoning', icon: Brain };
      case 'create-image':
        return { label: 'Create Image', icon: ImageIcon };
      default:
        return null;
    }
  };

  const activeMeta = activeToolLabel();

  return (
    <div ref={containerRef} className="relative w-full max-w-[704px] mx-auto px-0 sm:px-1">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFileUpload}
      />

      {/* Liquid-Glass Multi-Line Composer Card */}
      <div
        id="prompt-input-container"
        className="liquid-glass-composer relative rounded-2xl transition-[border-color,box-shadow] duration-200"
      >
        {/* Attachments strip */}
        <AnimatePresence>
          {attachments.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              className="flex flex-wrap gap-2 px-4 pt-3.5"
            >
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center gap-2 bg-slate-100/80 dark:bg-white/[0.06] border border-black/[0.07] dark:border-white/[0.11] rounded-xl px-2.5 py-1.5 text-[12px] text-slate-700 dark:text-[#CBD5E1] max-w-[220px]"
                >
                  {att.type === 'image' && att.previewUrl ? (
                    <img
                      src={att.previewUrl}
                      alt={att.name}
                      className="w-5 h-5 object-cover rounded"
                    />
                  ) : (
                    <FileText className="w-3.5 h-3.5 text-slate-500 dark:text-[#94A3B8] shrink-0" />
                  )}
                  <span className="truncate">{att.name}</span>
                  <button
                    type="button"
                    onClick={() => removeAttachment(att.id)}
                    className="text-slate-400 hover:text-[#0F172A] dark:hover:text-[#F1F5FC] cursor-pointer"
                    aria-label="Remove attachment"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Active extra tool indicator */}
        <AnimatePresence>
          {activeMeta && (activeTool === 'create-image' || activeTool === 'website-analysis') && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              className="px-4 pt-3 flex items-center"
            >
              <button
                type="button"
                onClick={() => setActiveTool('none')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0284C7]/12 dark:bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#38BDF8] text-[12px] font-medium cursor-pointer hover:bg-[#0284C7]/20 dark:hover:bg-[#38BDF8]/25 transition-colors"
              >
                <activeMeta.icon className="w-3.5 h-3.5 stroke-[1.8]" />
                <span>{activeMeta.label}</span>
                <X className="w-3 h-3 ml-0.5 opacity-70" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Textarea Input */}
        <div className="px-3.5 pt-3 pb-1 sm:px-4 sm:pt-3.5 sm:pb-1.5">
          <textarea
            ref={textareaRef}
            id="chat-input-field"
            rows={variant === 'hero' ? 2 : 1}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isListening
                ? 'Listening...'
                : variant === 'hero'
                ? 'Ask anything, paste a URL, or build something...'
                : 'Reply...'
            }
            className="w-full bg-transparent border-none outline-none resize-none text-[15px] font-normal leading-relaxed text-[#0F172A] dark:text-[#F1F5FC] placeholder:text-slate-400 dark:placeholder:text-[#64748B] min-h-[28px]"
            autoComplete="off"
          />
        </div>

        {/* Bottom Composer Toolbar */}
        <div className="flex items-center justify-between gap-2 px-3 pb-2.5 pt-1">
          {/* Left: Attach menu + quiet inline capability toggles */}
          <div className="flex items-center gap-1 relative min-w-0">
            <button
              id="chat-attachment-button"
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Add files or tools"
              className={`w-10 h-10 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                menuOpen
                  ? 'bg-slate-200/80 dark:bg-white/[0.12] text-[#0F172A] dark:text-[#F1F5FC]'
                  : 'text-slate-500 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] hover:bg-slate-100 dark:hover:bg-white/[0.07]'
              }`}
            >
              <Plus
                className={`w-[17px] h-[17px] stroke-[1.8] transition-transform duration-150 ${
                  menuOpen ? 'rotate-45' : ''
                }`}
              />
            </button>

            <ActionMenu
              isOpen={menuOpen}
              onClose={() => setMenuOpen(false)}
              onSelectTool={setActiveTool}
              onAddFilesClick={() => fileInputRef.current?.click()}
              onOpenRecentFiles={onOpenRecentFiles}
              onOpenProjects={onOpenProjects}
              onOpenSketchModal={onOpenSketchModal}
              activeTool={activeTool}
            />

            <div className="hidden sm:flex items-center gap-0.5 ml-1">
              <button
                type="button"
                onClick={() => toggleTool('web-search')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12.5px] font-normal transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTool === 'web-search'
                    ? 'bg-[#0284C7]/12 dark:bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#38BDF8] font-medium'
                    : 'text-slate-600 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                }`}
              >
                <Globe className="w-3.5 h-3.5 stroke-[1.7]" />
                <span>Web Search</span>
              </button>

              <button
                type="button"
                onClick={() => toggleTool('thinking')}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12.5px] font-normal transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTool === 'thinking'
                    ? 'bg-[#0284C7]/12 dark:bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#38BDF8] font-medium'
                    : 'text-slate-600 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                }`}
              >
                <Brain className="w-3.5 h-3.5 stroke-[1.7]" />
                <span>Reasoning</span>
              </button>
            </div>
          </div>

          {/* Right: Mic & Send / Voice Mode */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              id="chat-mic-button"
              type="button"
              onClick={handleMicClick}
              aria-label="Dictate"
              title="Dictate"
              className={`w-10 h-10 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                isListening
                  ? 'bg-red-500/15 text-red-500 dark:text-red-400'
                  : 'text-slate-500 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] hover:bg-slate-100 dark:hover:bg-white/[0.07]'
              }`}
            >
              <Mic className="w-[17px] h-[17px] stroke-[1.7]" />
            </button>

            {inputValue.trim().length > 0 || attachments.length > 0 ? (
              <button
                id="chat-send-button"
                type="button"
                onClick={handleSubmit}
                aria-label="Send message"
                title="Send"
                className="w-8 h-8 rounded-xl bg-[#0F172A] hover:bg-[#0284C7] dark:bg-[#38BDF8] dark:hover:bg-[#7DD3FC] text-white dark:text-[#06080D] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ArrowUp className="w-[17px] h-[17px] stroke-[2.2]" />
              </button>
            ) : (
              <button
                id="voice-mode-button"
                type="button"
                onClick={onOpenVoiceMode}
                aria-label="Start Voice Mode"
                title="Voice mode"
                className="w-8 h-8 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] dark:bg-white/[0.12] dark:hover:bg-white/[0.18] border border-transparent dark:border-white/[0.16] text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-center gap-[2px] h-3.5">
                  <span className="w-[1.8px] h-2 bg-current rounded-full" />
                  <span className="w-[1.8px] h-3.5 bg-current rounded-full" />
                  <span className="w-[1.8px] h-2.5 bg-current rounded-full" />
                  <span className="w-[1.8px] h-1.5 bg-current rounded-full" />
                </div>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Image as ImageIcon,
  Sparkles,
  Download,
  Puzzle,
  Code2,
  Clock,
  Library,
  Settings,
  Search,
  Check,
  Play,
  Copy,
  Trash2,
  Plus,
  ArrowUpRight,
  RefreshCw,
  Send,
  FileText,
  Terminal,
  Globe,
  Calculator,
  GitBranch,
  BookOpen,
  Music,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AttachmentFile } from '../types';

interface ToolsModalProps {
  isOpen: boolean;
  onClose: () => void;
  toolType: 'images' | 'library' | 'scheduled' | 'plugins' | 'codex' | 'more';
  onPromptImage?: (prompt: string) => void;
  onInsertAttachment?: (file: AttachmentFile) => void;
  onSendMessage?: (text: string) => void;
  onClearAllChats?: () => void;
}

interface PluginItem {
  id: string;
  name: string;
  desc: string;
  category: 'Productivity' | 'Dev & Data' | 'Creative' | 'Search';
  enabled: boolean;
  iconType: 'terminal' | 'globe' | 'sparkles' | 'calculator' | 'git' | 'book' | 'doc' | 'music';
  author: string;
}

interface ScheduledTask {
  id: string;
  title: string;
  time: string;
  prompt: string;
  enabled: boolean;
}

const INITIAL_PLUGINS: PluginItem[] = [
  {
    id: 'py-interpreter',
    name: 'Python Code Runner',
    desc: 'Execute Python algorithms, analyze CSV data, and generate mathematical charts.',
    category: 'Dev & Data',
    enabled: true,
    iconType: 'terminal',
    author: 'Cortex Chats',
  },
  {
    id: 'web-browser',
    name: 'Web Search & Sources',
    desc: 'Live web retrieval with cited domain sources and concise summaries.',
    category: 'Search',
    enabled: true,
    iconType: 'globe',
    author: 'Cortex Chats',
  },
  {
    id: 'dalle-3',
    name: 'Visual Studio',
    desc: 'Transform natural descriptions into visuals and conceptual artwork.',
    category: 'Creative',
    enabled: true,
    iconType: 'sparkles',
    author: 'Cortex Chats',
  },
  {
    id: 'wolfram',
    name: 'Math & Derivations',
    desc: 'Work through proofs, symbolic equations, scientific constants, and modeling.',
    category: 'Dev & Data',
    enabled: true,
    iconType: 'calculator',
    author: 'Cortex Chats',
  },
  {
    id: 'github-sync',
    name: 'GitHub Workspace Connect',
    desc: 'Inspect repositories, generate pull request reviews, and explain commits.',
    category: 'Dev & Data',
    enabled: false,
    iconType: 'git',
    author: 'GitHub',
  },
  {
    id: 'scholar-paper',
    name: 'Research Paper Index',
    desc: 'Search peer-reviewed papers with structured synthesis and citations.',
    category: 'Search',
    enabled: true,
    iconType: 'book',
    author: 'Cortex Chats',
  },
  {
    id: 'doc-reader',
    name: 'Document & PDF Reader',
    desc: 'Read multi-page documents, extract tables, and summarize complex texts.',
    category: 'Productivity',
    enabled: true,
    iconType: 'doc',
    author: 'Cortex Chats',
  },
  {
    id: 'spotify-audio',
    name: 'Audio Focus Connector',
    desc: 'Explore tracks, discover playlists, and curate audio recommendations matching your work.',
    category: 'Creative',
    enabled: false,
    iconType: 'music',
    author: 'Spotify',
  },
];

const INITIAL_SCHEDULED: ScheduledTask[] = [
  {
    id: 'sched-1',
    title: 'Daily Tech & AI Brief',
    time: '08:30 AM Daily',
    prompt: 'Summarize top 3 breakthrough developments in software engineering and AI from today.',
    enabled: true,
  },
  {
    id: 'sched-2',
    title: 'Market & Macro Roundup',
    time: '04:30 PM Weekdays',
    prompt: 'Provide a concise closing bell summary of major indices and macroeconomic reports.',
    enabled: true,
  },
];

function renderPluginIcon(type: PluginItem['iconType']) {
  switch (type) {
    case 'terminal':
      return <Terminal className="w-5 h-5 text-gray-800 stroke-[1.8]" />;
    case 'globe':
      return <Globe className="w-5 h-5 text-gray-800 stroke-[1.8]" />;
    case 'sparkles':
      return <Sparkles className="w-5 h-5 text-gray-800 stroke-[1.8]" />;
    case 'calculator':
      return <Calculator className="w-5 h-5 text-gray-800 stroke-[1.8]" />;
    case 'git':
      return <GitBranch className="w-5 h-5 text-gray-800 stroke-[1.8]" />;
    case 'book':
      return <BookOpen className="w-5 h-5 text-gray-800 stroke-[1.8]" />;
    case 'doc':
      return <FileText className="w-5 h-5 text-gray-800 stroke-[1.8]" />;
    case 'music':
      return <Music className="w-5 h-5 text-gray-800 stroke-[1.8]" />;
    default:
      return <Puzzle className="w-5 h-5 text-gray-800 stroke-[1.8]" />;
  }
}

export const ToolsModal: React.FC<ToolsModalProps> = ({
  isOpen,
  onClose,
  toolType,
  onPromptImage,
  onInsertAttachment,
  onSendMessage,
  onClearAllChats,
}) => {
  // --- Plugins State ---
  const [plugins, setPlugins] = useState<PluginItem[]>(() => {
    try {
      const stored = localStorage.getItem('chatgpt_active_plugins_v2');
      if (stored) return JSON.parse(stored);
    } catch {}
    return INITIAL_PLUGINS;
  });

  const [pluginSearch, setPluginSearch] = useState('');
  const [pluginCategory, setPluginCategory] = useState<string>('All');

  const togglePlugin = (id: string) => {
    const updated = plugins.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p));
    setPlugins(updated);
    try {
      localStorage.setItem('chatgpt_active_plugins_v2', JSON.stringify(updated));
    } catch {}
  };

  // --- Scheduled Tasks State ---
  const [scheduled, setScheduled] = useState<ScheduledTask[]>(() => {
    try {
      const stored = localStorage.getItem('chatgpt_scheduled_tasks');
      if (stored) return JSON.parse(stored);
    } catch {}
    return INITIAL_SCHEDULED;
  });
  const [isAddingSched, setIsAddingSched] = useState(false);
  const [newSchedTitle, setNewSchedTitle] = useState('');
  const [newSchedTime, setNewSchedTime] = useState('09:00 AM Daily');
  const [newSchedPrompt, setNewSchedPrompt] = useState('');

  // --- Image Studio State ---
  const [imagePrompt, setImagePrompt] = useState('');
  const [imageStyle, setImageStyle] = useState<'Photorealistic' | 'Digital Art' | 'Cyberpunk' | '3D Render'>('Photorealistic');
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '16:9' | '9:16'>('1:1');
  const [isGeneratingImg, setIsGeneratingImg] = useState(false);
  const [generatedImgUrl, setGeneratedImgUrl] = useState<string | null>(null);

  const generateArtVisual = (promptText: string) => {
    if (!promptText.trim()) return;
    setIsGeneratingImg(true);

    const canvas = document.createElement('canvas');
    canvas.width = aspectRatio === '16:9' ? 640 : aspectRatio === '9:16' ? 360 : 512;
    canvas.height = aspectRatio === '16:9' ? 360 : aspectRatio === '9:16' ? 640 : 512;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      if (imageStyle === 'Photorealistic') {
        grad.addColorStop(0, '#1e293b');
        grad.addColorStop(0.5, '#334155');
        grad.addColorStop(1, '#0f172a');
      } else if (imageStyle === 'Digital Art') {
        grad.addColorStop(0, '#312e81');
        grad.addColorStop(0.5, '#4f46e5');
        grad.addColorStop(1, '#1e1b4b');
      } else if (imageStyle === 'Cyberpunk') {
        grad.addColorStop(0, '#18181b');
        grad.addColorStop(0.5, '#27272a');
        grad.addColorStop(1, '#09090b');
      } else {
        grad.addColorStop(0, '#111827');
        grad.addColorStop(0.5, '#1f2937');
        grad.addColorStop(1, '#030712');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.font = 'bold 20px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.textAlign = 'center';
      ctx.fillText(`DALL·E 3 Visual Studio`, canvas.width / 2, canvas.height / 2 - 20);

      ctx.font = '14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      const shortPrompt = promptText.length > 45 ? `${promptText.slice(0, 42)}...` : promptText;
      ctx.fillText(`"${shortPrompt}"`, canvas.width / 2, canvas.height / 2 + 15);
    }

    setTimeout(() => {
      const url = canvas.toDataURL('image/png');
      setGeneratedImgUrl(url);
      setIsGeneratingImg(false);
    }, 1200);
  };

  const handleUseGeneratedImageInChat = () => {
    if (!generatedImgUrl) return;
    const att: AttachmentFile = {
      id: `dalle-${Date.now()}`,
      name: `dalle-${imageStyle.toLowerCase()}.png`,
      size: '256 KB',
      type: 'image',
      previewUrl: generatedImgUrl,
    };
    if (onInsertAttachment) {
      onInsertAttachment(att);
    }
    onClose();
  };

  // --- Codex Playground State ---
  const [codeContent, setCodeContent] = useState(`// TypeScript & JavaScript Sandbox
function calculateFibonacci(n: number): number[] {
  const seq = [0, 1];
  for (let i = 2; i < n; i++) {
    seq.push(seq[i - 1] + seq[i - 2]);
  }
  return seq;
}

const result = calculateFibonacci(8);
console.log("Fibonacci Sequence:", result);
console.log("Total Elements:", result.length);
`);
  const [codeOutput, setCodeOutput] = useState<string>('');
  const [isRunningCode, setIsRunningCode] = useState(false);

  const runCode = () => {
    setIsRunningCode(true);
    setCodeOutput('Executing in sandbox...\n');

    setTimeout(() => {
      try {
        const logs: string[] = [];
        const customConsole = {
          log: (...args: any[]) => logs.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ')),
          warn: (...args: any[]) => logs.push(`[WARN] ${args.join(' ')}`),
          error: (...args: any[]) => logs.push(`[ERROR] ${args.join(' ')}`),
        };

        const jsCode = codeContent
          .replace(/:\s*[a-zA-Z0-9_<>[\]|]+/g, '')
          .replace(/as\s+[a-zA-Z0-9_<>]+/g, '');

        const runFn = new Function('console', jsCode);
        runFn(customConsole);

        setCodeOutput(logs.length > 0 ? logs.join('\n') : 'Code executed successfully.');
      } catch (err: any) {
        setCodeOutput(`Runtime Error:\n${err.message || err}`);
      }
      setIsRunningCode(false);
    }, 300);
  };

  // --- Library / Artifacts State ---
  const [libraryFiles, setLibraryFiles] = useState<AttachmentFile[]>(() => {
    try {
      const stored = localStorage.getItem('chatgpt_user_uploaded_files');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  const refreshLibrary = () => {
    try {
      const stored = localStorage.getItem('chatgpt_user_uploaded_files');
      if (stored) {
        setLibraryFiles(JSON.parse(stored));
      }
    } catch {}
  };

  const getModalTitle = () => {
    switch (toolType) {
      case 'plugins':
        return 'Plugin Store & Capabilities';
      case 'images':
        return 'DALL·E Image Studio';
      case 'codex':
        return 'Codex TypeScript Sandbox';
      case 'library':
        return 'Artifacts & Saved Library';
      case 'scheduled':
        return 'Automated Schedules';
      case 'more':
        return 'Settings & Preferences';
      default:
        return 'Tools';
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 font-sans">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
            onClick={onClose}
          />

          {/* Modal Card */}
          <motion.div
            id="tools-modal-dialog"
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', damping: 26, stiffness: 350 }}
            className="relative z-10 w-full max-w-xl max-h-[85vh] bg-white rounded-3xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.22)] border border-black/[0.08] p-5 sm:p-6 text-gray-900 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 shrink-0">
              <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                {toolType === 'plugins' && <Puzzle className="w-4 h-4 text-gray-800" />}
                {toolType === 'images' && <ImageIcon className="w-4 h-4 text-gray-800" />}
                {toolType === 'codex' && <Code2 className="w-4 h-4 text-gray-800" />}
                {toolType === 'library' && <Library className="w-4 h-4 text-gray-800" />}
                {toolType === 'scheduled' && <Clock className="w-4 h-4 text-gray-800" />}
                {toolType === 'more' && <Settings className="w-4 h-4 text-gray-800" />}
                <span>{getModalTitle()}</span>
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto pt-4 scrollbar-thin">
              {/* 1. PLUGINS */}
              {toolType === 'plugins' && (
                <div className="space-y-4">
                  {/* Category Filter & Search */}
                  <div className="flex flex-col sm:flex-row gap-2 justify-between">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Search plugins & tools..."
                        value={pluginSearch}
                        onChange={(e) => setPluginSearch(e.target.value)}
                        className="w-full pl-9 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 focus:outline-none focus:border-gray-400"
                      />
                    </div>
                    <div className="flex gap-1 overflow-x-auto text-xs pb-1">
                      {(['All', 'Dev & Data', 'Search', 'Creative', 'Productivity'] as const).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setPluginCategory(cat)}
                          className={`px-3 py-1 rounded-full whitespace-nowrap transition-colors cursor-pointer font-medium ${
                            pluginCategory === cat
                              ? 'bg-black text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Plugin Cards */}
                  <div className="space-y-2.5">
                    {plugins
                      .filter(
                        (p) =>
                          (pluginCategory === 'All' || p.category === pluginCategory) &&
                          (p.name.toLowerCase().includes(pluginSearch.toLowerCase()) ||
                            p.desc.toLowerCase().includes(pluginSearch.toLowerCase()))
                      )
                      .map((plug) => (
                        <div
                          key={plug.id}
                          className="p-3.5 rounded-2xl border border-gray-150 hover:border-gray-300 bg-white hover:bg-gray-50/60 transition-all flex items-start justify-between gap-3 shadow-2xs"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-xl bg-gray-100 flex items-center justify-center shrink-0 border border-gray-200/80">
                              {renderPluginIcon(plug.iconType)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <h4 className="font-semibold text-xs text-gray-900 truncate">{plug.name}</h4>
                                <span className="text-[10px] text-gray-400 font-mono">by {plug.author}</span>
                              </div>
                              <p className="text-[11.5px] text-gray-600 mt-0.5 leading-relaxed line-clamp-2">
                                {plug.desc}
                              </p>
                            </div>
                          </div>

                          {/* Toggle Button */}
                          <button
                            type="button"
                            onClick={() => togglePlugin(plug.id)}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium shrink-0 transition-colors cursor-pointer ${
                              plug.enabled
                                ? 'bg-black text-white hover:bg-gray-800'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                          >
                            {plug.enabled ? 'Enabled' : 'Disabled'}
                          </button>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* 2. DALL·E STUDIO */}
              {toolType === 'images' && (
                <div className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-medium text-gray-700">Image Description</label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={imagePrompt}
                          onChange={(e) => setImagePrompt(e.target.value)}
                          placeholder="e.g. A serene mountain lake at sunrise with architectural cabin"
                          className="flex-1 px-3.5 py-2.5 border border-gray-200 rounded-2xl text-xs focus:outline-none focus:border-gray-400"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') generateArtVisual(imagePrompt);
                          }}
                        />
                        <button
                          type="button"
                          disabled={isGeneratingImg || !imagePrompt.trim()}
                          onClick={() => generateArtVisual(imagePrompt)}
                          className="px-4 py-2.5 bg-black hover:bg-gray-800 disabled:opacity-50 text-white rounded-2xl text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          {isGeneratingImg ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>Rendering...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Generate</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Style & Aspect Ratio Controls */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[11px] font-medium text-gray-500 block mb-1">Style</span>
                        <div className="flex gap-1 flex-wrap">
                          {(['Photorealistic', 'Digital Art', 'Cyberpunk', '3D Render'] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setImageStyle(st)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] transition-colors cursor-pointer ${
                                imageStyle === st
                                  ? 'bg-black text-white font-medium'
                                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className="text-[11px] font-medium text-gray-500 block mb-1">Aspect Ratio</span>
                        <div className="flex gap-1">
                          {(['1:1', '16:9', '9:16'] as const).map((ratio) => (
                            <button
                              key={ratio}
                              type="button"
                              onClick={() => setAspectRatio(ratio)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] transition-colors cursor-pointer ${
                                aspectRatio === ratio
                                  ? 'bg-black text-white font-medium'
                                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                              }`}
                            >
                              {ratio}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Result Preview */}
                    {generatedImgUrl && (
                      <div className="p-3 bg-gray-50 rounded-2xl border border-gray-200/80">
                        <div className="relative rounded-xl overflow-hidden border border-gray-200 max-h-[240px] flex items-center justify-center bg-gray-900">
                          <img src={generatedImgUrl} alt="Generated visual" className="max-h-[240px] w-auto object-contain" />
                        </div>
                        <div className="mt-3 flex justify-end gap-2">
                          <a
                            href={generatedImgUrl}
                            download="cortex-visual.png"
                            className="flex items-center gap-1 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-medium transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </a>
                          <button
                            type="button"
                            onClick={handleUseGeneratedImageInChat}
                            className="flex items-center gap-1 px-3 py-1.5 bg-black hover:bg-gray-800 text-white rounded-xl text-xs font-medium transition-colors cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Insert in Chat</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 3. CODEX */}
              {toolType === 'codex' && (
                <div className="space-y-3 flex flex-col">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-600">TypeScript / JavaScript Sandbox</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => navigator.clipboard.writeText(codeContent)}
                        className="p-1.5 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100 text-xs flex items-center gap-1 cursor-pointer"
                        title="Copy code"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </button>
                      <button
                        type="button"
                        onClick={runCode}
                        disabled={isRunningCode}
                        className="px-3 py-1 bg-black hover:bg-gray-800 text-white rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>{isRunningCode ? 'Running...' : 'Run Code'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="relative rounded-xl overflow-hidden border border-gray-300 bg-gray-950 font-mono text-xs">
                    <textarea
                      value={codeContent}
                      onChange={(e) => setCodeContent(e.target.value)}
                      rows={7}
                      className="w-full p-3 bg-transparent text-emerald-400 font-mono outline-none resize-none leading-relaxed"
                      spellCheck={false}
                    />
                  </div>

                  <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 flex flex-col gap-1 text-xs font-mono">
                    <span className="text-[10.5px] font-semibold text-gray-400 uppercase tracking-wider">Console Output</span>
                    <pre className="text-gray-800 whitespace-pre-wrap max-h-24 overflow-y-auto">
                      {codeOutput || '// Click "Run Code" to execute in sandbox'}
                    </pre>
                  </div>
                </div>
              )}

              {/* 4. LIBRARY */}
              {toolType === 'library' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-gray-600">
                      Browse and insert your uploaded files and generated artifacts.
                    </p>
                    <button
                      type="button"
                      onClick={refreshLibrary}
                      className="p-1 text-gray-400 hover:text-gray-700 rounded-md cursor-pointer"
                      title="Refresh"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-2">
                    {libraryFiles.length === 0 ? (
                      <div className="py-8 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
                        <Library className="w-8 h-8 stroke-[1.4] text-gray-300" />
                        <p className="text-xs">No artifacts stored yet</p>
                        <p className="text-[11px] text-gray-400">
                          Use the attachment menu in the chat input or upload files in "Recent files" to save items here.
                        </p>
                      </div>
                    ) : (
                      libraryFiles.map((file) => (
                        <div
                          key={file.id}
                          className="p-3 rounded-2xl border border-gray-150 bg-gray-50/70 hover:bg-gray-100/80 transition-all flex items-center justify-between gap-3 shadow-2xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center shrink-0">
                              {file.type === 'image' ? (
                                <ImageIcon className="w-4 h-4 text-gray-700" />
                              ) : (
                                <FileText className="w-4 h-4 text-gray-700" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-xs font-medium text-gray-900 truncate">{file.name}</h4>
                              <p className="text-[10px] text-gray-500">{file.size}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (onInsertAttachment) onInsertAttachment(file);
                                onClose();
                              }}
                              className="px-2.5 py-1 bg-white border border-gray-200 rounded-lg text-[11px] font-medium text-gray-700 hover:bg-gray-100 cursor-pointer"
                            >
                              Insert
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* 5. SCHEDULED */}
              {toolType === 'scheduled' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-gray-600">
                      Automated recurring prompts and daily summaries.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsAddingSched(!isAddingSched)}
                      className="flex items-center gap-1 px-2.5 py-1 bg-black text-white text-xs rounded-xl font-medium cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>New Schedule</span>
                    </button>
                  </div>

                  {isAddingSched && (
                    <div className="p-3 rounded-2xl border border-gray-200 bg-gray-50 space-y-2 text-xs">
                      <input
                        type="text"
                        placeholder="Task title (e.g. Market Morning Brief)"
                        value={newSchedTitle}
                        onChange={(e) => setNewSchedTitle(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-lg"
                      />
                      <input
                        type="text"
                        placeholder="Time (e.g. 09:00 AM Daily)"
                        value={newSchedTime}
                        onChange={(e) => setNewSchedTime(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-lg"
                      />
                      <textarea
                        placeholder="Prompt to run automatically..."
                        value={newSchedPrompt}
                        onChange={(e) => setNewSchedPrompt(e.target.value)}
                        rows={2}
                        className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded-lg"
                      />
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setIsAddingSched(false)}
                          className="px-3 py-1 text-gray-600 hover:text-gray-900 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!newSchedTitle.trim()) return;
                            setScheduled([
                              ...scheduled,
                              {
                                id: `sched-${Date.now()}`,
                                title: newSchedTitle.trim(),
                                time: newSchedTime.trim(),
                                prompt: newSchedPrompt.trim(),
                                enabled: true,
                              },
                            ]);
                            setNewSchedTitle('');
                            setNewSchedPrompt('');
                            setIsAddingSched(false);
                          }}
                          className="px-3 py-1 bg-black text-white rounded-lg font-medium cursor-pointer"
                        >
                          Save Schedule
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    {scheduled.map((task) => (
                      <div
                        key={task.id}
                        className="p-3.5 rounded-2xl border border-gray-150 bg-white flex items-start justify-between gap-3 shadow-2xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold text-xs text-gray-900">{task.title}</h4>
                            <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 font-medium">
                              {task.time}
                            </span>
                          </div>
                          <p className="text-[11.5px] text-gray-600 mt-1">{task.prompt}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setScheduled(scheduled.map((s) => (s.id === task.id ? { ...s, enabled: !s.enabled } : s)));
                          }}
                          className={`px-3 py-1 rounded-full text-xs font-medium shrink-0 cursor-pointer ${
                            task.enabled ? 'bg-black text-white' : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {task.enabled ? 'Active' : 'Paused'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 6. SETTINGS & MORE */}
              {toolType === 'more' && (
                <div className="space-y-4 text-xs">
                  <div className="space-y-2">
                    <h4 className="font-semibold text-gray-400 text-xs uppercase tracking-wider">
                      General Preferences
                    </h4>
                    <div className="p-3 rounded-2xl border border-gray-150 bg-gray-50/60 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900">Appearance</p>
                        <p className="text-[11px] text-gray-500">Dark liquid glass by default with Light mode toggle</p>
                      </div>
                      <span className="px-2.5 py-1 bg-white border border-gray-200 rounded-lg font-medium text-gray-700">
                        Obsidian Glass
                      </span>
                    </div>

                    <div className="p-3 rounded-2xl border border-gray-150 bg-gray-50/60 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900">Speech & Voice Engine</p>
                        <p className="text-[11px] text-gray-500">Fluid real-time voice synthesis</p>
                      </div>
                      <span className="px-2.5 py-1 bg-white border border-gray-200 rounded-lg font-medium text-gray-700">
                        Breeze (Default)
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-gray-100">
                    <h4 className="font-semibold text-gray-400 text-xs uppercase tracking-wider">
                      Data Controls
                    </h4>
                    <div className="p-3 rounded-2xl border border-gray-150 bg-gray-50/60 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900">Clear All Chats</p>
                        <p className="text-[11px] text-gray-500">Permanently delete stored conversation history</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm('Delete all saved conversations?')) {
                            if (onClearAllChats) onClearAllChats();
                            onClose();
                          }
                        }}
                        className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl font-medium cursor-pointer transition-colors"
                      >
                        Delete All
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

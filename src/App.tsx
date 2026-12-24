import React, { useState, useEffect, useRef } from 'react';
import { Calculator, Globe, Layers, Compass, ArrowUpRight, AlertTriangle } from 'lucide-react';
import { motion } from 'motion/react';
import { Header } from './components/Header';
import { ChatInput } from './components/ChatInput';
import { ChatMessageList } from './components/ChatMessageList';
import { Sidebar } from './components/Sidebar';
import { ModelSelectorModal } from './components/ModelSelectorModal';
import { VoiceModal } from './components/VoiceModal';
import { SketchModal } from './components/SketchModal';
import { RecentFilesModal } from './components/RecentFilesModal';
import { ProjectsModal } from './components/ProjectsModal';
import { ToolsModal } from './components/ToolsModal';
import { CustomInstructionsModal } from './components/CustomInstructionsModal';
import { ApkDownloadModal } from './components/ApkDownloadModal';
import { LandingPage } from './components/LandingPage';
import { BrandMark } from './components/BrandMark';
import { useAuth } from './contexts/AuthContext';
import {
  loadUserConversations,
  loadConversationMessages,
  persistConversation,
  renameUserConversation,
  togglePinUserConversation,
  deleteUserConversation,
  makeSafeId,
} from './lib/chatStorage';
import { getApiUrl } from './utils/apiConfig';
import { extractThinkingSections } from './utils/streamingMarkdown';
import { ChatMessage, ActiveTool, AttachmentFile } from './types';
import { MODELS } from './data/models';
import { SAMPLE_STARTER_CONVERSATION, FullChatHistory } from './data/chatHistories';

interface StreamCallbacks {
  onMeta?: (meta: {
    groundingSources?: ChatMessage['groundingSources'];
    websiteAnalysis?: ChatMessage['websiteAnalysis'];
    protocol?: ChatMessage['protocol'];
    responseId?: string;
  }) => void;
  onProgress?: (state: {
    content: string;
    thoughtProcess: string;
    isThinkingStreaming: boolean;
  }) => void;
}

interface StreamResult {
  reply: string;
  thoughtProcess?: string;
  groundingSources?: ChatMessage['groundingSources'];
  generatedImage?: string;
  websiteAnalysis?: ChatMessage['websiteAnalysis'];
  protocol?: ChatMessage['protocol'];
  responseId?: string;
}

/**
 * Fetches /api/chat with SSE streaming enabled (gracefully handles JSON replies such as image generation)
 * and paces incoming characters through a gentle reveal ticker so frosted-glass blur/dissolve feels slow and alive.
 */
async function streamChatWithGlassReveal(
  payload: Record<string, unknown>,
  callbacks: StreamCallbacks
): Promise<StreamResult> {
  const response = await fetch(getApiUrl('/api/chat'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, stream: true }),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const contentType = response.headers.get('content-type') || '';

  // Non-streaming JSON response (e.g., image generation or fallback endpoint)
  if (!contentType.includes('text/event-stream') || !response.body) {
    const data = await response.json();
    const parsed = extractThinkingSections(data.reply || '');
    return {
      reply: parsed.content || data.reply || '',
      thoughtProcess: data.thoughtProcess || parsed.thinking || undefined,
      groundingSources: data.groundingSources,
      generatedImage: data.generatedImage,
      websiteAnalysis: data.websiteAnalysis,
    };
  }

  let rawTarget = '';
  let revealedLen = 0;
  let streamDone = false;
  let finalMeta: StreamResult = { reply: '' };

  const emitRevealed = () => {
    const slice = rawTarget.slice(0, revealedLen);
    const parsed = extractThinkingSections(slice);
    callbacks.onProgress?.({
      content: parsed.content,
      thoughtProcess: parsed.thinking,
      isThinkingStreaming: parsed.isThinkingOpen,
    });
  };

  // Smooth rAF-driven adaptive reveal loop batched to ~44ms React commits so CSS
  // frosted-glass animations run at full 60fps with zero main-thread jank.
  const revealPromise = new Promise<void>((resolve) => {
    let rafId = 0;
    let lastEmitTime = 0;

    const tick = (now: number) => {
      if (revealedLen < rawTarget.length) {
        if (now - lastEmitTime >= 44) {
          lastEmitTime = now;
          const backlog = rawTarget.length - revealedLen;
          // Scale smoothly with backlog so long responses finish crisply instead of lagging 15+ seconds
          const step = Math.max(8, Math.min(260, Math.ceil(backlog / 9)));

          let nextLen = Math.min(rawTarget.length, revealedLen + step);
          // If inside a completed <iui>...</iui> or ```iui/svg/mermaid...``` block, jump to its closing marker so UI mounts immediately between paragraphs
          const lowerTarget = rawTarget.toLowerCase();
          const openXml = lowerTarget.lastIndexOf('<iui>', revealedLen);
          const tailSlice = rawTarget.slice(0, revealedLen);
          const lastFenceIdx = (() => {
            const re = /```(?:iui|svg|mermaid)\b/gi;
            let idx = -1;
            let m: RegExpExecArray | null;
            while ((m = re.exec(tailSlice)) !== null) idx = m.index;
            return idx;
          })();
          let skipped = false;
          if (openXml !== -1 && openXml >= lastFenceIdx) {
            const closeXml = lowerTarget.indexOf('</iui>', openXml + 5);
            if (closeXml !== -1 && closeXml + 6 > nextLen) {
              nextLen = closeXml + 6;
              skipped = true;
            }
          } else if (lastFenceIdx !== -1) {
            const headerEnd = rawTarget.indexOf('\n', lastFenceIdx);
            const closeFence = headerEnd !== -1 ? rawTarget.indexOf('```', headerEnd + 1) : -1;
            if (closeFence !== -1 && closeFence + 3 > nextLen) {
              nextLen = closeFence + 3;
              skipped = true;
            }
          }
          if (!skipped && nextLen < rawTarget.length && backlog < 300) {
            // Snap cleanly forward to the next word boundary so words & math tokens arrive intact
            const lookahead = rawTarget.slice(nextLen, nextLen + 10);
            const wsIdx = lookahead.search(/\s/);
            if (wsIdx !== -1) {
              nextLen += wsIdx + 1;
            }
          }

          revealedLen = nextLen;
          emitRevealed();
        }
        rafId = window.requestAnimationFrame(tick);
      } else if (streamDone) {
        window.cancelAnimationFrame(rafId);
        resolve();
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
  });

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const processEventBlock = (block: string) => {
    const lines = block.split('\n');
    let eventName = 'message';
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;
    let parsedData: any;
    try {
      parsedData = JSON.parse(dataLines.join('\n'));
    } catch {
      return;
    }

    if (eventName === 'meta') {
      finalMeta.groundingSources = parsedData.groundingSources;
      finalMeta.websiteAnalysis = parsedData.websiteAnalysis;
      finalMeta.protocol = parsedData.protocol;
      finalMeta.responseId = parsedData.response_id;
      callbacks.onMeta?.({
        groundingSources: parsedData.groundingSources,
        websiteAnalysis: parsedData.websiteAnalysis,
        protocol: parsedData.protocol,
        responseId: parsedData.response_id,
      });
    } else if (eventName === 'delta' && typeof parsedData.delta === 'string') {
      rawTarget += parsedData.delta;
    } else if (eventName === 'done') {
      const doneParsed = extractThinkingSections(parsedData.reply || '');
      finalMeta = {
        reply: doneParsed.content || parsedData.reply || '',
        thoughtProcess: parsedData.thoughtProcess || doneParsed.thinking || undefined,
        groundingSources: parsedData.groundingSources ?? finalMeta.groundingSources,
        generatedImage: parsedData.generatedImage,
        websiteAnalysis: parsedData.websiteAnalysis ?? finalMeta.websiteAnalysis,
        protocol: parsedData.protocol ?? finalMeta.protocol,
        responseId: parsedData.response_id ?? finalMeta.responseId,
      };
      // If server sent reply without deltas, feed it into reveal queue too
      if (!rawTarget && finalMeta.reply) {
        rawTarget = finalMeta.reply;
      }
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const parts = buffer.split('\n\n');
      buffer = parts.pop() || '';
      for (const part of parts) {
        if (part.trim()) processEventBlock(part);
      }
    }
    if (buffer.trim()) {
      processEventBlock(buffer);
    }
  } finally {
    streamDone = true;
  }

  // Never discard already-streamed content if the SSE connection closed before event: done
  if (!finalMeta.reply && rawTarget.trim()) {
    const recovered = extractThinkingSections(rawTarget);
    finalMeta = {
      ...finalMeta,
      reply: recovered.content || rawTarget,
      thoughtProcess: finalMeta.thoughtProcess || recovered.thinking || undefined,
    };
  }

  await revealPromise;

  // Brief pause so the final glass-blur words resolve crisply before swapping off streaming mode
  await new Promise((r) => window.setTimeout(r, 200));

  return finalMeta;
}

const CAPABILITIES: Array<{
  title: string;
  description: string;
  prompt: string;
  tool: ActiveTool;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    title: 'Math & Derivations',
    description: 'Step-by-step proofs, integrals, and symbolic equations',
    prompt: 'Derive the Gaussian normal distribution and verify its normalization integral step by step',
    tool: 'thinking',
    icon: Calculator,
  },
  {
    title: 'Web Search',
    description: 'Live research with cited sources and crisp summaries',
    prompt: 'Search for major breakthroughs in open-weight AI models in 2026',
    tool: 'web-search',
    icon: Globe,
  },
  {
    title: 'Interactive UI',
    description: 'Calculators, charts, timers, and forms right inside chat',
    prompt: 'Explain percentages briefly and give me an interactive percentage calculator',
    tool: 'none',
    icon: Layers,
  },
  {
    title: 'Website Analysis',
    description: 'Inspect structure, readability, and architecture',
    prompt: 'Analyze https://react.dev covering structure, technical stack, and readability',
    tool: 'website-analysis',
    icon: Compass,
  },
];

export default function App() {
  const {
    user,
    authReady,
    isSigningIn,
    authError,
    preferences,
    signInWithGoogle,
    signOut,
    savePreferences,
    clearAuthError,
  } = useAuth();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>('gemini-3.5-flash-lite');
  const [activeTool, setActiveTool] = useState<ActiveTool>('none');
  const [menuOpen, setMenuOpen] = useState(false);
  const [isTemporaryChat, setIsTemporaryChat] = useState(false);
  const [isCustomInstructionsOpen, setIsCustomInstructionsOpen] = useState(false);

  // Layout & modal state
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [isModelSelectorOpen, setIsModelSelectorOpen] = useState(false);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isSketchOpen, setIsSketchOpen] = useState(false);
  const [isRecentFilesOpen, setIsRecentFilesOpen] = useState(false);
  const [isProjectsOpen, setIsProjectsOpen] = useState(false);
  const [isApkModalOpen, setIsApkModalOpen] = useState(false);
  const [currentProject, setCurrentProject] = useState('Personal Workspace');
  const [activeToolModal, setActiveToolModal] = useState<
    'images' | 'library' | 'scheduled' | 'plugins' | 'codex' | 'more' | null
  >(null);

  // Cloud-synced conversation history store
  const [chatStore, setChatStore] = useState<Record<string, FullChatHistory>>({});
  const [activeChatTitle, setActiveChatTitle] = useState<string>('');
  const [activeChatId, setActiveChatId] = useState<string>('');
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState<boolean>(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const quotaBanner = gmpQuotaExceeded ? (
    <div
      role="alert"
      className="sticky top-0 z-[120] flex w-full items-center justify-center gap-2 border-b border-amber-500/35 bg-amber-500/15 px-4 py-2 text-[12.5px] font-medium text-amber-950 dark:text-amber-200 backdrop-blur-md"
    >
      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" strokeWidth={2} />
      <span>
        Google Maps Demo Key quota exceeded. To restore live map features, upgrade to your own API key in Google Cloud.{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-semibold hover:opacity-80"
        >
          Learn more
        </a>
      </span>
    </div>
  ) : null;

  // Gently follow streaming responses if user is already near the bottom
  const lastMsg = messages[messages.length - 1];
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || !lastMsg) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < 180 || lastMsg.sender === 'user') {
      el.scrollTop = el.scrollHeight;
    }
  }, [lastMsg?.id, lastMsg?.content, lastMsg?.thoughtProcess]);

  // Load authenticated user's conversations once after sign-in
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setChatStore({});
      setMessages([]);
      setActiveChatTitle('');
      setActiveChatId('');
      return;
    }

    let cancelled = false;
    loadUserConversations(user.uid)
      .then((records) => {
        if (!cancelled) {
          setChatStore(records);
        }
      })
      .catch((err) => {
        console.error('Failed to load conversations:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const currentModel = MODELS.find((m) => m.id === selectedModel) || MODELS[0];

  const handleSaveUserPrefs = (name: string, instructions: string, responsePref: string) => {
    savePreferences({
      displayName: name,
      customInstructions: instructions,
      responsePreference: responsePref,
    }).catch((err) => {
      console.error('Failed to save preferences:', err);
    });
  };

  const handleSendMessage = async (
    text: string,
    attachments: AttachmentFile[] = [],
    tool: ActiveTool = 'none'
  ) => {
    if ((!text.trim() && attachments.length === 0) || !user) return;

    const userMessage: ChatMessage = {
      id: makeSafeId('u'),
      sender: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      attachments,
      toolUsed: tool !== 'none' ? tool : undefined,
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);

    let targetTitle = activeChatTitle;
    let targetId = activeChatId;
    if (!targetTitle) {
      targetTitle = text.slice(0, 36).trim() || 'New conversation';
      targetId = makeSafeId('chat');
      setActiveChatTitle(targetTitle);
      setActiveChatId(targetId);
    } else if (!targetId) {
      targetId = chatStore[targetTitle]?.id || makeSafeId('chat');
      setActiveChatId(targetId);
    }

    const tempAsstId = makeSafeId('a');
    const placeholderMsg: ChatMessage = {
      id: tempAsstId,
      sender: 'assistant',
      content: '',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isStreaming: true,
      toolUsed: tool !== 'none' ? tool : undefined,
    };

    setMessages([...newMessages, placeholderMsg]);

    let finalAssistantMsg: ChatMessage;

    const streamPayload = {
      prompt: text,
      message: text,
      model: selectedModel,
      tool,
      ...(preferences.displayName.trim() ? { userName: preferences.displayName.trim() } : {}),
      ...(preferences.customInstructions.trim()
        ? { customInstructions: preferences.customInstructions.trim() }
        : {}),
      ...(preferences.responsePreference.trim()
        ? { responsePreference: preferences.responsePreference.trim() }
        : {}),
      attachments: attachments.map((a) => ({
        name: a.name,
        type: a.type,
        mimeType: a.mimeType || 'image/png',
        base64Data: a.base64Data || a.previewUrl,
      })),
      history: messages.slice(-8).map((m) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        content: m.content,
      })),
    };

    try {
      const data = await streamChatWithGlassReveal(streamPayload, {
        onMeta: (meta) => {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempAsstId
                ? {
                    ...msg,
                    protocol: meta.protocol || msg.protocol,
                    groundingSources: meta.groundingSources,
                    websiteAnalysis: meta.websiteAnalysis,
                  }
                : msg
            )
          );
        },
        onProgress: (state) => {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempAsstId
                ? {
                    ...msg,
                    content: state.content,
                    thoughtProcess: state.thoughtProcess || msg.thoughtProcess,
                    isThinkingStreaming: state.isThinkingStreaming,
                    isStreaming: true,
                  }
                : msg
            )
          );
        },
      });

      const finalContent =
        data.reply ||
        'Ready to help with equations, live web search, website analysis, and interactive tools.';

      finalAssistantMsg = {
        ...placeholderMsg,
        content: finalContent,
        isStreaming: false,
        isThinkingStreaming: false,
        groundingSources: data.groundingSources,
        generatedImage: data.generatedImage,
        thoughtProcess: data.thoughtProcess,
        websiteAnalysis: data.websiteAnalysis,
        protocol: data.protocol,
        responseId: data.responseId,
      };
    } catch {
      let fallbackContent = '';
      if (tool === 'web-search') {
        fallbackContent = `### Web search for "${text}"\n\nLive web lookup is temporarily unavailable. Please try again in a moment, or rephrase your query for a direct synthesis.`;
      } else {
        fallbackContent = `Unable to reach the assistant right now for **${text}**.\n\nPlease try again in a moment, or try another query.`;
      }

      finalAssistantMsg = {
        ...placeholderMsg,
        content: fallbackContent,
        isStreaming: false,
        isThinkingStreaming: false,
      };
    }

    const completedMessages = [...newMessages, finalAssistantMsg];
    setMessages((prev) =>
      prev.map((msg) => (msg.id === tempAsstId ? finalAssistantMsg : msg))
    );

    if (!isTemporaryChat) {
      const pinned = chatStore[targetTitle]?.pinned || false;
      setChatStore((prev) => ({
        ...prev,
        [targetTitle]: {
          id: targetId,
          title: targetTitle,
          category: 'Today',
          timestamp: 'Just now',
          pinned,
          messages: completedMessages,
        },
      }));
      persistConversation(user.uid, targetId, targetTitle, pinned, completedMessages).catch(
        (err) => console.error('Failed to persist conversation:', err)
      );
    }
  };

  const handleEditMessage = async (messageId: string, newText: string) => {
    if (!user) return;
    const msgIndex = messages.findIndex((m) => m.id === messageId);
    if (msgIndex === -1) return;

    const originalMsg = messages[msgIndex];
    const updatedUserMsg: ChatMessage = {
      ...originalMsg,
      id: makeSafeId('u'),
      content: newText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const historyPrior = messages.slice(0, msgIndex);
    const updatedMessages = [...historyPrior, updatedUserMsg];
    setMessages(updatedMessages);

    const tempAsstId = makeSafeId('a');
    const placeholderMsg: ChatMessage = {
      id: tempAsstId,
      sender: 'assistant',
      content: '',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isStreaming: true,
      toolUsed: originalMsg.toolUsed,
    };

    setMessages([...updatedMessages, placeholderMsg]);

    const targetTitle = activeChatTitle || newText.slice(0, 36).trim() || 'Conversation';
    const targetId = activeChatId || chatStore[targetTitle]?.id || makeSafeId('chat');
    if (!activeChatId) setActiveChatId(targetId);

    let finalAssistantMsg: ChatMessage;

    const editPayload = {
      prompt: newText,
      message: newText,
      model: selectedModel,
      tool: originalMsg.toolUsed || 'none',
      ...(preferences.displayName.trim() ? { userName: preferences.displayName.trim() } : {}),
      ...(preferences.customInstructions.trim()
        ? { customInstructions: preferences.customInstructions.trim() }
        : {}),
      ...(preferences.responsePreference.trim()
        ? { responsePreference: preferences.responsePreference.trim() }
        : {}),
      attachments: (originalMsg.attachments || []).map((a) => ({
        name: a.name,
        type: a.type,
        mimeType: a.mimeType || 'image/png',
        base64Data: a.base64Data || a.previewUrl,
      })),
      history: historyPrior.slice(-8).map((m) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        content: m.content,
      })),
    };

    try {
      const data = await streamChatWithGlassReveal(editPayload, {
        onMeta: (meta) => {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempAsstId
                ? {
                    ...msg,
                    protocol: meta.protocol || msg.protocol,
                    groundingSources: meta.groundingSources,
                    websiteAnalysis: meta.websiteAnalysis,
                  }
                : msg
            )
          );
        },
        onProgress: (state) => {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempAsstId
                ? {
                    ...msg,
                    content: state.content,
                    thoughtProcess: state.thoughtProcess || msg.thoughtProcess,
                    isThinkingStreaming: state.isThinkingStreaming,
                    isStreaming: true,
                  }
                : msg
            )
          );
        },
      });

      finalAssistantMsg = {
        ...placeholderMsg,
        content:
          data.reply || 'Updated response is ready. Let me know if you want to refine anything.',
        isStreaming: false,
        isThinkingStreaming: false,
        groundingSources: data.groundingSources,
        generatedImage: data.generatedImage,
        thoughtProcess: data.thoughtProcess,
        websiteAnalysis: data.websiteAnalysis,
      };
    } catch {
      finalAssistantMsg = {
        ...placeholderMsg,
        content: `Unable to refresh the response for **"${newText}"** right now. Please try sending again in a moment.`,
        isStreaming: false,
        isThinkingStreaming: false,
      };
    }

    const completedMessages = [...updatedMessages, finalAssistantMsg];
    setMessages((prev) =>
      prev.map((msg) => (msg.id === tempAsstId ? finalAssistantMsg : msg))
    );

    if (!isTemporaryChat && targetTitle) {
      const pinned = chatStore[targetTitle]?.pinned || false;
      setChatStore((prev) => ({
        ...prev,
        [targetTitle]: {
          id: targetId,
          title: targetTitle,
          category: 'Today',
          timestamp: 'Just now',
          pinned,
          messages: completedMessages,
        },
      }));
      persistConversation(user.uid, targetId, targetTitle, pinned, completedMessages).catch(
        (err) => console.error('Failed to persist edited conversation:', err)
      );
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setActiveChatTitle('');
    setActiveChatId('');
    setActiveTool('none');
    setMenuOpen(false);
  };

  const handleSelectRecentChat = async (title: string) => {
    setActiveChatTitle(title);
    const existing = chatStore[title];
    if (!existing) {
      setMessages([]);
      setActiveChatId('');
      return;
    }
    setActiveChatId(existing.id);

    if (existing.messages.length > 0) {
      setMessages(existing.messages);
    } else if (user) {
      setMessages([]);
      try {
        const fetched = await loadConversationMessages(user.uid, existing.id);
        setMessages(fetched);
        setChatStore((prev) =>
          prev[title] ? { ...prev, [title]: { ...prev[title], messages: fetched } } : prev
        );
      } catch (err) {
        console.error('Failed to load conversation messages:', err);
      }
    }
  };

  const handleRenameChat = (oldTitle: string, newTitle: string) => {
    const existing = chatStore[oldTitle];
    if (!existing || !user) return;
    setChatStore((prev) => {
      const copy = { ...prev };
      delete copy[oldTitle];
      copy[newTitle] = { ...existing, title: newTitle };
      return copy;
    });
    if (activeChatTitle === oldTitle) {
      setActiveChatTitle(newTitle);
    }
    renameUserConversation(user.uid, existing.id, newTitle).catch((err) =>
      console.error('Failed to rename conversation:', err)
    );
  };

  const handleDeleteChat = (title: string) => {
    const existing = chatStore[title];
    if (!existing || !user) return;
    setChatStore((prev) => {
      const copy = { ...prev };
      delete copy[title];
      return copy;
    });
    if (activeChatTitle === title) {
      handleNewChat();
    }
    deleteUserConversation(user.uid, existing.id).catch((err) =>
      console.error('Failed to delete conversation:', err)
    );
  };

  const handleTogglePinChat = (title: string) => {
    const existing = chatStore[title];
    if (!existing || !user) return;
    const nextPinned = !existing.pinned;
    setChatStore((prev) => ({
      ...prev,
      [title]: {
        ...prev[title],
        pinned: nextPinned,
      },
    }));
    togglePinUserConversation(user.uid, existing.id, nextPinned).catch((err) =>
      console.error('Failed to toggle pin:', err)
    );
  };

  const handleClearAllChats = () => {
    if (!user) return;
    const entries = Object.values(chatStore) as FullChatHistory[];
    setChatStore({});
    handleNewChat();
    Promise.all(entries.map((c) => deleteUserConversation(user.uid, c.id))).catch((err) =>
      console.error('Failed to clear conversations:', err)
    );
  };

  const handleLoadSampleChat = () => {
    setChatStore((prev) => ({
      ...prev,
      [SAMPLE_STARTER_CONVERSATION.title]: SAMPLE_STARTER_CONVERSATION,
    }));
    setActiveChatTitle(SAMPLE_STARTER_CONVERSATION.title);
    setActiveChatId(SAMPLE_STARTER_CONVERSATION.id);
    setMessages(SAMPLE_STARTER_CONVERSATION.messages);
  };

  const handleAttachFile = (file: AttachmentFile) => {
    handleSendMessage(`Attached ${file.name}`, [file], 'none');
  };

  // Auth loading state
  if (!authReady) {
    return (
      <div className="relative min-h-screen bg-[#F4F6FA] dark:bg-[#06080D] text-[#0F172A] dark:text-[#F1F5FC] flex flex-col">
        {quotaBanner}
        <div className="cortex-ambient-mesh" aria-hidden="true">
          <div className="cortex-orb-1" />
          <div className="cortex-orb-2" />
        </div>
        <div className="relative z-10 flex-1 flex items-center justify-center gap-2.5 text-slate-600 dark:text-[#94A3B8]">
          <BrandMark size={22} className="text-[#0284C7] dark:text-[#38BDF8]" />
          <span className="font-display text-[18px] font-normal tracking-[-0.02em] text-[#0F172A] dark:text-[#F1F5FC]">
            Cortex Chats
          </span>
        </div>
      </div>
    );
  }

  // Signed-out Landing Page
  if (!user) {
    return (
      <div className="min-h-screen flex flex-col">
        {quotaBanner}
        <div className="flex-1">
          <LandingPage
            onSignIn={signInWithGoogle}
            isSigningIn={isSigningIn}
            authError={authError}
            onDismissError={clearAuthError}
          />
        </div>
      </div>
    );
  }

  // Authenticated Workspace
  return (
    <div className="relative flex flex-col h-screen overflow-hidden bg-[#F4F6FA] dark:bg-[#06080D] text-[#0F172A] dark:text-[#F1F5FC] font-sans selection:bg-[#38BDF8]/25 antialiased">
      {quotaBanner}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
      {/* Ambient liquid-glass atmosphere behind workspace */}
      <div className="cortex-ambient-mesh" aria-hidden="true">
        <div className="cortex-orb-1" />
        <div className="cortex-orb-2" />
      </div>
      <div
        className="cortex-grid fixed inset-0 pointer-events-none z-0 opacity-45"
        aria-hidden="true"
      />

      {/* Persistent Desktop Workspace Rail / Mobile Drawer */}
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onSelectChat={handleSelectRecentChat}
        onNewChat={handleNewChat}
        onOpenProjects={() => setIsProjectsOpen(true)}
        onOpenToolModal={(tool) => setActiveToolModal(tool)}
        onRenameChat={handleRenameChat}
        onDeleteChat={handleDeleteChat}
        onTogglePinChat={handleTogglePinChat}
        onClearAllChats={handleClearAllChats}
        onLoadSampleChat={handleLoadSampleChat}
        activeChatTitle={activeChatTitle}
        chatStore={chatStore}
        onOpenCustomInstructions={() => setIsCustomInstructionsOpen(true)}
        onOpenApkModal={() => setIsApkModalOpen(true)}
        userEmail={user.email}
        userPhoto={user.photoURL}
        userLabel={preferences.displayName || user.displayName || user.email}
        onSignOut={signOut}
      />

      {/* Main Column */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0 h-[100dvh] overflow-hidden">
        <Header
          onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
          isSidebarCollapsed={!isSidebarOpen}
          onOpenModelSelector={() => setIsModelSelectorOpen(true)}
          onNewChat={handleNewChat}
          currentModelName={currentModel.name}
          activeChatTitle={activeChatTitle}
          hasMessages={messages.length > 0}
          isTemporaryChat={isTemporaryChat}
        />

        <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {messages.length === 0 ? (
            /* Clean, Calm Agentic Home View inside Workspace */
            <div className="flex-1 flex flex-col items-center justify-start sm:justify-center px-3.5 sm:px-6 pt-8 pb-8 sm:py-14 overflow-y-auto overflow-x-hidden">
              <div className="w-full max-w-[740px] flex flex-col items-center">
                <motion.h1
                  id="hero-greeting"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                  className="font-display text-[28px] sm:text-[42px] md:text-[46px] font-medium tracking-[-0.03em] leading-[1.14] text-[#0F172A] dark:text-[#F1F5FC] text-center text-balance mb-5 sm:mb-8 px-1 select-none"
                >
                  What should we solve next?
                </motion.h1>

                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05, duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full"
                >
                  <ChatInput
                    variant="hero"
                    onSendMessage={handleSendMessage}
                    onOpenVoiceMode={() => setIsVoiceModalOpen(true)}
                    onOpenRecentFiles={() => setIsRecentFilesOpen(true)}
                    onOpenProjects={() => setIsProjectsOpen(true)}
                    onOpenSketchModal={() => setIsSketchOpen(true)}
                    activeTool={activeTool}
                    setActiveTool={setActiveTool}
                    menuOpen={menuOpen}
                    setMenuOpen={setMenuOpen}
                  />
                </motion.div>

                {/* Crisp 2x2 Capability Grid (compact 2-column on mobile so everything fits cleanly) */}
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12, duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full max-w-[704px] mt-5 sm:mt-9 grid grid-cols-2 gap-2.5 sm:gap-3.5"
                >
                  {CAPABILITIES.map((cap) => {
                    const Icon = cap.icon;
                    return (
                      <button
                        key={cap.title}
                        type="button"
                        onClick={() => handleSendMessage(cap.prompt, [], cap.tool)}
                        className="group text-left p-3.5 sm:p-4.5 rounded-2xl border border-slate-200/85 dark:border-white/[0.09] bg-white/85 dark:bg-white/[0.04] hover:bg-white dark:hover:bg-white/[0.07] hover:border-slate-300 dark:hover:border-white/[0.16] shadow-[0_2px_10px_-6px_rgba(15,23,42,0.12)] transition-all duration-150 hover:-translate-y-0.5 cursor-pointer flex flex-col gap-2 min-h-[104px] sm:min-h-0"
                      >
                        <div className="flex items-center justify-between gap-2 w-full">
                          <Icon className="w-[17px] h-[17px] text-[#0284C7] dark:text-[#38BDF8] stroke-[1.7] shrink-0" />
                          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 dark:text-[#64748B] opacity-0 group-hover:opacity-100 group-hover:text-[#0284C7] dark:group-hover:text-[#38BDF8] transition-all shrink-0" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="font-display text-[13.5px] sm:text-[15px] font-medium text-[#0F172A] dark:text-[#F1F5FC] tracking-[-0.01em] leading-snug">
                            {cap.title}
                          </div>
                          <p className="text-[11.5px] sm:text-[13px] font-normal text-slate-500 dark:text-[#94A3B8] leading-snug line-clamp-2">
                            {cap.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </motion.div>
              </div>
            </div>
          ) : (
            /* Active Conversation View */
            <div className="flex-1 flex flex-col min-h-0">
              <div ref={scrollContainerRef} className="flex-1 overflow-y-auto overflow-x-hidden scroll-smooth">
                <ChatMessageList
                  messages={messages}
                  onRegenerate={() => {
                    const lastUserMsg = [...messages].reverse().find((m) => m.sender === 'user');
                    if (lastUserMsg) {
                      handleSendMessage(
                        lastUserMsg.content,
                        lastUserMsg.attachments,
                        lastUserMsg.toolUsed || 'none'
                      );
                    }
                  }}
                  onEditMessage={handleEditMessage}
                  onSendPrompt={(prompt) => handleSendMessage(prompt, [], 'none')}
                />
              </div>

              <div className="w-full px-3 sm:px-5 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-4 bg-white/80 dark:bg-[#06080D]/75 backdrop-blur-2xl border-t border-slate-200/80 dark:border-white/[0.08] shrink-0">
                <ChatInput
                  variant="dock"
                  onSendMessage={handleSendMessage}
                  onOpenVoiceMode={() => setIsVoiceModalOpen(true)}
                  onOpenRecentFiles={() => setIsRecentFilesOpen(true)}
                  onOpenProjects={() => setIsProjectsOpen(true)}
                  onOpenSketchModal={() => setIsSketchOpen(true)}
                  activeTool={activeTool}
                  setActiveTool={setActiveTool}
                  menuOpen={menuOpen}
                  setMenuOpen={setMenuOpen}
                />
                <div className="text-center text-[11.5px] font-light text-slate-500 dark:text-[#64748B] mt-2 select-none">
                  Cortex Chats can make mistakes. Verify important details.
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Mode Selector Popover */}
      <ModelSelectorModal
        isOpen={isModelSelectorOpen}
        onClose={() => setIsModelSelectorOpen(false)}
        selectedModel={selectedModel}
        onSelectModel={setSelectedModel}
        isTemporaryChat={isTemporaryChat}
        onToggleTemporaryChat={() => setIsTemporaryChat(!isTemporaryChat)}
      />

      {/* Voice Mode */}
      <VoiceModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        onOpenSidebar={() => setIsSidebarOpen(true)}
        onSendTextMessage={(text) => handleSendMessage(text, [], 'none')}
        selectedModelName={currentModel.name}
      />

      {/* Sketchpad Modal */}
      <SketchModal
        isOpen={isSketchOpen}
        onClose={() => setIsSketchOpen(false)}
        onAttachSketch={handleAttachFile}
      />

      {/* Recent Files Modal */}
      <RecentFilesModal
        isOpen={isRecentFilesOpen}
        onClose={() => setIsRecentFilesOpen(false)}
        onSelectRecentFile={handleAttachFile}
      />

      {/* Projects Modal */}
      <ProjectsModal
        isOpen={isProjectsOpen}
        onClose={() => setIsProjectsOpen(false)}
        currentProject={currentProject}
        onSelectProject={setCurrentProject}
      />

      {/* Workspace Tools Modal */}
      <ToolsModal
        isOpen={Boolean(activeToolModal)}
        onClose={() => setActiveToolModal(null)}
        toolType={activeToolModal || 'images'}
        onPromptImage={(prompt) => {
          handleSendMessage(`Generate image: ${prompt}`, [], 'create-image');
        }}
        onInsertAttachment={handleAttachFile}
        onSendMessage={(text) => handleSendMessage(text, [], 'none')}
        onClearAllChats={handleClearAllChats}
      />

      {/* Preferences Modal (accessible only from sidebar footer) */}
      <CustomInstructionsModal
        isOpen={isCustomInstructionsOpen}
        onClose={() => setIsCustomInstructionsOpen(false)}
        userName={preferences.displayName}
        customInstructions={preferences.customInstructions}
        responsePreference={preferences.responsePreference}
        onSave={handleSaveUserPrefs}
      />

      {/* Android Packages Modal (accessible only from sidebar footer) */}
      <ApkDownloadModal
        isOpen={isApkModalOpen}
        onClose={() => setIsApkModalOpen(false)}
      />
      </div>
    </div>
  );
}

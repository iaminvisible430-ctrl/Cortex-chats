import React, { useState } from 'react';
import {
  Search,
  X,
  SquarePen,
  Library,
  Clock,
  FolderClosed,
  Images,
  Pencil,
  Trash2,
  Pin,
  PinOff,
  Check,
  PanelLeftClose,
  SlidersHorizontal,
  Smartphone,
  Code2,
  LogOut,
  Sun,
  Moon,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { BrandMark } from './BrandMark';
import { useTheme } from '../contexts/ThemeContext';
import { FullChatHistory } from '../data/chatHistories';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectChat: (title: string) => void;
  onNewChat: () => void;
  onOpenProjects: () => void;
  onOpenToolModal: (tool: 'images' | 'library' | 'scheduled' | 'plugins' | 'codex' | 'more') => void;
  onRenameChat?: (oldTitle: string, newTitle: string) => void;
  onDeleteChat?: (title: string) => void;
  onTogglePinChat?: (title: string) => void;
  onClearAllChats?: () => void;
  onLoadSampleChat?: () => void;
  activeChatTitle?: string;
  chatStore?: Record<string, FullChatHistory>;
  onOpenCustomInstructions?: () => void;
  onOpenApkModal?: () => void;
  userEmail?: string | null;
  userPhoto?: string | null;
  userLabel?: string | null;
  onSignOut?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  onSelectChat,
  onNewChat,
  onOpenProjects,
  onOpenToolModal,
  onRenameChat,
  onDeleteChat,
  onTogglePinChat,
  activeChatTitle = '',
  chatStore = {},
  onOpenCustomInstructions,
  onOpenApkModal,
  userEmail,
  userPhoto,
  userLabel,
  onSignOut,
}) => {
  const { theme, toggleTheme } = useTheme();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingTitleKey, setEditingTitleKey] = useState<string | null>(null);
  const [editingTitleVal, setEditingTitleVal] = useState('');

  const allChats: FullChatHistory[] = Object.values(chatStore) as FullChatHistory[];
  const filteredChats = allChats.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const pinnedChats = filteredChats.filter((c) => c.pinned);
  const recentChats = filteredChats.filter((c) => !c.pinned);

  const startRename = (title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingTitleKey(title);
    setEditingTitleVal(title);
  };

  const confirmRename = (oldTitle: string, e?: React.FormEvent | React.MouseEvent) => {
    if (e) e.stopPropagation();
    const trimmed = editingTitleVal.trim();
    if (trimmed && trimmed !== oldTitle && onRenameChat) {
      onRenameChat(oldTitle, trimmed);
    }
    setEditingTitleKey(null);
  };

  const handleChatSelect = (title: string) => {
    onSelectChat(title);
    if (window.innerWidth < 1024) onClose();
  };

  const handleNavAction = (cb: () => void) => {
    cb();
    if (window.innerWidth < 1024) onClose();
  };

  const railContent = (
    <div className="liquid-glass-rail w-[264px] h-full flex flex-col justify-between select-none">
      {/* Top Identity & Actions */}
      <div className="px-3.5 pt-3.5 pb-2 shrink-0">
        <div className="flex items-center justify-between px-1 mb-4">
          <button
            type="button"
            onClick={() => handleNavAction(onNewChat)}
            className="flex items-center gap-2 text-[#0F172A] dark:text-[#F1F5FC] hover:opacity-80 transition-opacity cursor-pointer"
          >
            <BrandMark size={20} className="text-[#0284C7] dark:text-[#38BDF8]" />
            <span className="font-display text-[17px] font-normal tracking-[-0.02em]">
              Cortex Chats
            </span>
          </button>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => {
                setSearchOpen((prev) => !prev);
                if (searchOpen) setSearchQuery('');
              }}
              className="p-1.5 rounded-lg text-slate-500 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
              aria-label="Search conversations"
              title="Search"
            >
              <Search className="w-[15px] h-[15px] stroke-[1.7]" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="w-[16px] h-[16px] stroke-[1.7] hidden lg:block" />
              <X className="w-[16px] h-[16px] stroke-[1.7] lg:hidden" />
            </button>
          </div>
        </div>

        {/* New Conversation Button */}
        <button
          id="sidebar-new-chat-btn"
          type="button"
          onClick={() => handleNavAction(onNewChat)}
          className="cortex-sheen w-full flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/80 hover:bg-white dark:bg-white/[0.06] dark:hover:bg-white/[0.11] border border-black/[0.07] dark:border-white/[0.11] text-[#0F172A] dark:text-[#F1F5FC] text-[13.5px] font-normal transition-all cursor-pointer shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
        >
          <SquarePen className="w-[15px] h-[15px] text-slate-500 dark:text-[#38BDF8] stroke-[1.7]" />
          <span>New conversation</span>
        </button>

        {/* Search Input */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14 }}
              className="mt-2.5"
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter history..."
                autoFocus
                className="w-full px-3 py-1.5 bg-white/85 dark:bg-white/[0.05] border border-black/[0.08] dark:border-white/[0.12] focus:border-[#0284C7] dark:focus:border-[#38BDF8] rounded-lg text-[13px] text-[#0F172A] dark:text-[#F1F5FC] placeholder:text-slate-400 dark:placeholder:text-[#64748B] outline-none transition-colors"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Scrollable Middle: Workspace Nav + History */}
      <div className="flex-1 overflow-y-auto px-2.5 py-2 space-y-5">
        {/* Quiet Workspace Links */}
        <nav className="space-y-0.5" aria-label="Workspace">
          {[
            { id: 'sidebar-tool-library', label: 'Library', icon: Library, action: () => onOpenToolModal('library') },
            { id: 'sidebar-tool-projects', label: 'Projects', icon: FolderClosed, action: onOpenProjects },
            { id: 'sidebar-tool-images', label: 'Visuals', icon: Images, action: () => onOpenToolModal('images') },
            { id: 'sidebar-tool-codex', label: 'Code snippets', icon: Code2, action: () => onOpenToolModal('codex') },
            { id: 'sidebar-tool-scheduled', label: 'Scheduled', icon: Clock, action: () => onOpenToolModal('scheduled') },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                id={item.id}
                type="button"
                onClick={() => handleNavAction(item.action)}
                className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13.5px] font-normal text-slate-700 dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
              >
                <Icon className="w-[15px] h-[15px] text-slate-500 dark:text-[#94A3B8] stroke-[1.6] shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Pinned Conversations */}
        {pinnedChats.length > 0 && (
          <div>
            <div className="px-2.5 mb-1.5 text-[11.5px] font-medium text-slate-500 dark:text-[#64748B]">
              Pinned
            </div>
            <div className="space-y-0.5">
              {pinnedChats.map((chat) => (
                <div
                  key={chat.title}
                  onClick={() => handleChatSelect(chat.title)}
                  className={`group flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-lg text-[13px] cursor-pointer transition-colors ${
                    activeChatTitle === chat.title
                      ? 'bg-black/[0.07] dark:bg-white/[0.1] text-[#0F172A] dark:text-[#F1F5FC] font-medium'
                      : 'text-slate-700 dark:text-[#CBD5E1] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="truncate">{chat.title}</span>
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    {onTogglePinChat && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onTogglePinChat(chat.title);
                        }}
                        className="p-1 text-slate-500 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] cursor-pointer"
                        title="Unpin"
                      >
                        <PinOff className="w-3 h-3" />
                      </button>
                    )}
                    {onDeleteChat && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteChat(chat.title);
                        }}
                        className="p-1 text-slate-500 dark:text-[#94A3B8] hover:text-red-500 dark:hover:text-red-400 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Conversations */}
        <div>
          <div className="px-2.5 mb-1.5 text-[11.5px] font-medium text-slate-500 dark:text-[#64748B]">
            Recent
          </div>
          {recentChats.length === 0 ? (
            <p className="px-2.5 py-2 text-[12.5px] text-slate-400 dark:text-[#64748B] font-light">
              No conversations yet.
            </p>
          ) : (
            <div className="space-y-0.5">
              {recentChats.map((chat) => {
                const isEditing = editingTitleKey === chat.title;
                const isActive = activeChatTitle === chat.title;
                return (
                  <div
                    key={chat.title}
                    onClick={() => !isEditing && handleChatSelect(chat.title)}
                    className={`group flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-lg text-[13px] cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-black/[0.07] dark:bg-white/[0.1] text-[#0F172A] dark:text-[#F1F5FC] font-medium'
                        : 'text-slate-700 dark:text-[#CBD5E1] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          confirmRename(chat.title);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-1 w-full"
                      >
                        <input
                          type="text"
                          value={editingTitleVal}
                          onChange={(e) => setEditingTitleVal(e.target.value)}
                          autoFocus
                          className="w-full px-1.5 py-0.5 text-[12.5px] bg-white dark:bg-[#0C1018] border border-[#0284C7] dark:border-[#38BDF8] rounded outline-none text-[#0F172A] dark:text-[#F1F5FC]"
                        />
                        <button
                          type="submit"
                          className="p-1 text-[#0284C7] dark:text-[#38BDF8] cursor-pointer"
                          title="Save"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    ) : (
                      <>
                        <span className="truncate">{chat.title}</span>
                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                          {onTogglePinChat && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onTogglePinChat(chat.title);
                              }}
                              className="p-1 text-slate-500 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] cursor-pointer"
                              title="Pin"
                            >
                              <Pin className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => startRename(chat.title, e)}
                            className="p-1 text-slate-500 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] cursor-pointer"
                            title="Rename"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          {onDeleteChat && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteChat(chat.title);
                              }}
                              className="p-1 text-slate-500 dark:text-[#94A3B8] hover:text-red-500 dark:hover:text-red-400 cursor-pointer"
                              title="Delete"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Quiet Footer Utilities (Theme, Preferences, Android App, Account) */}
      <div className="px-2.5 py-2.5 border-t border-black/[0.06] dark:border-white/[0.07] shrink-0 space-y-0.5">
        <button
          id="sidebar-theme-toggle"
          type="button"
          onClick={toggleTheme}
          className="w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] font-normal text-slate-600 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            {theme === 'dark' ? (
              <Sun className="w-[14px] h-[14px] stroke-[1.6]" />
            ) : (
              <Moon className="w-[14px] h-[14px] stroke-[1.6]" />
            )}
            <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </span>
        </button>

        {onOpenCustomInstructions && (
          <button
            type="button"
            onClick={() => handleNavAction(onOpenCustomInstructions)}
            className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] font-normal text-slate-600 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-[14px] h-[14px] stroke-[1.6]" />
            <span>Preferences</span>
          </button>
        )}
        {onOpenApkModal && (
          <button
            type="button"
            id="sidebar-tool-apk"
            onClick={() => handleNavAction(onOpenApkModal)}
            className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] font-normal text-slate-600 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
          >
            <Smartphone className="w-[14px] h-[14px] stroke-[1.6]" />
            <span>Android app</span>
          </button>
        )}

        {(userEmail || userLabel || onSignOut) && (
          <div className="mt-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between gap-2 px-2 py-1">
            <div className="flex items-center gap-2 min-w-0">
              {userPhoto ? (
                <img
                  src={userPhoto}
                  alt={userLabel || 'Account'}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full object-cover border border-black/[0.08] dark:border-white/[0.14] shrink-0"
                />
              ) : (
                <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-white/[0.12] text-slate-700 dark:text-[#F1F5FC] text-[11px] font-medium flex items-center justify-center shrink-0">
                  {(userLabel || userEmail || 'U').slice(0, 1).toUpperCase()}
                </div>
              )}
              <span className="text-[12.5px] text-slate-700 dark:text-[#CBD5E1] truncate">
                {userLabel || userEmail}
              </span>
            </div>
            {onSignOut && (
              <button
                id="sidebar-signout-btn"
                type="button"
                onClick={onSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="p-1.5 rounded-lg text-slate-500 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-[14px] h-[14px] stroke-[1.7]" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Persistent Desktop Workspace Rail */}
      {isOpen && (
        <aside id="workspace-sidebar-desktop" className="hidden lg:block h-screen sticky top-0 shrink-0 z-20">
          {railContent}
        </aside>
      )}

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={onClose}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            />
            <motion.aside
              id="workspace-sidebar-mobile"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 h-full shadow-2xl"
            >
              {railContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

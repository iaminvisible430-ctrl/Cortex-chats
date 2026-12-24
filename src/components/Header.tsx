import React from 'react';
import { ChevronDown, Moon, PanelLeft, SquarePen, Sun } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface HeaderProps {
  onToggleSidebar: () => void;
  isSidebarCollapsed: boolean;
  onOpenModelSelector: () => void;
  onNewChat: () => void;
  currentModelName: string;
  activeChatTitle?: string;
  hasMessages: boolean;
  isTemporaryChat?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onToggleSidebar,
  isSidebarCollapsed,
  onOpenModelSelector,
  onNewChat,
  currentModelName,
  activeChatTitle,
  hasMessages,
  isTemporaryChat = false,
}) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="w-full h-[52px] sm:h-14 flex items-center justify-between gap-2 sm:gap-4 px-2.5 sm:px-5 sticky top-0 z-20 bg-white/85 dark:bg-[#06080D]/75 backdrop-blur-2xl border-b border-slate-200/80 dark:border-white/[0.08] select-none shrink-0">
      {/* Left Zone: Rail toggle + clean mode dropdown */}
      <div className="flex items-center gap-1 sm:gap-2 min-w-0 shrink-0">
        <button
          id="menu-toggle-button"
          type="button"
          onClick={onToggleSidebar}
          className={`w-10 h-10 sm:w-9 sm:h-9 items-center justify-center rounded-xl text-slate-600 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] hover:bg-slate-100 dark:hover:bg-white/[0.07] transition-colors cursor-pointer shrink-0 ${
            isSidebarCollapsed ? 'flex' : 'flex lg:hidden'
          }`}
          aria-label="Toggle sidebar"
          title="Toggle sidebar"
        >
          <PanelLeft className="w-[18px] h-[18px] stroke-[1.7]" />
        </button>

        <button
          id="model-selector-button"
          type="button"
          onClick={onOpenModelSelector}
          className="flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-2.5 rounded-xl text-[#0F172A] dark:text-[#F1F5FC] hover:bg-slate-100 dark:hover:bg-white/[0.07] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="font-display text-[15px] font-medium tracking-[-0.015em]">
            {currentModelName}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-[#94A3B8] stroke-[1.9]" />
        </button>
      </div>

      {/* Center Zone: Quiet conversation title only when active */}
      <div className="hidden md:flex items-center justify-center min-w-0 flex-1 px-4">
        {hasMessages && activeChatTitle && (
          <div className="flex items-center gap-2 text-[13px] font-medium text-slate-600 dark:text-[#94A3B8] truncate max-w-md">
            <span className="truncate">{activeChatTitle}</span>
            {isTemporaryChat && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#0284C7] dark:text-[#38BDF8] whitespace-nowrap shrink-0">
                  Temporary
                </span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Right Zone: Theme toggle + New chat */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          className="w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center rounded-xl text-slate-600 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] hover:bg-slate-100 dark:hover:bg-white/[0.07] transition-colors cursor-pointer shrink-0"
        >
          {theme === 'dark' ? (
            <Sun className="w-[17px] h-[17px] stroke-[1.7]" />
          ) : (
            <Moon className="w-[17px] h-[17px] stroke-[1.7]" />
          )}
        </button>
        {hasMessages && (
          <button
            id="new-chat-button"
            type="button"
            onClick={onNewChat}
            className="flex items-center justify-center gap-1.5 min-w-[40px] h-10 sm:h-9 px-2.5 sm:px-3 rounded-xl text-[13px] font-medium text-slate-700 dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5FC] hover:bg-slate-100 dark:hover:bg-white/[0.07] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            aria-label="New chat"
          >
            <SquarePen className="w-[16px] h-[16px] stroke-[1.7]" />
            <span className="hidden sm:inline">New chat</span>
          </button>
        )}
      </div>
    </header>
  );
};

import React, { useEffect, useRef } from 'react';
import {
  Paperclip,
  FileText,
  Globe,
  Folder,
  Pencil,
  Brain,
  Image as ImageIcon,
  Check,
  Compass,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ActiveTool } from '../types';

interface ActionMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTool: (tool: ActiveTool) => void;
  onAddFilesClick: () => void;
  onOpenRecentFiles: () => void;
  onOpenProjects: () => void;
  onOpenSketchModal: () => void;
  activeTool: ActiveTool;
}

export const ActionMenu: React.FC<ActionMenuProps> = ({
  isOpen,
  onClose,
  onSelectTool,
  onAddFilesClick,
  onOpenRecentFiles,
  onOpenProjects,
  onOpenSketchModal,
  activeTool,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const items: Array<{
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    onClick: () => void;
    active?: boolean;
    dividerBefore?: boolean;
  }> = [
    {
      id: 'menu-action-add-files',
      label: 'Upload files',
      icon: Paperclip,
      onClick: () => {
        onAddFilesClick();
        onClose();
      },
    },
    {
      id: 'menu-action-recent-files',
      label: 'Recent files',
      icon: FileText,
      onClick: () => {
        onOpenRecentFiles();
        onClose();
      },
    },
    {
      id: 'menu-action-sketch',
      label: 'Sketchpad',
      icon: Pencil,
      onClick: () => {
        onOpenSketchModal();
        onClose();
      },
    },
    {
      id: 'menu-action-web-search',
      label: 'Web Search',
      icon: Globe,
      active: activeTool === 'web-search',
      dividerBefore: true,
      onClick: () => {
        onSelectTool(activeTool === 'web-search' ? 'none' : 'web-search');
        onClose();
      },
    },
    {
      id: 'menu-action-thinking',
      label: 'Deep Reasoning',
      icon: Brain,
      active: activeTool === 'thinking',
      onClick: () => {
        onSelectTool(activeTool === 'thinking' ? 'none' : 'thinking');
        onClose();
      },
    },
    {
      id: 'menu-action-website-analysis',
      label: 'Website Analysis',
      icon: Compass,
      active: activeTool === 'website-analysis',
      onClick: () => {
        onSelectTool(activeTool === 'website-analysis' ? 'none' : 'website-analysis');
        onClose();
      },
    },
    {
      id: 'menu-action-create-image',
      label: 'Create Image',
      icon: ImageIcon,
      active: activeTool === 'create-image',
      onClick: () => {
        onSelectTool(activeTool === 'create-image' ? 'none' : 'create-image');
        onClose();
      },
    },
    {
      id: 'menu-action-projects',
      label: 'Projects',
      icon: Folder,
      dividerBefore: true,
      onClick: () => {
        onOpenProjects();
        onClose();
      },
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-30 sm:hidden" onClick={onClose} />

          <motion.div
            ref={menuRef}
            id="action-menu-popover"
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="liquid-glass absolute left-0 bottom-[calc(100%+12px)] z-40 w-[232px] max-w-[calc(100vw-32px)] max-h-[min(420px,calc(100dvh-140px))] overflow-y-auto rounded-xl p-1.5 text-[13.5px] text-[#0F172A] dark:text-[#F1F5FC]"
          >
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <React.Fragment key={item.id}>
                  {item.dividerBefore && (
                    <div className="h-px bg-black/[0.06] dark:bg-white/[0.08] my-1 mx-2" />
                  )}
                  <button
                    id={item.id}
                    type="button"
                    onClick={item.onClick}
                    className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                      item.active
                        ? 'bg-[#0284C7]/12 dark:bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#38BDF8] font-medium'
                        : 'hover:bg-black/[0.05] dark:hover:bg-white/[0.07] text-slate-700 dark:text-[#CBD5E1]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 stroke-[1.6] shrink-0 opacity-85" />
                      <span className="truncate">{item.label}</span>
                    </div>
                    {item.active && <Check className="w-3.5 h-3.5 stroke-[2] shrink-0" />}
                  </button>
                </React.Fragment>
              );
            })}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

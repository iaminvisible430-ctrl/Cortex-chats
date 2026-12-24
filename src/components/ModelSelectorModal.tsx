import React from 'react';
import { Check, Sparkles, Zap, Brain, Cpu, ShieldAlert } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { MODELS } from '../data/models';

interface ModelSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedModel: string;
  onSelectModel: (modelId: string) => void;
  isTemporaryChat: boolean;
  onToggleTemporaryChat: () => void;
}

export const modelsList = MODELS;

export const ModelSelectorModal: React.FC<ModelSelectorModalProps> = ({
  isOpen,
  onClose,
  selectedModel,
  onSelectModel,
  isTemporaryChat,
  onToggleTemporaryChat,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-start pt-14 pl-3 sm:pl-6 lg:pl-[284px] pr-3">
          <div className="fixed inset-0" onClick={onClose} />

          <motion.div
            id="model-selector-popover"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="liquid-glass relative z-10 w-full max-w-[300px] rounded-2xl p-1.5 text-[#0F172A] dark:text-[#F1F5FC]"
          >
            <div className="space-y-0.5">
              {MODELS.map((model) => {
                const isSelected = selectedModel === model.id;
                return (
                  <button
                    key={model.id}
                    type="button"
                    onClick={() => {
                      onSelectModel(model.id);
                      onClose();
                    }}
                    className={`w-full flex items-start justify-between gap-2.5 p-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-black/[0.06] dark:bg-white/[0.09]'
                        : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="mt-0.5 text-slate-600 dark:text-[#38BDF8] shrink-0">
                        {model.iconName === 'Sparkles' && <Sparkles className="w-4 h-4 stroke-[1.6]" />}
                        {model.iconName === 'Zap' && <Zap className="w-4 h-4 stroke-[1.6]" />}
                        {model.iconName === 'Brain' && <Brain className="w-4 h-4 stroke-[1.6]" />}
                        {model.iconName === 'Cpu' && <Cpu className="w-4 h-4 stroke-[1.6]" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-medium text-[#0F172A] dark:text-[#F1F5FC]">
                          {model.name}
                        </div>
                        <p className="text-[12px] text-slate-500 dark:text-[#94A3B8] font-light leading-snug mt-0.5">
                          {model.description}
                        </p>
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] stroke-[2] shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-1.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.08] px-2.5 py-2 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-4 h-4 text-slate-500 dark:text-[#94A3B8] stroke-[1.6]" />
                <div>
                  <div className="text-[13px] font-normal text-[#0F172A] dark:text-[#F1F5FC]">
                    Temporary chat
                  </div>
                  <div className="text-[11.5px] text-slate-500 dark:text-[#64748B] font-light">
                    Not saved to history
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleTemporaryChat}
                className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer ${
                  isTemporaryChat
                    ? 'bg-[#0284C7] dark:bg-[#38BDF8]'
                    : 'bg-slate-300 dark:bg-white/[0.16]'
                }`}
                aria-label="Toggle temporary chat"
              >
                <span
                  className={`absolute top-0.5 left-0 w-4 h-4 rounded-full bg-white shadow-xs transition-transform duration-150 ${
                    isTemporaryChat ? 'translate-x-4' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

import React, { useState, useEffect } from 'react';
import { X, User, Sliders, Check, MessageSquare, Briefcase } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CustomInstructionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  customInstructions: string;
  responsePreference: string;
  onSave: (name: string, instructions: string, responsePref: string) => void;
}

export const CustomInstructionsModal: React.FC<CustomInstructionsModalProps> = ({
  isOpen,
  onClose,
  userName,
  customInstructions,
  responsePreference,
  onSave,
}) => {
  const [name, setName] = useState(userName || '');
  const [instructions, setInstructions] = useState(customInstructions || '');
  const [responsePref, setResponsePref] = useState(responsePreference || '');
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    setName(userName || '');
    setInstructions(customInstructions || '');
    setResponsePref(responsePreference || '');
  }, [userName, customInstructions, responsePreference, isOpen]);

  const handleSave = () => {
    onSave(name.trim(), instructions.trim(), responsePref.trim());
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 500);
  };

  const handleApplyPreset = (presetInst: string, presetPref: string) => {
    setInstructions(presetInst);
    setResponsePref(presetPref);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
          />

          <motion.div
            initial={{ scale: 0.97, opacity: 0, y: 8 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.97, opacity: 0, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="liquid-glass relative z-10 w-full max-w-lg rounded-2xl p-6 text-[#0F172A] dark:text-[#F1F5FC]"
          >
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/80 dark:bg-white/[0.06] border border-black/[0.07] dark:border-white/[0.11] text-[#0284C7] dark:text-[#38BDF8] flex items-center justify-center">
                  <Sliders className="w-4 h-4 stroke-[1.7]" />
                </div>
                <div>
                  <h3 className="font-display text-[17px] font-normal text-[#0F172A] dark:text-[#F1F5FC] tracking-[-0.015em]">
                    Preferences
                  </h3>
                  <p className="text-[12.5px] text-slate-500 dark:text-[#94A3B8] mt-0.5 font-light">
                    Optional context and tone applied to conversations
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-500 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
                aria-label="Close preferences"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Starting Presets */}
            <div className="mt-4">
              <div className="text-[11.5px] font-medium text-slate-500 dark:text-[#64748B] mb-2">
                Starting presets
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    handleApplyPreset(
                      'Software engineer focused on clean architecture, web applications, and TypeScript.',
                      'Provide complete, modular code with clear explanations and practical trade-offs.'
                    )
                  }
                  className="px-3 py-1.5 text-[12px] rounded-lg bg-black/[0.04] hover:bg-black/[0.08] dark:bg-white/[0.06] dark:hover:bg-white/[0.11] text-slate-700 dark:text-[#CBD5E1] border border-black/[0.06] dark:border-white/[0.1] transition-colors cursor-pointer"
                >
                  Engineering
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleApplyPreset(
                      'Researcher working across applied mathematics, science, and analytical modeling.',
                      'Show step-by-step derivations, clearly formatted equations, and first-principles reasoning.'
                    )
                  }
                  className="px-3 py-1.5 text-[12px] rounded-lg bg-black/[0.04] hover:bg-black/[0.08] dark:bg-white/[0.06] dark:hover:bg-white/[0.11] text-slate-700 dark:text-[#CBD5E1] border border-black/[0.06] dark:border-white/[0.1] transition-colors cursor-pointer"
                >
                  Research & math
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleApplyPreset(
                      'Product and strategy lead reviewing proposals and technical specs.',
                      'Keep responses direct, structured, and concise with clear next steps.'
                    )
                  }
                  className="px-3 py-1.5 text-[12px] rounded-lg bg-black/[0.04] hover:bg-black/[0.08] dark:bg-white/[0.06] dark:hover:bg-white/[0.11] text-slate-700 dark:text-[#CBD5E1] border border-black/[0.06] dark:border-white/[0.1] transition-colors cursor-pointer"
                >
                  Concise
                </button>
              </div>
            </div>

            {/* Form Fields */}
            <div className="mt-5 space-y-4 max-h-[52vh] overflow-y-auto pr-1">
              <div>
                <label className="block text-[12.5px] font-medium text-slate-700 dark:text-[#CBD5E1] mb-1.5 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400 dark:text-[#64748B]" />
                  <span>Display name</span>
                  <span className="text-[11.5px] text-slate-400 dark:text-[#64748B] font-normal">
                    (optional)
                  </span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full px-3.5 py-2 rounded-xl border border-black/[0.09] dark:border-white/[0.12] bg-white/80 dark:bg-white/[0.04] text-[13.5px] text-[#0F172A] dark:text-[#F1F5FC] placeholder:text-slate-400 dark:placeholder:text-[#64748B] focus:outline-none focus:border-[#0284C7] dark:focus:border-[#38BDF8] transition-colors"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-slate-700 dark:text-[#CBD5E1] mb-1.5 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400 dark:text-[#64748B]" />
                  <span>Context & focus</span>
                </label>
                <textarea
                  rows={3}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Describe your work, domain, or goals if you want tailored answers."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/[0.09] dark:border-white/[0.12] bg-white/80 dark:bg-white/[0.04] text-[13px] leading-relaxed text-[#0F172A] dark:text-[#F1F5FC] placeholder:text-slate-400 dark:placeholder:text-[#64748B] focus:outline-none focus:border-[#0284C7] dark:focus:border-[#38BDF8] transition-colors resize-none"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-slate-700 dark:text-[#CBD5E1] mb-1.5 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-slate-400 dark:text-[#64748B]" />
                  <span>Response style</span>
                </label>
                <textarea
                  rows={3}
                  value={responsePref}
                  onChange={(e) => setResponsePref(e.target.value)}
                  placeholder="Preferred depth, formatting, tone, or structure."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/[0.09] dark:border-white/[0.12] bg-white/80 dark:bg-white/[0.04] text-[13px] leading-relaxed text-[#0F172A] dark:text-[#F1F5FC] placeholder:text-slate-400 dark:placeholder:text-[#64748B] focus:outline-none focus:border-[#0284C7] dark:focus:border-[#38BDF8] transition-colors resize-none"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="mt-6 pt-4 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-3">
              <span className="text-[11.5px] text-slate-500 dark:text-[#64748B]">
                Synced to your account
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 text-[13px] font-normal text-slate-600 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  className="px-4 py-2 text-[13px] font-medium text-white dark:text-[#06080D] bg-[#0F172A] hover:bg-[#0284C7] dark:bg-[#38BDF8] dark:hover:bg-[#7DD3FC] rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  {savedSuccess ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-[#06080D]" />
                      <span>Saved</span>
                    </>
                  ) : (
                    <span>Save</span>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

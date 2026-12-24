import React, { useState } from 'react';
import { X, Gift, Check, Sparkles, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';

interface FreeOfferModalProps {
  isOpen: boolean;
  onClose: () => void;
  onClaimSuccess?: () => void;
}

export const FreeOfferModal: React.FC<FreeOfferModalProps> = ({
  isOpen,
  onClose,
  onClaimSuccess,
}) => {
  const [claimed, setClaimed] = useState(false);

  const handleClaim = () => {
    setClaimed(true);
    // Fire confetti celebration
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#2563eb', '#10b981', '#6366f1', '#f59e0b'],
      });
    } catch (e) {
      // safe fallback
    }

    if (onClaimSuccess) onClaimSuccess();
    setTimeout(() => {
      setClaimed(false);
      onClose();
    }, 1500);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 font-sans">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
            onClick={onClose}
          />

          <motion.div
            id="free-offer-dialog"
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.25)] border border-black/[0.08] p-5 sm:p-6 text-gray-900"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            {claimed ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="py-8 text-center space-y-3"
              >
                <div className="w-14 h-14 mx-auto rounded-full bg-gray-100 text-gray-900 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 stroke-[2.2]" />
                </div>
                <h2 className="text-xl font-bold text-gray-900">ChatGPT Plus Activated</h2>
                <p className="text-xs text-gray-600 max-w-xs mx-auto">
                  You now have access to OpenAI o1 reasoning, ChatGPT 4o priority processing, and higher message limits.
                </p>
              </motion.div>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-900 shrink-0">
                    <Gift className="w-6 h-6 stroke-[2]" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Complimentary Offer
                    </span>
                    <h2 className="text-xl font-bold text-gray-900">Try ChatGPT Plus Free</h2>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-gray-600 mb-5 leading-relaxed">
                  Unlock the full power of OpenAI with 1 free month of ChatGPT Plus. Experience peak intelligence, real-time voice, and reasoning capabilities.
                </p>

                {/* Feature List */}
                <div className="space-y-2.5 bg-gray-50/90 rounded-2xl p-4 mb-6 border border-gray-200/70 text-xs text-gray-700">
                  <div className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-gray-900 shrink-0 stroke-[2.2]" />
                    <span>Access to GPT-4o, OpenAI o1, and advanced reasoning</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-gray-900 shrink-0 stroke-[2.2]" />
                    <span>Up to 5x more messages and faster response times</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-gray-900 shrink-0 stroke-[2.2]" />
                    <span>Advanced Voice Mode with fluid animated orb</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-gray-900 shrink-0 stroke-[2.2]" />
                    <span>DALL·E image generation, web search & custom GPTs</span>
                  </div>
                </div>

                {/* CTA Buttons */}
                <div className="space-y-2">
                  <motion.button
                    type="button"
                    id="claim-plus-button"
                    whileTap={{ scale: 0.98 }}
                    onClick={handleClaim}
                    className="w-full py-3 px-4 bg-gray-900 hover:bg-black text-white rounded-full font-medium text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Claim 1 Month Free</span>
                  </motion.button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2.5 text-center text-xs text-gray-500 hover:text-gray-800 transition-colors cursor-pointer"
                  >
                    Maybe later
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

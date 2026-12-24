import React, { useState, useEffect } from 'react';
import { X, Smartphone, Download, Check, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ApkItem {
  filename: string;
  title: string;
  description: string;
  size: string;
  url: string;
  badge: string;
}

interface ApkDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ApkDownloadModal: React.FC<ApkDownloadModalProps> = ({ isOpen, onClose }) => {
  const [apks, setApks] = useState<ApkItem[]>([
    {
      filename: 'chatgpt-ai-release.apk',
      title: 'Cortex Chats Release',
      description: 'Signed production Android build with hardware-accelerated view, voice input, and full assistant sync.',
      size: '0.45 MB',
      url: '/download/apk/chatgpt-ai-release.apk',
      badge: 'Recommended',
    },
    {
      filename: 'chatgpt-ai-standalone.apk',
      title: 'Cortex Chats Standalone',
      description: 'Packaged with local web assets, equations rendering, and automatic cloud sync.',
      size: '0.45 MB',
      url: '/download/apk/chatgpt-ai-standalone.apk',
      badge: 'Standalone',
    },
    {
      filename: 'chatgpt-ai-debug.apk',
      title: 'Cortex Chats Debug',
      description: 'Development variant with diagnostic flags enabled for remote device inspection.',
      size: '0.45 MB',
      url: '/download/apk/chatgpt-ai-debug.apk',
      badge: 'Developer',
    },
  ]);

  const [downloadingFile, setDownloadingFile] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetch('/api/apk/list')
        .then((res) => res.json())
        .then((data) => {
          if (data.success && Array.isArray(data.apks)) {
            setApks(data.apks);
          }
        })
        .catch(() => {});
    }
  }, [isOpen]);

  const handleDownload = (apk: ApkItem) => {
    setDownloadingFile(apk.filename);
    const link = document.createElement('a');
    link.href = apk.url;
    link.download = apk.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => setDownloadingFile(null), 2000);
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
            className="liquid-glass relative z-10 w-full max-w-xl rounded-2xl p-6 text-[#0F172A] dark:text-[#F1F5FC]"
          >
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/80 dark:bg-white/[0.06] border border-black/[0.07] dark:border-white/[0.11] text-[#0284C7] dark:text-[#38BDF8] flex items-center justify-center">
                  <Smartphone className="w-4 h-4 stroke-[1.7]" />
                </div>
                <div>
                  <h3 className="font-display text-[17px] font-normal text-[#0F172A] dark:text-[#F1F5FC] tracking-[-0.015em]">
                    Android packages
                  </h3>
                  <p className="text-[12.5px] text-slate-500 dark:text-[#94A3B8] mt-0.5 font-light">
                    Signed builds ready to install on Android devices
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-500 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Info line */}
            <div className="mt-4 flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08] text-[12.5px] text-slate-700 dark:text-[#CBD5E1]">
              <ShieldCheck className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0 stroke-[1.7]" />
              <span>Signed with v1/v2/v3 certificates, microphone support, and live workspace sync.</span>
            </div>

            {/* APK List */}
            <div className="mt-4 divide-y divide-black/[0.06] dark:divide-white/[0.08] border border-black/[0.07] dark:border-white/[0.1] rounded-xl overflow-hidden max-h-[50vh] overflow-y-auto">
              {apks.map((apk) => (
                <div
                  key={apk.filename}
                  className="p-4 bg-white/60 dark:bg-white/[0.02] hover:bg-white/90 dark:hover:bg-white/[0.05] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-[14px] text-[#0F172A] dark:text-[#F1F5FC]">
                        {apk.title}
                      </span>
                      <span className="text-[11.5px] text-slate-500 dark:text-[#64748B] font-mono">
                        {apk.size}
                      </span>
                      <span className="text-[11.5px] text-[#0284C7] dark:text-[#38BDF8]">
                        {apk.badge}
                      </span>
                    </div>
                    <p className="text-[12.5px] text-slate-600 dark:text-[#94A3B8] leading-relaxed font-light">
                      {apk.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDownload(apk)}
                    className="px-3.5 py-2 rounded-xl bg-[#0F172A] hover:bg-[#0284C7] dark:bg-white/[0.1] dark:hover:bg-[#38BDF8] text-white dark:hover:text-[#06080D] text-[12.5px] font-normal transition-colors cursor-pointer flex items-center justify-center gap-1.5 shrink-0 self-start sm:self-center"
                  >
                    {downloadingFile === apk.filename ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Downloaded</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="mt-5 pt-3.5 border-t border-black/[0.06] dark:border-white/[0.08] text-[12px] text-slate-500 dark:text-[#94A3B8] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <span>Enable &ldquo;Install unknown apps&rdquo; in Android settings, then open the downloaded file.</span>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg bg-black/[0.05] hover:bg-black/[0.09] dark:bg-white/[0.06] dark:hover:bg-white/[0.11] text-slate-700 dark:text-[#CBD5E1] font-normal text-[12.5px] transition-colors cursor-pointer self-end sm:self-auto"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

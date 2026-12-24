import React from 'react';
import { X, Volume2, Mic, Sliders, Check } from 'lucide-react';

interface VoiceSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  voiceName: string;
  onSelectVoice: (name: string) => void;
}

const VOICES = [
  { id: 'breeze', name: 'Breeze', desc: 'Warm, natural, and expressive' },
  { id: 'cove', name: 'Cove', desc: 'Calm, contemplative, and low pitch' },
  { id: 'ember', name: 'Ember', desc: 'Clear, dynamic, and engaging' },
  { id: 'jupiter', name: 'Jupiter', desc: 'Deep, resonant, and authoritative' },
  { id: 'solana', name: 'Solana', desc: 'Bright, uplifting, and friendly' },
];

export const VoiceSettingsModal: React.FC<VoiceSettingsModalProps> = ({
  isOpen,
  onClose,
  voiceName,
  onSelectVoice,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative z-10 w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-gray-200/90 p-5 text-gray-900 font-sans">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-gray-700 stroke-[2]" />
            <h3 className="font-semibold text-gray-900 text-sm">Voice Mode Settings</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-700 rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-gray-400 block mb-2">
              Voice Selection
            </label>
            <div className="space-y-1.5">
              {VOICES.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onSelectVoice(v.name)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-all cursor-pointer ${
                    voiceName === v.name
                      ? 'bg-blue-50 border border-blue-200 text-blue-900'
                      : 'hover:bg-gray-50 border border-transparent text-gray-800'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[13.5px]">{v.name}</p>
                    <p className="text-[11.5px] text-gray-500">{v.desc}</p>
                  </div>
                  {voiceName === v.name && (
                    <Check className="w-4 h-4 text-blue-600 stroke-[2.5]" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-gray-100 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-gray-900 hover:bg-black text-white text-xs font-medium rounded-xl transition-colors cursor-pointer shadow-xs"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

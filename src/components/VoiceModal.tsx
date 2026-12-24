import React, { useState, useEffect, useRef } from 'react';
import {
  SlidersHorizontal,
  Plus,
  Mic,
  MicOff,
  X,
  PanelLeft,
} from 'lucide-react';
import { FluidVoiceOrb } from './FluidVoiceOrb';
import { VoiceSettingsModal } from './VoiceSettingsModal';
import { getApiUrl } from '../utils/apiConfig';

interface VoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSidebar: () => void;
  onOpenFreeOffer?: () => void;
  onSendTextMessage?: (text: string) => void;
  selectedModelName?: string;
}

export const VoiceModal: React.FC<VoiceModalProps> = ({
  isOpen,
  onClose,
  onOpenSidebar,
  onSendTextMessage,
  selectedModelName = 'Standard',
}) => {
  const [status, setStatus] = useState<'listening' | 'thinking' | 'speaking'>('listening');
  const [isMuted, setIsMuted] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0.25);
  const [typeInput, setTypeInput] = useState('');
  const [transcriptText, setTranscriptText] = useState<string>('');
  const [spokenReply, setSpokenReply] = useState<string>('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState('Breeze');

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const simIntervalRef = useRef<any>(null);

  useEffect(() => {
    if (!isOpen) {
      cleanupAudio();
      return;
    }

    setStatus('listening');
    setTranscriptText('');
    setSpokenReply('');

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          micStreamRef.current = stream;
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioContextClass) {
            const ctx = new AudioContextClass();
            audioContextRef.current = ctx;
            const source = ctx.createMediaStreamSource(stream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 64;
            source.connect(analyser);
            analyserRef.current = analyser;

            const bufferLength = analyser.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);

            const checkAudio = () => {
              if (!analyserRef.current) return;
              analyserRef.current.getByteFrequencyData(dataArray);
              let sum = 0;
              for (let i = 0; i < bufferLength; i++) {
                sum += dataArray[i];
              }
              const average = sum / bufferLength / 255;
              setAudioLevel((prev) => prev * 0.8 + average * 0.2);
              animFrameRef.current = requestAnimationFrame(checkAudio);
            };
            checkAudio();
          }
        })
        .catch(() => {
          startSmoothSimulation();
        });
    } else {
      startSmoothSimulation();
    }

    return () => {
      cleanupAudio();
    };
  }, [isOpen]);

  const startSmoothSimulation = () => {
    if (simIntervalRef.current) clearInterval(simIntervalRef.current);
    simIntervalRef.current = setInterval(() => {
      const now = Date.now() / 1000;
      const smoothWave = 0.2 + Math.sin(now * 2.5) * 0.12 + Math.cos(now * 1.8) * 0.08;
      setAudioLevel(smoothWave);
    }, 100);
  };

  const cleanupAudio = () => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (simIntervalRef.current) clearInterval(simIntervalRef.current);
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  };

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window) || isMuted) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.02;
    utterance.pitch = 1.0;
    utterance.onstart = () => setStatus('speaking');
    utterance.onend = () => setStatus('listening');
    utterance.onerror = () => setStatus('listening');
    window.speechSynthesis.speak(utterance);
  };

  const handleTypeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = typeInput.trim();
    if (!query) return;

    setTypeInput('');
    setStatus('thinking');
    setTranscriptText(query);

    try {
      const res = await fetch(getApiUrl('/api/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: query, model: selectedModelName }),
      });
      const data = await res.json();
      const reply = data.reply || "I'm listening and ready to assist you.";
      setSpokenReply(reply);
      setStatus('speaking');
      speakText(reply.slice(0, 180));
      if (onSendTextMessage) onSendTextMessage(query);
    } catch {
      const fallback = "I'm listening! What would you like to explore together?";
      setSpokenReply(fallback);
      setStatus('speaking');
      speakText(fallback);
      if (onSendTextMessage) onSendTextMessage(query);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-40 bg-[#F4F6FA] dark:bg-[#06080D] text-[#0F172A] dark:text-[#F1F5FC] flex flex-col justify-between font-sans select-none antialiased">
      <div className="cortex-ambient-mesh" aria-hidden="true">
        <div className="cortex-orb-1" />
        <div className="cortex-orb-2" />
      </div>

      <header className="relative z-30 w-full h-14 flex items-center justify-between px-4 sm:px-6 sticky top-0 bg-white/65 dark:bg-[#06080D]/60 backdrop-blur-2xl border-b border-black/[0.06] dark:border-white/[0.07]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            className="p-2 -ml-1 text-slate-600 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.07] rounded-lg transition-colors cursor-pointer"
            aria-label="Open sidebar"
          >
            <PanelLeft className="w-[18px] h-[18px] stroke-[1.6]" />
          </button>

          <div className="flex items-center gap-1.5 cursor-default">
            <span className="font-display font-normal text-[16px] text-[#0F172A] dark:text-[#F1F5FC] tracking-[-0.015em]">
              Cortex Chats
            </span>
            <span className="font-display font-light text-[16px] text-slate-500 dark:text-[#64748B]">
              Voice
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 text-slate-600 dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.07] rounded-lg transition-colors cursor-pointer"
            aria-label="Voice settings"
            title="Voice settings"
          >
            <SlidersHorizontal className="w-4 h-4 stroke-[1.7]" />
          </button>
        </div>
      </header>

      {/* Center Main Stage with Living Liquid Fluid Orb */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center w-full px-4 -mt-10">
        <div className="relative flex flex-col items-center justify-center">
          <FluidVoiceOrb
            status={status}
            audioLevel={audioLevel}
            size={185}
            isMuted={isMuted}
          />

          <div className="mt-8 text-center max-w-md min-h-[30px] px-4 transition-all">
            {transcriptText && (
              <p className="text-xs text-slate-500 dark:text-[#64748B] italic mb-1 truncate">
                "{transcriptText}"
              </p>
            )}
            {spokenReply ? (
              <p className="text-sm font-normal text-slate-800 dark:text-[#E2E8F0] line-clamp-2">
                {spokenReply}
              </p>
            ) : (
              <span className="text-xs tracking-wide text-slate-500 dark:text-[#94A3B8]">
                {isMuted
                  ? 'Microphone muted'
                  : status === 'listening'
                  ? `Listening (${selectedVoice})...`
                  : status === 'thinking'
                  ? 'Thinking...'
                  : 'Speaking...'}
              </span>
            )}
          </div>
        </div>
      </main>

      {/* Bottom Glass Bar */}
      <footer className="relative z-10 w-full max-w-xl mx-auto px-4 pb-6 select-none">
        <form
          onSubmit={handleTypeSubmit}
          className="liquid-glass-composer relative flex items-center rounded-2xl px-2 py-1.5 transition-colors"
        >
          <button
            type="button"
            onClick={() => onOpenSidebar()}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 dark:text-[#94A3B8] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
            aria-label="Attachments"
          >
            <Plus className="w-5 h-5 stroke-[1.7]" />
          </button>

          <input
            type="text"
            value={typeInput}
            onChange={(e) => setTypeInput(e.target.value)}
            placeholder="Message Cortex Chats..."
            className="flex-1 bg-transparent border-none outline-none text-[14.5px] text-[#0F172A] dark:text-[#F1F5FC] placeholder:text-slate-400 dark:placeholder:text-[#64748B] px-3 py-1.5"
          />

          <div className="flex items-center gap-1.5 pr-0.5">
            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                isMuted
                  ? 'text-red-500 bg-red-500/12 hover:bg-red-500/20'
                  : 'text-slate-700 dark:text-[#CBD5E1] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
              }`}
              aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? (
                <MicOff className="w-5 h-5 stroke-[1.8]" />
              ) : (
                <Mic className="w-5 h-5 stroke-[1.8]" />
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-[#0F172A] hover:bg-black dark:bg-white/[0.14] dark:hover:bg-white/[0.22] text-white flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer"
              aria-label="End voice mode"
              title="End voice mode"
            >
              <X className="w-4 h-4 stroke-[2.4]" />
            </button>
          </div>
        </form>
      </footer>

      <VoiceSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        voiceName={selectedVoice}
        onSelectVoice={setSelectedVoice}
      />
    </div>
  );
};

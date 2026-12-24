import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Calculator,
  Globe,
  Compass,
  Layers,
  Loader2,
  ShieldCheck,
  Sparkles,
  Check,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import heroGlassImg from '../assets/images/cortex_hero_glass_1798009023709.jpg';
import mathOpticImg from '../assets/images/cortex_math_optic_1798009022021.jpg';
import canvasLayersImg from '../assets/images/cortex_canvas_layers_1798009024716.jpg';

interface LandingPageProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  authError: string | null;
  onDismissError: () => void;
}

const GoogleMark: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

const WORKSPACE_STEPS = [
  { label: 'Structured the Gaussian proof plan', done: true },
  { label: 'Transformed Cartesian bounds into polar coordinates', done: true },
  { label: 'Verified radial normalization integral', done: true },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onSignIn,
  isSigningIn,
  authError,
  onDismissError,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [mathImgFailed, setMathImgFailed] = useState(false);
  const [canvasImgFailed, setCanvasImgFailed] = useState(false);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#F4F6FA] dark:bg-[#06080D] text-[#0F172A] dark:text-[#F1F5FC] font-sans antialiased selection:bg-[#38BDF8]/25">
      {/* Ambient liquid-glass atmosphere */}
      <div className="cortex-ambient-mesh" aria-hidden="true">
        <div className="cortex-orb-1" />
        <div className="cortex-orb-2" />
      </div>
      <div className="cortex-grid fixed inset-0 pointer-events-none z-0 opacity-70" aria-hidden="true" />

      {/* Top Bar — strict 3-zone translucent glass header */}
      <header className="w-full sticky top-0 z-30 border-b border-black/[0.06] dark:border-white/[0.07] bg-white/70 dark:bg-[#06080D]/65 backdrop-blur-2xl">
        <div className="max-w-[1240px] mx-auto h-16 px-5 sm:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <a
            href="#top"
            className="flex items-center gap-2.5 text-[#0F172A] dark:text-[#F1F5FC] whitespace-nowrap shrink-0"
          >
            <BrandMark size={21} className="text-[#0284C7] dark:text-[#38BDF8]" />
            <span className="font-display text-[17.5px] font-normal tracking-[-0.02em]">
              Cortex Chats
            </span>
          </a>

          {/* Zone 2: Concise navigation */}
          <nav className="hidden md:flex items-center gap-7 text-[13.5px] font-normal text-slate-600 dark:text-[#94A3B8]">
            <a
              href="#intelligence"
              className="hover:text-[#0F172A] dark:hover:text-[#F1F5FC] transition-colors whitespace-nowrap shrink-0"
            >
              Intelligence
            </a>
            <a
              href="#capabilities"
              className="hover:text-[#0F172A] dark:hover:text-[#F1F5FC] transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#workspace"
              className="hover:text-[#0F172A] dark:hover:text-[#F1F5FC] transition-colors whitespace-nowrap shrink-0"
            >
              Workspace
            </a>
            <a
              href="#security"
              className="hover:text-[#0F172A] dark:hover:text-[#F1F5FC] transition-colors whitespace-nowrap shrink-0"
            >
              Security
            </a>
          </nav>

          {/* Zone 3: Single primary action */}
          <button
            id="landing-header-signin"
            type="button"
            onClick={onSignIn}
            disabled={isSigningIn}
            className="px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] dark:bg-white/[0.08] dark:hover:bg-white/[0.14] border border-transparent dark:border-white/[0.14] text-white text-[13px] font-normal transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0 inline-flex items-center gap-2 backdrop-blur-md"
          >
            {isSigningIn ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <span>Sign in</span>
            )}
          </button>
        </div>
      </header>

      <main id="top" className="relative z-10">
        {/* Hero Section */}
        <section
          id="intelligence"
          className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-14 pb-20 sm:pt-24 sm:pb-28"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 space-y-6"
            >
              <p className="text-[13px] font-normal text-[#0284C7] dark:text-[#38BDF8] tracking-[0.02em]">
                Agentic chat platform
              </p>

              <h1
                className="font-display font-light text-[#0F172A] dark:text-[#F1F5FC] tracking-[-0.03em] leading-[1.06]"
                style={{ fontSize: 'clamp(2.5rem, 4.4vw, 3.8rem)', textWrap: 'balance' }}
              >
                Intelligence that acts, not just answers.
              </h1>

              <p className="text-[15.5px] font-light text-slate-600 dark:text-[#94A3B8] leading-[1.7] max-w-[440px]">
                An agentic workspace crafted for deep reasoning, live web research, structured
                derivations, website analysis, and interactive code previews—set inside calm
                smoked glass.
              </p>

              <div className="pt-2 space-y-3">
                <button
                  id="landing-hero-google-signin"
                  type="button"
                  onClick={onSignIn}
                  disabled={isSigningIn}
                  className="cortex-sheen w-full sm:w-auto px-5 py-3 rounded-xl bg-white hover:bg-slate-50 dark:bg-white/[0.08] dark:hover:bg-white/[0.13] border border-slate-300/80 dark:border-white/[0.16] text-[#0F172A] dark:text-[#F1F5FC] text-[14px] font-medium transition-all cursor-pointer inline-flex items-center justify-center gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-xl disabled:opacity-60 whitespace-nowrap"
                >
                  {isSigningIn ? (
                    <Loader2 className="w-4 h-4 animate-spin text-slate-500 dark:text-[#94A3B8]" />
                  ) : (
                    <GoogleMark className="w-4 h-4 shrink-0" />
                  )}
                  <span>{isSigningIn ? 'Signing in...' : 'Continue with Google'}</span>
                  {!isSigningIn && (
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 dark:text-[#94A3B8]" />
                  )}
                </button>

                {authError && (
                  <div
                    role="alert"
                    className="flex items-start justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-[12.5px] text-red-700 dark:text-red-300 max-w-[420px] backdrop-blur-md"
                  >
                    <span>{authError}</span>
                    <button
                      type="button"
                      onClick={onDismissError}
                      className="text-red-600 dark:text-red-300 hover:underline text-xs shrink-0 cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                <p className="text-[12.5px] font-light text-slate-500 dark:text-[#64748B] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]/80 stroke-[1.7] shrink-0" />
                  <span>Private threads synced securely with your Google account.</span>
                </p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.08, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7"
            >
              <div className="liquid-glass relative rounded-2xl p-2 sm:p-2.5 overflow-hidden">
                <div className="relative rounded-xl overflow-hidden bg-[#0A0E17] aspect-[16/9]">
                  {!heroImgFailed ? (
                    <motion.img
                      initial={{ scale: 1.04 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                      src={heroGlassImg}
                      alt="Monolithic smoked obsidian glass planes refracting cool silver-blue light"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0E1422] to-[#06080D]">
                      <BrandMark size={52} className="text-[#38BDF8]/50" />
                    </div>
                  )}
                  <div
                    className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#06080D]/45 via-transparent to-transparent"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Capabilities — Asymmetric Liquid-Glass Bento Grid */}
        <section
          id="capabilities"
          className="border-t border-black/[0.06] dark:border-white/[0.07] py-20 sm:py-24"
        >
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-xl mb-14 space-y-3"
            >
              <p className="text-[13px] font-normal text-[#0284C7] dark:text-[#38BDF8]">
                Capabilities
              </p>
              <h2
                className="font-display font-light text-[#0F172A] dark:text-[#F1F5FC] tracking-[-0.025em] leading-[1.15]"
                style={{ fontSize: 'clamp(1.8rem, 3.1vw, 2.55rem)', textWrap: 'balance' }}
              >
                Four precision instruments, unified in glass.
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* 01. Math & Derivations */}
              <motion.article
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                className="md:col-span-7 liquid-glass cortex-sheen rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div className="p-7 sm:p-8 space-y-3">
                  <div className="flex items-center gap-2 text-[12.5px] text-slate-500 dark:text-[#94A3B8]">
                    <Calculator className="w-4 h-4 stroke-[1.6] text-[#0284C7] dark:text-[#38BDF8]" />
                    <span className="tabular-nums font-mono">01</span>
                  </div>
                  <h3 className="font-display text-[22px] font-normal text-[#0F172A] dark:text-[#F1F5FC] tracking-[-0.015em]">
                    Math & Derivations
                  </h3>
                  <p className="text-[14.5px] font-light text-slate-600 dark:text-[#94A3B8] leading-[1.68] max-w-[52ch]">
                    Step-by-step proofs, integrals, probability models, and crisp typeset
                    equations with collapsible reasoning stages you can inspect and verify.
                  </p>
                </div>
                <div className="px-7 sm:px-8 pb-7 sm:pb-8">
                  <div className="rounded-xl overflow-hidden border border-black/[0.06] dark:border-white/[0.08] bg-[#0B1019] aspect-[16/9]">
                    {!mathImgFailed ? (
                      <img
                        src={mathOpticImg}
                        alt="Optical quartz prism and matte black titanium divider on dark slate"
                        referrerPolicy="no-referrer"
                        onError={() => setMathImgFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#0E1420]" />
                    )}
                  </div>
                </div>
              </motion.article>

              {/* 02. Web Search */}
              <motion.article
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: 0.06, duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                className="md:col-span-5 liquid-glass cortex-sheen rounded-2xl p-7 sm:p-8 flex flex-col justify-between gap-8"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-[12.5px] text-slate-500 dark:text-[#94A3B8]">
                    <Globe className="w-4 h-4 stroke-[1.6] text-[#0284C7] dark:text-[#38BDF8]" />
                    <span className="tabular-nums font-mono">02</span>
                  </div>
                  <h3 className="font-display text-[22px] font-normal text-[#0F172A] dark:text-[#F1F5FC] tracking-[-0.015em]">
                    Web Search
                  </h3>
                  <p className="text-[14.5px] font-light text-slate-600 dark:text-[#94A3B8] leading-[1.68]">
                    Retrieve live answers with clean, clickable citations tucked directly
                    beneath every researched response.
                  </p>
                </div>

                <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08] border-t border-black/[0.06] dark:border-white/[0.08] text-[13px]">
                  <div className="py-3.5">
                    <div className="font-normal text-[#0F172A] dark:text-[#E2E8F0]">
                      Open research benchmarks overview
                    </div>
                    <div className="text-[12px] text-slate-500 dark:text-[#64748B] mt-0.5 font-mono">
                      arxiv.org
                    </div>
                  </div>
                  <div className="py-3.5">
                    <div className="font-normal text-[#0F172A] dark:text-[#E2E8F0]">
                      Browser rendering specification notes
                    </div>
                    <div className="text-[12px] text-slate-500 dark:text-[#64748B] mt-0.5 font-mono">
                      developer.mozilla.org
                    </div>
                  </div>
                  <div className="py-3.5">
                    <div className="font-normal text-[#0F172A] dark:text-[#E2E8F0]">
                      Global macroeconomic indicators brief
                    </div>
                    <div className="text-[12px] text-slate-500 dark:text-[#64748B] mt-0.5 font-mono">
                      imf.org
                    </div>
                  </div>
                </div>
              </motion.article>

              {/* 03. Website Analysis */}
              <motion.article
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                className="md:col-span-5 liquid-glass cortex-sheen rounded-2xl p-7 sm:p-8 flex flex-col justify-between gap-8"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-[12.5px] text-slate-500 dark:text-[#94A3B8]">
                    <Compass className="w-4 h-4 stroke-[1.6] text-[#0284C7] dark:text-[#38BDF8]" />
                    <span className="tabular-nums font-mono">03</span>
                  </div>
                  <h3 className="font-display text-[22px] font-normal text-[#0F172A] dark:text-[#F1F5FC] tracking-[-0.015em]">
                    Website Analysis
                  </h3>
                  <p className="text-[14.5px] font-light text-slate-600 dark:text-[#94A3B8] leading-[1.68]">
                    Paste any URL to inspect page hierarchy, readability, metadata, and
                    underlying front-end architecture in seconds.
                  </p>
                </div>

                <div className="border-t border-black/[0.06] dark:border-white/[0.08] pt-5 grid grid-cols-2 gap-y-4 gap-x-6 text-[13px]">
                  <div>
                    <div className="text-slate-500 dark:text-[#64748B] text-[12px]">Structure</div>
                    <div className="text-[#0F172A] dark:text-[#E2E8F0] mt-0.5">Headings & flow</div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-[#64748B] text-[12px]">Readability</div>
                    <div className="text-[#0F172A] dark:text-[#E2E8F0] mt-0.5">Copy & length</div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-[#64748B] text-[12px]">Architecture</div>
                    <div className="text-[#0F172A] dark:text-[#E2E8F0] mt-0.5">Detected stack</div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-[#64748B] text-[12px]">Summary</div>
                    <div className="text-[#0F172A] dark:text-[#E2E8F0] mt-0.5">Actionable brief</div>
                  </div>
                </div>
              </motion.article>

              {/* 04. Live Canvas */}
              <motion.article
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: 0.06, duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                className="md:col-span-7 liquid-glass cortex-sheen rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div className="p-7 sm:p-8 space-y-3">
                  <div className="flex items-center gap-2 text-[12.5px] text-slate-500 dark:text-[#94A3B8]">
                    <Layers className="w-4 h-4 stroke-[1.6] text-[#0284C7] dark:text-[#38BDF8]" />
                    <span className="tabular-nums font-mono">04</span>
                  </div>
                  <h3 className="font-display text-[22px] font-normal text-[#0F172A] dark:text-[#F1F5FC] tracking-[-0.015em]">
                    Native Interactive UI
                  </h3>
                  <p className="text-[14.5px] font-light text-slate-600 dark:text-[#94A3B8] leading-[1.68] max-w-[52ch]">
                    Explore live calculators, dynamic growth charts, route maps, and interactive
                    preference builders directly inside your conversation—without switching panes.
                  </p>
                </div>
                <div className="px-7 sm:px-8 pb-7 sm:pb-8">
                  <div className="rounded-xl overflow-hidden border border-black/[0.06] dark:border-white/[0.08] bg-[#0B1019] aspect-[16/9]">
                    {!canvasImgFailed ? (
                      <img
                        src={canvasLayersImg}
                        alt="Layered smoked translucent glass planes catching cool cyan reflections"
                        referrerPolicy="no-referrer"
                        onError={() => setCanvasImgFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#0E1420]" />
                    )}
                  </div>
                </div>
              </motion.article>
            </div>
          </div>
        </section>

        {/* Agentic Workspace Preview */}
        <section
          id="workspace"
          className="border-t border-black/[0.06] dark:border-white/[0.07] py-20 sm:py-24"
        >
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-xl mb-12 space-y-3"
            >
              <p className="text-[13px] font-normal text-[#0284C7] dark:text-[#38BDF8]">
                Agentic workflow
              </p>
              <h2
                className="font-display font-light text-[#0F172A] dark:text-[#F1F5FC] tracking-[-0.025em] leading-[1.15]"
                style={{ fontSize: 'clamp(1.8rem, 3.1vw, 2.55rem)', textWrap: 'balance' }}
              >
                Transparent reasoning, built for deep sessions.
              </h2>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
              className="liquid-glass rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12"
            >
              <div className="md:col-span-3 bg-slate-100/70 dark:bg-[#05070B]/70 border-b md:border-b-0 md:border-r border-black/[0.06] dark:border-white/[0.08] p-5 space-y-5">
                <div className="flex items-center gap-2 text-[#0F172A] dark:text-[#F1F5FC]">
                  <BrandMark size={18} className="text-[#0284C7] dark:text-[#38BDF8]" />
                  <span className="font-display text-[15px] font-normal tracking-[-0.015em]">
                    Cortex Chats
                  </span>
                </div>
                <div className="space-y-1 text-[13px] text-slate-600 dark:text-[#94A3B8]">
                  <div className="px-2.5 py-2 rounded-lg bg-white/80 dark:bg-white/[0.08] text-[#0F172A] dark:text-[#F1F5FC] font-normal border border-black/[0.05] dark:border-white/[0.08]">
                    Gaussian integral proof
                  </div>
                  <div className="px-2.5 py-2 rounded-lg">Open research briefing</div>
                  <div className="px-2.5 py-2 rounded-lg">Compound growth simulator</div>
                </div>
              </div>

              <div className="md:col-span-9 p-6 sm:p-10 space-y-6">
                <div className="flex justify-end">
                  <div className="bg-slate-200/70 dark:bg-white/[0.07] border border-black/[0.05] dark:border-white/[0.11] text-[#0F172A] dark:text-[#F1F5FC] rounded-2xl px-4 py-2.5 text-[14px] font-normal max-w-md backdrop-blur-md">
                    Verify why the integral of exp(-x²) over the real line equals √π.
                  </div>
                </div>

                <div className="space-y-4 text-[14.5px] max-w-2xl">
                  <div className="rounded-xl border border-black/[0.06] dark:border-white/[0.09] bg-white/50 dark:bg-white/[0.03] px-4 py-3 space-y-2">
                    <div className="flex items-center gap-2 text-[12.5px] text-[#0284C7] dark:text-[#38BDF8]">
                      <Sparkles className="w-3.5 h-3.5 stroke-[1.7]" />
                      <span>Reasoning trace · 3 stages</span>
                    </div>
                    <div className="space-y-1.5 text-[13px] text-slate-600 dark:text-[#94A3B8]">
                      {WORKSPACE_STEPS.map((step, i) => (
                        <motion.div
                          key={step.label}
                          initial={{ opacity: 0, x: -6 }}
                          whileInView={{ opacity: 1, x: 0 }}
                          viewport={{ once: true }}
                          transition={{ delay: 0.1 + i * 0.08, duration: 0.35 }}
                          className="flex items-center gap-2"
                        >
                          <Check className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" />
                          <span>{step.label}</span>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  <p className="font-light leading-[1.7] text-slate-700 dark:text-[#CBD5E1]">
                    Square the one-dimensional integral to convert it into a two-dimensional area
                    integral over the plane, then switch to polar coordinates where the radial
                    derivative simplifies directly.
                  </p>
                  <div className="py-3.5 px-4 rounded-xl bg-white/70 dark:bg-white/[0.04] border border-black/[0.07] dark:border-white/[0.09] font-mono text-[13.5px] text-[#0F172A] dark:text-[#E2E8F0] overflow-x-auto">
                    I² = ∫₀²π ∫₀^∞ e^(−r²) r dr dθ = 2π · (1/2) = π  ⇒  I = √π
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Security & Closing CTA */}
        <section
          id="security"
          className="border-t border-black/[0.06] dark:border-white/[0.07] py-20 sm:py-24"
        >
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 space-y-20">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-10 border-t border-black/[0.06] dark:border-white/[0.08] pt-10">
              <div className="space-y-2.5">
                <div className="text-[12.5px] font-mono text-[#0284C7] dark:text-[#38BDF8] tabular-nums">
                  01
                </div>
                <h3 className="font-display text-[18px] font-normal text-[#0F172A] dark:text-[#F1F5FC]">
                  Focused by default
                </h3>
                <p className="text-[14px] font-light text-slate-600 dark:text-[#94A3B8] leading-[1.68]">
                  Launch directly into your workspace and four core tools—without noisy
                  banners, cluttered sidebars, or unnecessary chrome.
                </p>
              </div>
              <div className="space-y-2.5">
                <div className="text-[12.5px] font-mono text-[#0284C7] dark:text-[#38BDF8] tabular-nums">
                  02
                </div>
                <h3 className="font-display text-[18px] font-normal text-[#0F172A] dark:text-[#F1F5FC]">
                  Private account sync
                </h3>
                <p className="text-[14px] font-light text-slate-600 dark:text-[#94A3B8] leading-[1.68]">
                  Sign in with Google to keep conversations, pinned threads, and preferences
                  isolated and synced strictly to your account.
                </p>
              </div>
              <div className="space-y-2.5">
                <div className="text-[12.5px] font-mono text-[#0284C7] dark:text-[#38BDF8] tabular-nums">
                  03
                </div>
                <h3 className="font-display text-[18px] font-normal text-[#0F172A] dark:text-[#F1F5FC]">
                  Voice, interactive UI & mobile
                </h3>
                <p className="text-[14px] font-light text-slate-600 dark:text-[#94A3B8] leading-[1.68]">
                  Move effortlessly across typed threads, voice sessions, live in-chat widgets,
                  and the Android package whenever you need it.
                </p>
              </div>
            </div>

            <div className="text-center max-w-lg mx-auto space-y-6 pt-4">
              <h2
                className="font-display font-light text-[#0F172A] dark:text-[#F1F5FC] tracking-[-0.025em] leading-[1.15]"
                style={{ fontSize: 'clamp(1.95rem, 3.5vw, 2.85rem)', textWrap: 'balance' }}
              >
                Enter Cortex Chats.
              </h2>
              <button
                id="landing-footer-google-signin"
                type="button"
                onClick={onSignIn}
                disabled={isSigningIn}
                className="cortex-sheen px-6 py-3 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] dark:bg-white/[0.1] dark:hover:bg-white/[0.16] border border-transparent dark:border-white/[0.18] text-white text-[14px] font-normal transition-all cursor-pointer inline-flex items-center justify-center gap-3 backdrop-blur-xl disabled:opacity-60 whitespace-nowrap"
              >
                {isSigningIn ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <GoogleMark className="w-4 h-4 shrink-0" />
                )}
                <span>{isSigningIn ? 'Signing in...' : 'Continue with Google'}</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Glass Footer */}
      <footer className="relative z-10 border-t border-black/[0.06] dark:border-white/[0.07] bg-white/50 dark:bg-[#05070B]/60 backdrop-blur-xl">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-slate-500 dark:text-[#64748B]">
          <div className="flex items-center gap-2 text-[#0F172A] dark:text-[#F1F5FC]">
            <BrandMark size={17} className="text-[#0284C7] dark:text-[#38BDF8]" />
            <span className="font-display font-normal tracking-[-0.015em]">Cortex Chats</span>
          </div>

          <div className="flex items-center gap-6">
            <a
              href="#intelligence"
              className="hover:text-[#0F172A] dark:hover:text-[#F1F5FC] transition-colors"
            >
              Intelligence
            </a>
            <a
              href="#capabilities"
              className="hover:text-[#0F172A] dark:hover:text-[#F1F5FC] transition-colors"
            >
              Capabilities
            </a>
            <a
              href="#workspace"
              className="hover:text-[#0F172A] dark:hover:text-[#F1F5FC] transition-colors"
            >
              Workspace
            </a>
            <a
              href="#security"
              className="hover:text-[#0F172A] dark:hover:text-[#F1F5FC] transition-colors"
            >
              Security
            </a>
          </div>

          <div className="font-light">© 2026 Cortex Chats</div>
        </div>
      </footer>
    </div>
  );
};

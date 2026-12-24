import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { interpolateTemplate } from '../../runtime/capabilities/expressionEngine';

/* ---------------- 1. COLOR & GRADIENT CHOOSING ENGINE ---------------- */

export interface ColorEnginePreset {
  name: string;
  colors: string[];
  angle?: number;
  type?: 'linear' | 'radial';
}

const DEFAULT_PRESETS: ColorEnginePreset[] = [
  { name: 'Aurora Borealis', colors: ['#06B6D4', '#3B82F6', '#8B5CF6'], angle: 135 },
  { name: 'Sunset Bloom', colors: ['#F97316', '#EC4899', '#8B5CF6'], angle: 120 },
  { name: 'Emerald Mirage', colors: ['#10B981', '#06B6D4', '#3B82F6'], angle: 150 },
  { name: 'Cosmic Violet', colors: ['#6366F1', '#8B5CF6', '#D946EF'], angle: 135 },
  { name: 'Golden Amber', colors: ['#F59E0B', '#EF4444', '#7C3AED'], angle: 45 },
  { name: 'Nordic Frost', colors: ['#0EA5E9', '#6366F1', '#1E293B'], angle: 180 },
  { name: 'Tokyo Midnight', colors: ['#1E1B4B', '#4338CA', '#06B6D4'], angle: 160 },
  { name: 'Cyberpunk Neon', colors: ['#00F2FE', '#4FACFE', '#FA709A'], angle: 90 },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

function calculateLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const val = c / 255;
    return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function getContrastRatio(hex: string, backgroundHex = '#FFFFFF'): number {
  const [r1, g1, b1] = hexToRgb(hex);
  const [r2, g2, b2] = hexToRgb(backgroundHex);
  const l1 = calculateLuminance(r1, g1, b1);
  const l2 = calculateLuminance(r2, g2, b2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export const ColorEngineWidget: React.FC<{
  title?: string;
  subtitle?: string;
  initialColors?: string[];
  initialAngle?: number;
  presets?: ColorEnginePreset[];
  state?: Record<string, any>;
  headingFontFamily?: string;
}> = ({
  title,
  subtitle,
  initialColors,
  initialAngle = 135,
  presets,
  state = {},
  headingFontFamily,
}) => {
  const paletteList = presets && presets.length > 0 ? presets : DEFAULT_PRESETS;
  const [colors, setColors] = useState<string[]>(() =>
    initialColors && initialColors.length >= 2 ? initialColors : paletteList[0].colors
  );
  const [angle, setAngle] = useState<number>(initialAngle);
  const [gradientType, setGradientType] = useState<'linear' | 'radial'>('linear');
  const [copiedCss, setCopiedCss] = useState(false);
  const [copiedHexIdx, setCopiedHexIdx] = useState<number | null>(null);

  const cssValue = useMemo(() => {
    if (gradientType === 'radial') {
      return `radial-gradient(circle at center, ${colors.join(', ')})`;
    }
    return `linear-gradient(${angle}deg, ${colors.join(', ')})`;
  }, [gradientType, angle, colors]);

  const copyCss = () => {
    navigator.clipboard?.writeText(`background: ${cssValue};`).catch(() => {});
    setCopiedCss(true);
    setTimeout(() => setCopiedCss(false), 1600);
  };

  const copyHex = (hex: string, idx: number) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHexIdx(idx);
    setTimeout(() => setCopiedHexIdx(null), 1400);
  };

  const updateColorAt = (idx: number, newHex: string) => {
    setColors((prev) => {
      const copy = [...prev];
      copy[idx] = newHex;
      return copy;
    });
  };

  const addColorStop = () => {
    if (colors.length >= 5) return;
    setColors((prev) => [...prev, '#A855F7']);
  };

  const removeColorStop = (idx: number) => {
    if (colors.length <= 2) return;
    setColors((prev) => prev.filter((_, i) => i !== idx));
  };

  const applyPreset = (p: ColorEnginePreset) => {
    setColors(p.colors);
    if (p.angle !== undefined) setAngle(p.angle);
    if (p.type) setGradientType(p.type);
  };

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4 sm:p-5 space-y-4 text-[var(--foreground)]">
      {(title || subtitle) && (
        <div className="space-y-0.5">
          {title && (
            <h3
              className="text-[17px] sm:text-[19px] font-bold tracking-tight text-[var(--foreground)]"
              style={headingFontFamily ? { fontFamily: headingFontFamily } : undefined}
            >
              {title}
            </h3>
          )}
          {subtitle && <p className="text-[12px] text-[var(--muted)]">{subtitle}</p>}
        </div>
      )}

      {/* Live Gradient Hero Viewport */}
      <div
        className="group relative h-[140px] sm:h-[160px] w-full overflow-hidden rounded-xl border border-[var(--border)] shadow-sm transition-all duration-300 flex items-center justify-center p-4 text-center"
        style={{ background: cssValue }}
      >
        <div className="rounded-lg bg-black/60 px-3.5 py-2 backdrop-blur-md text-white border border-white/10 max-w-[90%] space-y-1">
          <div className="text-[12.5px] font-semibold tracking-wide">Live Visual Preview</div>
          <div className="font-mono text-[11px] opacity-85 truncate max-w-full">
            {cssValue}
          </div>
        </div>

        <button
          type="button"
          onClick={copyCss}
          className="absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-lg bg-black/70 px-2.5 py-1 text-[11.5px] font-medium text-white backdrop-blur-md hover:bg-black/85 cursor-pointer transition-colors"
        >
          {copiedCss ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span>CSS Copied!</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy CSS</span>
            </>
          )}
        </button>
      </div>

      {/* Controls & Angle Slider */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11.5px] text-[var(--muted)]">
            <span className="font-medium text-[var(--foreground)]">Gradient Angle</span>
            <span className="font-mono tabular-nums">{angle}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={360}
            step={5}
            value={angle}
            onChange={(e) => setAngle(Number(e.target.value))}
            className="w-full accent-[#3B82F6] cursor-pointer"
          />
        </div>

        <div className="space-y-2">
          <div className="text-[11.5px] font-medium text-[var(--foreground)]">
            Gradient Style
          </div>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[var(--surface)] border border-[var(--border)]">
            <button
              type="button"
              onClick={() => setGradientType('linear')}
              className={`rounded-md py-1 text-[11.5px] font-medium cursor-pointer transition-colors ${
                gradientType === 'linear'
                  ? 'bg-[#3B82F6] text-white shadow-xs'
                  : 'text-[var(--muted)] hover:text-[var(--foreground)]'
              }`}
            >
              Linear
            </button>
            <button
              type="button"
              onClick={() => setGradientType('radial')}
              className={`rounded-md py-1 text-[11.5px] font-medium cursor-pointer transition-colors ${
                gradientType === 'radial'
                  ? 'bg-[#3B82F6] text-white shadow-xs'
                  : 'text-[var(--muted)] hover:text-[var(--foreground)]'
              }`}
            >
              Radial
            </button>
          </div>
        </div>
      </div>

      {/* Color Stops Row */}
      <div className="space-y-2 pt-1 border-t border-[var(--border)]">
        <div className="flex items-center justify-between text-[11.5px]">
          <span className="font-medium text-[var(--foreground)]">Palette Color Stops</span>
          {colors.length < 5 && (
            <button
              type="button"
              onClick={addColorStop}
              className="text-[#3B82F6] hover:underline font-medium cursor-pointer"
            >
              + Add Color Stop
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {colors.map((hex, idx) => {
            const contrastOnWhite = getContrastRatio(hex, '#FFFFFF');
            const passAA = contrastOnWhite >= 4.5;
            return (
              <div
                key={idx}
                className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2"
              >
                <input
                  type="color"
                  value={hex}
                  onChange={(e) => updateColorAt(idx, e.target.value)}
                  className="h-8 w-8 cursor-pointer rounded-lg border border-[var(--border)] bg-transparent p-0"
                />
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => copyHex(hex, idx)}
                    className="block font-mono text-[11.5px] font-semibold uppercase text-[var(--foreground)] hover:text-[#3B82F6] cursor-pointer"
                    title="Click to copy hex"
                  >
                    {copiedHexIdx === idx ? 'Copied!' : hex}
                  </button>
                  <div className="flex items-center gap-1 text-[10px] text-[var(--muted)]">
                    <span>{contrastOnWhite}:1</span>
                    <span
                      className={`px-1 rounded-xs font-semibold ${
                        passAA
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {passAA ? 'AA' : 'Low'}
                    </span>
                  </div>
                </div>
                {colors.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeColorStop(idx)}
                    className="text-[var(--muted)] hover:text-red-500 p-1 cursor-pointer"
                    title="Remove stop"
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Preset Inspirations */}
      <div className="space-y-2 pt-1 border-t border-[var(--border)]">
        <span className="text-[11.5px] font-medium text-[var(--foreground)]">
          Curated Studio Presets
        </span>
        <div className="flex flex-wrap gap-1.5">
          {paletteList.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => applyPreset(preset)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--foreground)] hover:border-[#3B82F6] cursor-pointer transition-colors"
            >
              <span
                className="h-3 w-3 rounded-full shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${preset.colors.join(', ')})`,
                }}
              />
              <span>{preset.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------- 2. GENERATIVE JAVASCRIPT & ANIMATION CANVAS ---------------- */

export const JsArtWidget: React.FC<{
  title?: string;
  subtitle?: string;
  mode?: 'particles' | 'waves' | 'spiral' | 'lissajous';
  accent?: string;
  height?: number;
  interactive?: boolean;
  headingFontFamily?: string;
}> = ({
  title,
  subtitle,
  mode = 'particles',
  accent = '#3B82F6',
  height = 240,
  interactive = true,
  headingFontFamily,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [currentMode, setCurrentMode] = useState<'particles' | 'waves' | 'spiral' | 'lissajous'>(mode);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = (canvas.width = canvas.offsetWidth * window.devicePixelRatio || 500);
    let h = (canvas.height = height * window.devicePixelRatio || 240);
    ctx.scale(window.devicePixelRatio || 1, window.devicePixelRatio || 1);

    const onResize = () => {
      if (!canvas) return;
      w = canvas.width = canvas.offsetWidth * window.devicePixelRatio || 500;
      h = canvas.height = height * window.devicePixelRatio || 240;
      ctx.scale(window.devicePixelRatio || 1, window.devicePixelRatio || 1);
    };
    window.addEventListener('resize', onResize);

    // Particle state
    const numParticles = 48;
    const particles = Array.from({ length: numParticles }, () => ({
      x: Math.random() * (canvas.offsetWidth || 500),
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 1.2,
      vy: (Math.random() - 0.5) * 1.2,
      radius: Math.random() * 2 + 1.5,
      hue: Math.random() * 60 + 190,
    }));

    let t = 0;

    const render = () => {
      const renderW = canvas.offsetWidth || 500;
      const renderH = height;

      ctx.clearRect(0, 0, renderW, renderH);

      if (currentMode === 'particles') {
        // Connect nearby particles
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (isPlaying) {
            p.x += p.vx * speed;
            p.y += p.vy * speed;
            if (p.x < 0 || p.x > renderW) p.vx *= -1;
            if (p.y < 0 || p.y > renderH) p.vy *= -1;
          }

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fillStyle = `hsl(${p.hue}, 90%, 65%)`;
          ctx.fill();

          for (let j = i + 1; j < particles.length; j++) {
            const p2 = particles[j];
            const dx = p.x - p2.x;
            const dy = p.y - p2.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 80) {
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.strokeStyle = `hsla(${p.hue}, 85%, 60%, ${1 - dist / 80})`;
              ctx.lineWidth = 0.8;
              ctx.stroke();
            }
          }
        }
      } else if (currentMode === 'waves') {
        const waveCount = 5;
        for (let k = 0; k < waveCount; k++) {
          ctx.beginPath();
          for (let x = 0; x <= renderW; x += 6) {
            const y =
              renderH / 2 +
              Math.sin(x * 0.015 + t * 0.04 * speed + k * 0.8) * (24 + k * 6) +
              Math.cos(x * 0.03 - t * 0.02 * speed) * 12;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = `hsl(${190 + k * 35}, 90%, ${55 + k * 5}%)`;
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }
      } else if (currentMode === 'spiral') {
        const cx = renderW / 2;
        const cy = renderH / 2;
        ctx.beginPath();
        const maxR = Math.min(renderW, renderH) * 0.44;
        for (let angle = 0; angle < Math.PI * 14; angle += 0.12) {
          const r = (angle / (Math.PI * 14)) * maxR;
          const x = cx + Math.cos(angle + t * 0.03 * speed) * r;
          const y = cy + Math.sin(angle + t * 0.03 * speed) * r;
          if (angle === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = '#8B5CF6';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (currentMode === 'lissajous') {
        const cx = renderW / 2;
        const cy = renderH / 2;
        const rx = renderW * 0.38;
        const ry = renderH * 0.38;
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 2 + 0.05; a += 0.03) {
          const x = cx + Math.sin(a * 3 + t * 0.03 * speed) * rx;
          const y = cy + Math.sin(a * 4) * ry;
          if (a === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = '#EC4899';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }

      if (isPlaying) t += 1;
      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', onResize);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying, speed, currentMode, height]);

  const downloadSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.download = `generative-art-${currentMode}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  };

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-4 sm:p-5 space-y-3.5 text-[var(--foreground)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h3
            className="text-[17px] sm:text-[19px] font-bold tracking-tight text-[var(--foreground)]"
            style={headingFontFamily ? { fontFamily: headingFontFamily } : undefined}
          >
            {title || 'Generative Animation Studio'}
          </h3>
          {subtitle && <p className="text-[12px] text-[var(--muted)]">{subtitle}</p>}
        </div>

        {interactive && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11.5px] font-medium hover:bg-[var(--surface-secondary)] cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Play</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={downloadSnapshot}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1.5 text-[11.5px] font-medium hover:bg-[var(--surface-secondary)] cursor-pointer"
              title="Download Snapshot PNG"
            >
              <Download className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Canvas viewport */}
      <div
        className="relative w-full overflow-hidden rounded-xl border border-[var(--border)] bg-slate-950 shadow-inner"
        style={{ height }}
      >
        <canvas ref={canvasRef} className="h-full w-full block" />
      </div>

      {/* Interactive Controls */}
      {interactive && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[11.5px]">
          <div className="flex items-center gap-1 bg-[var(--surface)] p-1 rounded-lg border border-[var(--border)]">
            {(['particles', 'waves', 'spiral', 'lissajous'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setCurrentMode(m)}
                className={`rounded-md px-2 py-0.5 capitalize cursor-pointer transition-colors ${
                  currentMode === m
                    ? 'bg-[#3B82F6] text-white font-medium shadow-xs'
                    : 'text-[var(--muted)] hover:text-[var(--foreground)]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-[var(--muted)]">
            <span>Speed:</span>
            <input
              type="range"
              min={0.2}
              max={2.5}
              step={0.1}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-24 accent-[#3B82F6] cursor-pointer"
            />
            <span className="font-mono tabular-nums">{speed.toFixed(1)}x</span>
          </div>
        </div>
      )}
    </div>
  );
};

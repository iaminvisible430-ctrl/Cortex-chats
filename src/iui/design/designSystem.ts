import type { CSSProperties } from 'react';

export type IUIFontPreset =
  | 'sans'
  | 'display'
  | 'serif'
  | 'editorial'
  | 'mono'
  | 'rounded'
  | 'geometric'
  | 'handwritten';

export type IUIPalettePreset =
  | 'monochrome'
  | 'ocean'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'violet'
  | 'indigo'
  | 'forest'
  | 'sunset'
  | 'paper'
  | 'midnight'
  | 'slate';

export type IUIStylePreset =
  | 'minimal'
  | 'bordered'
  | 'elevated'
  | 'glass'
  | 'editorial'
  | 'bold'
  | 'soft';

export type IUIRadiusPreset = 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
export type IUIDensityPreset = 'compact' | 'normal' | 'airy';

export interface IUIDesignSpec {
  font?: IUIFontPreset | string;
  headingFont?: IUIFontPreset | string;
  palette?: IUIPalettePreset | string;
  style?: IUIStylePreset | string;
  radius?: IUIRadiusPreset | string;
  density?: IUIDensityPreset | string;
  align?: 'left' | 'center' | 'right';
  accent?: string;
  background?: string;
  foreground?: string;
  surface?: string;
  border?: string;
}

export interface ResolvedPaletteTokens {
  background: string;
  foreground: string;
  surface: string;
  surfaceSecondary: string;
  border: string;
  muted: string;
  accent: string;
  accentFg: string;
}

export const IUI_FONT_STACKS: Record<IUIFontPreset, string> = {
  sans: '"Manrope", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  display: '"Space Grotesk", "Outfit", sans-serif',
  serif: '"Newsreader", Georgia, "Times New Roman", serif',
  editorial: '"Newsreader", Georgia, serif',
  mono: '"JetBrains Mono", "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace',
  rounded: '"Plus Jakarta Sans", "Outfit", -apple-system, sans-serif',
  geometric: '"Space Grotesk", "Outfit", sans-serif',
  handwritten: '"Caveat", "Segoe Print", cursive',
};

const FONT_ALIASES: Record<string, IUIFontPreset> = {
  sans: 'sans',
  default: 'sans',
  modern: 'sans',
  manrope: 'sans',
  inter: 'sans',
  display: 'display',
  space: 'display',
  'space-grotesk': 'display',
  spacegrotesk: 'display',
  outfit: 'display',
  heading: 'display',
  serif: 'serif',
  newsreader: 'serif',
  georgia: 'serif',
  classic: 'serif',
  editorial: 'editorial',
  book: 'editorial',
  magazine: 'editorial',
  mono: 'mono',
  monospace: 'mono',
  code: 'mono',
  tech: 'mono',
  jetbrains: 'mono',
  rounded: 'rounded',
  friendly: 'rounded',
  jakarta: 'rounded',
  soft: 'rounded',
  geometric: 'geometric',
  futuristic: 'geometric',
  handwritten: 'handwritten',
  hand: 'handwritten',
  script: 'handwritten',
  caveat: 'handwritten',
  note: 'handwritten',
  sketch: 'handwritten',
};

export const IUI_PALETTES: Record<
  IUIPalettePreset,
  { light: ResolvedPaletteTokens; dark: ResolvedPaletteTokens }
> = {
  monochrome: {
    light: {
      background: '#ffffff',
      foreground: '#111111',
      surface: '#f5f5f5',
      surfaceSecondary: '#ececec',
      border: '#e2e2e2',
      muted: '#666666',
      accent: '#111111',
      accentFg: '#ffffff',
    },
    dark: {
      background: '#0f0f10',
      foreground: '#f4f4f5',
      surface: '#19191b',
      surfaceSecondary: '#242427',
      border: '#323236',
      muted: '#a1a1aa',
      accent: '#f4f4f5',
      accentFg: '#0f0f10',
    },
  },
  ocean: {
    light: {
      background: '#f8fcff',
      foreground: '#0c2233',
      surface: '#eef7fc',
      surfaceSecondary: '#ddeef8',
      border: '#c5e0ef',
      muted: '#4a6b82',
      accent: '#0284c7',
      accentFg: '#ffffff',
    },
    dark: {
      background: '#07131d',
      foreground: '#e6f4fc',
      surface: '#0c1f2e',
      surfaceSecondary: '#142d40',
      border: '#1f4159',
      muted: '#89adc4',
      accent: '#38bdf8',
      accentFg: '#06121b',
    },
  },
  emerald: {
    light: {
      background: '#f7fdf9',
      foreground: '#0b291d',
      surface: '#ebf9f1',
      surfaceSecondary: '#d8f3e4',
      border: '#bde6cf',
      muted: '#3f6d56',
      accent: '#059669',
      accentFg: '#ffffff',
    },
    dark: {
      background: '#071611',
      foreground: '#e5f8ef',
      surface: '#0d221b',
      surfaceSecondary: '#153127',
      border: '#20473a',
      muted: '#84b59e',
      accent: '#34d399',
      accentFg: '#06150f',
    },
  },
  amber: {
    light: {
      background: '#fffdf7',
      foreground: '#2b1c07',
      surface: '#fef6e4',
      surfaceSecondary: '#fdecc4',
      border: '#f3d796',
      muted: '#7c5f2d',
      accent: '#d97706',
      accentFg: '#ffffff',
    },
    dark: {
      background: '#161108',
      foreground: '#fef3da',
      surface: '#221a0c',
      surfaceSecondary: '#302512',
      border: '#473619',
      muted: '#bfa476',
      accent: '#fbbf24',
      accentFg: '#191206',
    },
  },
  rose: {
    light: {
      background: '#fff9fa',
      foreground: '#2d111a',
      surface: '#fdeef2',
      surfaceSecondary: '#fbdce5',
      border: '#f2c1cf',
      muted: '#845060',
      accent: '#e11d48',
      accentFg: '#ffffff',
    },
    dark: {
      background: '#170a0f',
      foreground: '#fce7ee',
      surface: '#241018',
      surfaceSecondary: '#331722',
      border: '#4c2332',
      muted: '#c28ca0',
      accent: '#fb7185',
      accentFg: '#19080e',
    },
  },
  violet: {
    light: {
      background: '#faf8ff',
      foreground: '#1e1338',
      surface: '#f2edff',
      surfaceSecondary: '#e5dcff',
      border: '#d3c4fb',
      muted: '#665491',
      accent: '#7c3aed',
      accentFg: '#ffffff',
    },
    dark: {
      background: '#100c1f',
      foreground: '#f0ebff',
      surface: '#19132e',
      surfaceSecondary: '#241c40',
      border: '#372b5e',
      muted: '#a495cc',
      accent: '#a78bfa',
      accentFg: '#0f0a1d',
    },
  },
  indigo: {
    light: {
      background: '#f8f9ff',
      foreground: '#121836',
      surface: '#eef1ff',
      surfaceSecondary: '#dfe4ff',
      border: '#c6cff7',
      muted: '#505b8a',
      accent: '#4f46e5',
      accentFg: '#ffffff',
    },
    dark: {
      background: '#0a0e1f',
      foreground: '#e9ecff',
      surface: '#121730',
      surfaceSecondary: '#1c2345',
      border: '#2c3663',
      muted: '#93a0cf',
      accent: '#818cf8',
      accentFg: '#090c1c',
    },
  },
  forest: {
    light: {
      background: '#f6f8f4',
      foreground: '#172215',
      surface: '#ebf0e7',
      surfaceSecondary: '#dce5d6',
      border: '#c2d1b8',
      muted: '#4d6146',
      accent: '#2f6f3e',
      accentFg: '#ffffff',
    },
    dark: {
      background: '#0c130b',
      foreground: '#e8f0e4',
      surface: '#141f12',
      surfaceSecondary: '#1d2d1a',
      border: '#2e452a',
      muted: '#8fa889',
      accent: '#6ee787',
      accentFg: '#0b1409',
    },
  },
  sunset: {
    light: {
      background: '#fffaf7',
      foreground: '#2b160e',
      surface: '#fff0e8',
      surfaceSecondary: '#fde0cf',
      border: '#f3c3a9',
      muted: '#84543d',
      accent: '#ea580c',
      accentFg: '#ffffff',
    },
    dark: {
      background: '#180d08',
      foreground: '#ffede3',
      surface: '#26140d',
      surfaceSecondary: '#361d14',
      border: '#522d20',
      muted: '#c79782',
      accent: '#fb923c',
      accentFg: '#1b0d06',
    },
  },
  paper: {
    light: {
      background: '#faf6ef',
      foreground: '#221d17',
      surface: '#f2ebe0',
      surfaceSecondary: '#e8decf',
      border: '#d6c9b6',
      muted: '#6e6253',
      accent: '#8a5a2b',
      accentFg: '#fffdf9',
    },
    dark: {
      background: '#171410',
      foreground: '#f2ebe0',
      surface: '#221e18',
      surfaceSecondary: '#2f2921',
      border: '#443b30',
      muted: '#afa18d',
      accent: '#d4a373',
      accentFg: '#17130e',
    },
  },
  midnight: {
    light: {
      background: '#f5f7fb',
      foreground: '#0f172a',
      surface: '#e9eef6',
      surfaceSecondary: '#dae3f0',
      border: '#c2cfe2',
      muted: '#4b5c77',
      accent: '#1e3a8a',
      accentFg: '#ffffff',
    },
    dark: {
      background: '#050811',
      foreground: '#e9eef8',
      surface: '#0c1222',
      surfaceSecondary: '#151e36',
      border: '#233154',
      muted: '#8697b8',
      accent: '#60a5fa',
      accentFg: '#050a16',
    },
  },
  slate: {
    light: {
      background: '#f8fafc',
      foreground: '#0f172a',
      surface: '#f1f5f9',
      surfaceSecondary: '#e2e8f0',
      border: '#cbd5e1',
      muted: '#475569',
      accent: '#334155',
      accentFg: '#ffffff',
    },
    dark: {
      background: '#0b0f17',
      foreground: '#f1f5f9',
      surface: '#131a26',
      surfaceSecondary: '#1e2736',
      border: '#2d3a4f',
      muted: '#94a3b8',
      accent: '#cbd5e1',
      accentFg: '#0b0f17',
    },
  },
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;

export function sanitizeHexColor(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed : undefined;
}

export function resolveFontPreset(raw: unknown): IUIFontPreset | undefined {
  if (typeof raw !== 'string') return undefined;
  const key = raw.trim().toLowerCase().replace(/\s+/g, '-');
  return FONT_ALIASES[key];
}

export function resolvePalettePreset(raw: unknown): IUIPalettePreset | undefined {
  if (typeof raw !== 'string') return undefined;
  const key = raw.trim().toLowerCase();
  if (Object.prototype.hasOwnProperty.call(IUI_PALETTES, key)) {
    return key as IUIPalettePreset;
  }
  const aliases: Record<string, IUIPalettePreset> = {
    blue: 'ocean',
    sky: 'ocean',
    cyan: 'ocean',
    teal: 'emerald',
    green: 'emerald',
    gold: 'amber',
    yellow: 'amber',
    orange: 'sunset',
    coral: 'sunset',
    red: 'rose',
    pink: 'rose',
    purple: 'violet',
    lavender: 'violet',
    cream: 'paper',
    warm: 'paper',
    sepia: 'paper',
    editorial: 'paper',
    navy: 'midnight',
    cyber: 'ocean',
    mono: 'monochrome',
    bw: 'monochrome',
    neutral: 'slate',
  };
  return aliases[key];
}

export function sanitizeDesignSpec(raw: unknown): IUIDesignSpec | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const out: IUIDesignSpec = {};

  const font = resolveFontPreset(obj.font || obj.fontFamily);
  if (font) out.font = font;

  const headingFont = resolveFontPreset(obj.headingFont || obj.displayFont);
  if (headingFont) out.headingFont = headingFont;

  const palette = resolvePalettePreset(obj.palette || obj.theme || obj.colorScheme);
  if (palette) out.palette = palette;

  if (typeof obj.style === 'string') {
    const s = obj.style.trim().toLowerCase();
    if (['minimal', 'bordered', 'elevated', 'glass', 'editorial', 'bold', 'soft'].includes(s)) {
      out.style = s;
    }
  }

  if (typeof obj.radius === 'string') {
    const r = obj.radius.trim().toLowerCase();
    if (['none', 'sm', 'md', 'lg', 'xl', '2xl'].includes(r)) {
      out.radius = r;
    }
  }

  if (typeof obj.density === 'string') {
    const d = obj.density.trim().toLowerCase();
    if (['compact', 'normal', 'airy'].includes(d)) {
      out.density = d;
    }
  }

  if (obj.align === 'left' || obj.align === 'center' || obj.align === 'right') {
    out.align = obj.align;
  }

  const accent = sanitizeHexColor(obj.accent || obj.accentColor);
  if (accent) out.accent = accent;
  const background = sanitizeHexColor(obj.background || obj.bg);
  if (background) out.background = background;
  const foreground = sanitizeHexColor(obj.foreground || obj.fg || obj.color);
  if (foreground) out.foreground = foreground;
  const surface = sanitizeHexColor(obj.surface);
  if (surface) out.surface = surface;
  const border = sanitizeHexColor(obj.border || obj.borderColor);
  if (border) out.border = border;

  return Object.keys(out).length > 0 ? out : undefined;
}

const RADIUS_CLASS_MAP: Record<string, string> = {
  none: 'rounded-none',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  '2xl': 'rounded-2xl',
};

const RADIUS_PX_MAP: Record<string, string> = {
  none: '0px',
  sm: '4px',
  md: '6px',
  lg: '10px',
  xl: '14px',
  '2xl': '18px',
};

function contrastForHex(hex: string): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62 ? '#0f172a' : '#ffffff';
}

export function resolveIUIDesign(spec: IUIDesignSpec | undefined, isDark: boolean) {
  const paletteKey = resolvePalettePreset(spec?.palette) || 'monochrome';
  const baseTokens = IUI_PALETTES[paletteKey][isDark ? 'dark' : 'light'];

  const accent = sanitizeHexColor(spec?.accent) || baseTokens.accent;
  const accentFg = sanitizeHexColor(spec?.accent)
    ? contrastForHex(accent)
    : baseTokens.accentFg;

  const tokens: ResolvedPaletteTokens = {
    background: sanitizeHexColor(spec?.background) || baseTokens.background,
    foreground: sanitizeHexColor(spec?.foreground) || baseTokens.foreground,
    surface: sanitizeHexColor(spec?.surface) || baseTokens.surface,
    surfaceSecondary: baseTokens.surfaceSecondary,
    border: sanitizeHexColor(spec?.border) || baseTokens.border,
    muted: baseTokens.muted,
    accent,
    accentFg,
  };

  const fontPreset = resolveFontPreset(spec?.font);
  const headingPreset = resolveFontPreset(spec?.headingFont) || fontPreset;

  const fontFamily = fontPreset ? IUI_FONT_STACKS[fontPreset] : undefined;
  const headingFontFamily = headingPreset ? IUI_FONT_STACKS[headingPreset] : undefined;

  const radiusKey = spec?.radius || 'lg';
  const radiusClass = RADIUS_CLASS_MAP[radiusKey] || 'rounded-lg';
  const radiusPx = RADIUS_PX_MAP[radiusKey] || '10px';

  const densityPad =
    spec?.density === 'airy' ? 'p-3.5 sm:p-4' : spec?.density === 'compact' ? 'p-2' : 'p-2.5 sm:p-3';

  const hasCustomSurface = Boolean(
    spec?.palette || spec?.accent || spec?.background || spec?.foreground || spec?.surface || spec?.style
  );

  let styleClass = '';
  switch (spec?.style) {
    case 'glass':
      styleClass = `backdrop-blur-xl border border-[var(--border)]/80 bg-[var(--surface)]/75 shadow-[0_8px_30px_rgba(0,0,0,0.12)] ${densityPad}`;
      break;
    case 'elevated':
      styleClass = `border border-[var(--border)] bg-[var(--background)] shadow-[0_8px_28px_rgba(0,0,0,0.10)] ${densityPad}`;
      break;
    case 'editorial':
      styleClass = `border-l-2 border-l-[var(--accent)] border-y border-r border-[var(--border)] bg-[var(--background)] ${densityPad}`;
      break;
    case 'bold':
      styleClass = `border-2 border-[var(--accent)] bg-[var(--surface)] ${densityPad}`;
      break;
    case 'soft':
      styleClass = `border border-transparent bg-[var(--surface)] ${densityPad}`;
      break;
    case 'bordered':
      styleClass = `border border-[var(--border)] bg-[var(--background)] ${densityPad}`;
      break;
    case 'minimal':
      styleClass = 'p-0';
      break;
    default:
      styleClass = hasCustomSurface
        ? `border border-[var(--border)] bg-[var(--background)] ${densityPad}`
        : '';
      break;
  }

  const alignClass =
    spec?.align === 'center' ? 'text-center' : spec?.align === 'right' ? 'text-right' : '';

  const styleVars: CSSProperties = {
    ...(hasCustomSurface
      ? ({
          '--background': tokens.background,
          '--foreground': tokens.foreground,
          '--surface': tokens.surface,
          '--surface-secondary': tokens.surfaceSecondary,
          '--border': tokens.border,
          '--muted': tokens.muted,
          '--accent': tokens.accent,
          '--accent-fg': tokens.accentFg,
          color: tokens.foreground,
        } as CSSProperties)
      : {}),
    ...(fontFamily ? { fontFamily } : {}),
  };

  return {
    tokens,
    fontPreset,
    headingPreset,
    fontFamily: fontFamily || IUI_FONT_STACKS.sans,
    headingFontFamily: headingFontFamily || fontFamily || IUI_FONT_STACKS.sans,
    hasCustomFont: Boolean(fontFamily),
    hasCustomSurface,
    radiusClass,
    radiusPx,
    styleClass,
    alignClass,
    styleVars,
    wrapperClass: [
      hasCustomSurface && spec?.style !== 'minimal' ? radiusClass : '',
      styleClass,
      alignClass,
    ]
      .filter(Boolean)
      .join(' '),
  };
}

export const GOOGLE_FONTS_SANDBOX_URL =
  'https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&family=IBM+Plex+Mono:wght@400;500&family=JetBrains+Mono:wght@400;500&family=Manrope:wght@300;400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&family=Outfit:wght@300;400;500&family=Plus+Jakarta+Sans:wght@400;500;600&family=Space+Grotesk:wght@400;500;600&display=swap';

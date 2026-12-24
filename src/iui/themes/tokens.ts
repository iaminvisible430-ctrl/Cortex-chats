export const IUI_THEME_TOKENS = {
  light: {
    background: '#ffffff',
    foreground: '#171717',
    surface: '#f5f5f5',
    surfaceSecondary: '#eeeeee',
    border: '#e4e4e4',
    muted: '#737373',
    accent: '#171717',
  },
  dark: {
    background: '#101010',
    foreground: '#f5f5f5',
    surface: '#1b1b1b',
    surfaceSecondary: '#262626',
    border: '#343434',
    muted: '#a3a3a3',
    accent: '#ffffff',
  },
} as const;

export const IUI_CHART_MONOCHROME_SERIES = [
  'var(--accent)',
  'color-mix(in srgb, var(--foreground) 68%, transparent)',
  'color-mix(in srgb, var(--foreground) 46%, transparent)',
  'color-mix(in srgb, var(--foreground) 30%, transparent)',
  'color-mix(in srgb, var(--foreground) 18%, transparent)',
] as const;

import type { CSSProperties } from 'react';

export interface ThemeColors {
  bg: string;
  surface: string;
  fg: string;
  muted: string;
  line: string;
  accent: string;
  accentFg: string;
  soft: string;
  highlight: string;
}

export type ThemeCardStyle = 'flat' | 'soft' | 'outline';
export type ThemeDecor = 'none' | 'dots' | 'grid' | 'scan' | 'rules';

export interface Theme {
  id: string;
  name: string;
  blurb: string;
  dark: boolean;
  colors: ThemeColors;
  headingFont: string;
  bodyFont: string;
  monoFont: string;
  radius: number;
  headingWeight: number;
  headingTracking: string;
  headingCase: 'none' | 'uppercase';
  headingVariation?: string;
  bodyLineHeight: number;
  labelFont: 'body' | 'mono';
  labelCase: 'none' | 'uppercase';
  cardStyle: ThemeCardStyle;
  decor: ThemeDecor;
}

const SANS =
  "'Inter Variable', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";
const DISPLAY =
  "'Bricolage Grotesque Variable', 'Bricolage Grotesque', 'Inter Variable', ui-sans-serif, system-ui, sans-serif";
const GROTESK =
  "'Space Grotesk Variable', 'Space Grotesk', 'Inter Variable', ui-sans-serif, system-ui, sans-serif";
const SERIF_NEWS = "'Newsreader Variable', 'Newsreader', 'Iowan Old Style', Georgia, serif";
const SERIF_SOFT =
  "'Fraunces Variable', 'Fraunces', 'Newsreader Variable', Georgia, 'Times New Roman', serif";
const MONO =
  "'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace";

/**
 * Nine document identities. A theme is more than a palette: it carries its own
 * typography, case, surface treatment, background texture and label voice, so
 * a deck, a site and a doc all inherit the same strong point of view.
 */
export const THEMES: Theme[] = [
  {
    id: 'modern',
    name: 'Modern',
    blurb: 'Clean, confident, alive',
    dark: false,
    colors: {
      bg: '#ffffff',
      surface: '#f5f7fb',
      fg: '#14161c',
      muted: '#5f6673',
      line: '#e6e9f0',
      accent: '#2f4cf0',
      accentFg: '#ffffff',
      soft: '#edf1ff',
      highlight: '#ffefbf',
    },
    headingFont: DISPLAY,
    bodyFont: SANS,
    monoFont: MONO,
    radius: 12,
    headingWeight: 660,
    headingTracking: '-0.038em',
    headingCase: 'none',
    bodyLineHeight: 1.6,
    labelFont: 'body',
    labelCase: 'uppercase',
    cardStyle: 'soft',
    decor: 'none',
  },
  {
    id: 'minimal',
    name: 'Minimal',
    blurb: 'Nothing extra',
    dark: false,
    colors: {
      bg: '#ffffff',
      surface: '#f5f5f3',
      fg: '#101010',
      muted: '#6f6f6c',
      line: '#e7e7e4',
      accent: '#101010',
      accentFg: '#ffffff',
      soft: '#f2f2ef',
      highlight: '#eee7c9',
    },
    headingFont: SANS,
    bodyFont: SANS,
    monoFont: MONO,
    radius: 2,
    headingWeight: 520,
    headingTracking: '-0.038em',
    headingCase: 'none',
    bodyLineHeight: 1.58,
    labelFont: 'body',
    labelCase: 'uppercase',
    cardStyle: 'flat',
    decor: 'none',
  },
  {
    id: 'editorial',
    name: 'Editorial',
    blurb: 'Warm paper, real type',
    dark: false,
    colors: {
      bg: '#f8f3e9',
      surface: '#f1e9da',
      fg: '#201b14',
      muted: '#6d6355',
      line: '#e2d6c3',
      accent: '#8a3b2e',
      accentFg: '#fff8f1',
      soft: '#f0e2d0',
      highlight: '#f1dfa2',
    },
    headingFont: SERIF_SOFT,
    bodyFont: SERIF_NEWS,
    monoFont: MONO,
    radius: 4,
    headingWeight: 520,
    headingTracking: '-0.022em',
    headingCase: 'none',
    headingVariation: "'SOFT' 40, 'WONK' 1, 'opsz' 72",
    bodyLineHeight: 1.7,
    labelFont: 'body',
    labelCase: 'uppercase',
    cardStyle: 'outline',
    decor: 'none',
  },
  {
    id: 'tide',
    name: 'Tide',
    blurb: 'Cool, flat, unhurried',
    dark: false,
    colors: {
      bg: '#f2f9fa',
      surface: '#e3f1f2',
      fg: '#0a2c33',
      muted: '#4e6e74',
      line: '#d2e5e7',
      accent: '#0f93a6',
      accentFg: '#ffffff',
      soft: '#dff2f3',
      highlight: '#c9e9e3',
    },
    headingFont: SANS,
    bodyFont: SANS,
    monoFont: MONO,
    radius: 10,
    headingWeight: 640,
    headingTracking: '-0.03em',
    headingCase: 'none',
    bodyLineHeight: 1.63,
    labelFont: 'body',
    labelCase: 'uppercase',
    cardStyle: 'soft',
    decor: 'none',
  },
  {
    id: 'noir',
    name: 'Noir',
    blurb: 'Black tie, brass light',
    dark: true,
    colors: {
      bg: '#0a0a0b',
      surface: '#141413',
      fg: '#f1ece2',
      muted: '#9a9386',
      line: '#26241f',
      accent: '#d6b878',
      accentFg: '#15120b',
      soft: '#1d1a14',
      highlight: '#4a3c1d',
    },
    headingFont: SANS,
    bodyFont: SANS,
    monoFont: MONO,
    radius: 4,
    headingWeight: 620,
    headingTracking: '-0.032em',
    headingCase: 'none',
    bodyLineHeight: 1.62,
    labelFont: 'mono',
    labelCase: 'uppercase',
    cardStyle: 'outline',
    decor: 'none',
  },
  {
    id: 'midnight',
    name: 'Midnight',
    blurb: 'After hours, electric',
    dark: true,
    colors: {
      bg: '#070b18',
      surface: '#0e1426',
      fg: '#e8ecfa',
      muted: '#8892b0',
      line: '#1b2440',
      accent: '#7c8cff',
      accentFg: '#080b16',
      soft: '#141c36',
      highlight: '#1e3a4a',
    },
    headingFont: GROTESK,
    bodyFont: SANS,
    monoFont: MONO,
    radius: 10,
    headingWeight: 600,
    headingTracking: '-0.032em',
    headingCase: 'none',
    bodyLineHeight: 1.62,
    labelFont: 'mono',
    labelCase: 'uppercase',
    cardStyle: 'outline',
    decor: 'grid',
  },
  {
    id: 'terminal',
    name: 'Terminal',
    blurb: 'A page from the console',
    dark: true,
    colors: {
      bg: '#060906',
      surface: '#0b100b',
      fg: '#b9e0b9',
      muted: '#6d946f',
      line: '#172317',
      accent: '#61f28d',
      accentFg: '#041007',
      soft: '#0e1a10',
      highlight: '#23331a',
    },
    headingFont: MONO,
    bodyFont: MONO,
    monoFont: MONO,
    radius: 0,
    headingWeight: 500,
    headingTracking: '-0.01em',
    headingCase: 'none',
    bodyLineHeight: 1.6,
    labelFont: 'mono',
    labelCase: 'uppercase',
    cardStyle: 'flat',
    decor: 'scan',
  },
  {
    id: 'bloom',
    name: 'Bloom',
    blurb: 'A bright, playful bento',
    dark: false,
    colors: {
      bg: '#fffdf7',
      surface: '#ffffff',
      fg: '#211a24',
      muted: '#6f6376',
      line: '#f0e6ef',
      accent: '#7c5cff',
      accentFg: '#ffffff',
      soft: '#f3ecff',
      highlight: '#fff0b3',
    },
    headingFont: DISPLAY,
    bodyFont: SANS,
    monoFont: MONO,
    radius: 18,
    headingWeight: 760,
    headingTracking: '-0.045em',
    headingCase: 'none',
    bodyLineHeight: 1.6,
    labelFont: 'body',
    labelCase: 'uppercase',
    cardStyle: 'soft',
    decor: 'none',
  },
  {
    id: 'swiss',
    name: 'Swiss',
    blurb: 'Grid, ink and signal',
    dark: false,
    colors: {
      bg: '#f7f6f2',
      surface: '#ffffff',
      fg: '#0a0a0a',
      muted: '#5d5d5d',
      line: '#d9d7d0',
      accent: '#c92d19',
      accentFg: '#ffffff',
      soft: '#f0efea',
      highlight: '#ffd9d1',
    },
    headingFont: SANS,
    bodyFont: SANS,
    monoFont: MONO,
    radius: 0,
    headingWeight: 720,
    headingTracking: '-0.048em',
    headingCase: 'uppercase',
    bodyLineHeight: 1.55,
    labelFont: 'body',
    labelCase: 'uppercase',
    cardStyle: 'outline',
    decor: 'none',
  },
];

export const DEFAULT_THEME_ID = 'modern';

const THEME_ALIASES: Record<string, string> = {
  latte: 'editorial',
  ocean: 'tide',
  aurora: 'tide',
  sunset: 'bloom',
};

export function resolveThemeId(id: string | undefined | null): string {
  if (!id) return DEFAULT_THEME_ID;
  const alias = THEME_ALIASES[id] ?? id;
  return THEMES.some((theme) => theme.id === alias) ? alias : DEFAULT_THEME_ID;
}

export function themeById(id: string | undefined | null): Theme {
  const resolved = resolveThemeId(id);
  return THEMES.find((theme) => theme.id === resolved) ?? THEMES[0];
}

export type ThemeVars = CSSProperties & Record<`--nr-${string}`, string>;

function decorTokens(theme: Theme): { image: string; size: string } {
  const line = `color-mix(in srgb, ${theme.colors.line} 82%, transparent)`;
  switch (theme.decor) {
    case 'dots':
      return {
        image: `radial-gradient(circle, ${line} 1px, transparent 1.2px)`,
        size: '20px 20px',
      };
    case 'grid':
      return {
        image: `linear-gradient(to right, ${line} 1px, transparent 1px), linear-gradient(to bottom, ${line} 1px, transparent 1px)`,
        size: '32px 32px',
      };
    case 'scan':
      return {
        image: `repeating-linear-gradient(0deg, transparent 0 3px, color-mix(in srgb, ${theme.colors.fg} 5%, transparent) 3px 4px)`,
        size: 'auto',
      };
    case 'rules':
      return {
        image: `repeating-linear-gradient(180deg, transparent 0 31px, ${line} 31px 32px)`,
        size: 'auto',
      };
    default:
      return { image: 'none', size: 'auto' };
  }
}

/** All theme tokens travel with the document as inline CSS variables, so exports are portable. */
export function themeVars(theme: Theme): ThemeVars {
  const c = theme.colors;
  const decor = decorTokens(theme);
  const cardBg =
    theme.cardStyle === 'soft'
      ? c.surface
      : theme.cardStyle === 'outline'
        ? 'transparent'
        : 'transparent';
  const cardBorder =
    theme.cardStyle === 'outline'
      ? `1px solid ${c.line}`
      : theme.cardStyle === 'soft'
        ? `1px solid color-mix(in srgb, ${c.line} 60%, transparent)`
        : '1px solid transparent';
  const cardShadow = 'none';

  return {
    '--nr-bg': c.bg,
    '--nr-surface': c.surface,
    '--nr-fg': c.fg,
    '--nr-muted': c.muted,
    '--nr-line': c.line,
    '--nr-accent': c.accent,
    '--nr-accent-fg': c.accentFg,
    '--nr-soft': c.soft,
    '--nr-highlight': c.highlight,
    '--nr-font-heading': theme.headingFont,
    '--nr-font-body': theme.bodyFont,
    '--nr-font-mono': theme.monoFont,
    '--nr-font-label': theme.labelFont === 'mono' ? theme.monoFont : theme.bodyFont,
    '--nr-radius': `${theme.radius}px`,
    '--nr-heading-weight': String(theme.headingWeight),
    '--nr-heading-tracking': theme.headingTracking,
    '--nr-heading-case': theme.headingCase,
    '--nr-heading-variation': theme.headingVariation ?? 'normal',
    '--nr-label-case': theme.labelCase,
    '--nr-body-line': String(theme.bodyLineHeight),
    '--nr-card-bg': cardBg,
    '--nr-card-border': cardBorder,
    '--nr-card-shadow': cardShadow,
    '--nr-card-radius': `${theme.radius + 4}px`,
    '--nr-bg-image': decor.image,
    '--nr-bg-size': decor.size,
    colorScheme: theme.dark ? 'dark' : 'light',
  } as ThemeVars;
}

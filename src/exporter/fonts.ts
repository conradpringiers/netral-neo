import type { Theme } from '../model/themes';

type Loader = () => Promise<{ default: string }>;

interface Face {
  family: string;
  style: 'normal' | 'italic';
  weight: string;
  load: Loader;
}

const INTER_NORMAL = () =>
  import('@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?inline');
const INTER_ITALIC = () =>
  import('@fontsource-variable/inter/files/inter-latin-wght-italic.woff2?inline');
const BRICOLAGE = () =>
  import('@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2?inline');
const SPACE = () =>
  import('@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2?inline');
const FRAUNCES_NORMAL = () =>
  import('@fontsource-variable/fraunces/files/fraunces-latin-full-normal.woff2?inline');
const FRAUNCES_ITALIC = () =>
  import('@fontsource-variable/fraunces/files/fraunces-latin-full-italic.woff2?inline');
const NEWSREADER_NORMAL = () =>
  import('@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2?inline');
const NEWSREADER_ITALIC = () =>
  import('@fontsource-variable/newsreader/files/newsreader-latin-wght-italic.woff2?inline');
const INSTRUMENT_NORMAL = () =>
  import('@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2?inline');
const INSTRUMENT_ITALIC = () =>
  import('@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2?inline');
const MONO_NORMAL = () =>
  import('@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2?inline');
const MONO_ITALIC = () =>
  import('@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-italic.woff2?inline');

const FACES: Record<string, Face[]> = {
  inter: [
    { family: 'Inter Variable', style: 'normal', weight: '100 900', load: INTER_NORMAL },
    { family: 'Inter Variable', style: 'italic', weight: '100 900', load: INTER_ITALIC },
  ],
  bricolage: [
    { family: 'Bricolage Grotesque Variable', style: 'normal', weight: '200 800', load: BRICOLAGE },
  ],
  space: [{ family: 'Space Grotesk Variable', style: 'normal', weight: '300 700', load: SPACE }],
  fraunces: [
    { family: 'Fraunces Variable', style: 'normal', weight: '100 900', load: FRAUNCES_NORMAL },
    { family: 'Fraunces Variable', style: 'italic', weight: '100 900', load: FRAUNCES_ITALIC },
  ],
  newsreader: [
    { family: 'Newsreader Variable', style: 'normal', weight: '200 800', load: NEWSREADER_NORMAL },
    { family: 'Newsreader Variable', style: 'italic', weight: '200 800', load: NEWSREADER_ITALIC },
  ],
  instrument: [
    { family: 'Instrument Serif', style: 'normal', weight: '400', load: INSTRUMENT_NORMAL },
    { family: 'Instrument Serif', style: 'italic', weight: '400', load: INSTRUMENT_ITALIC },
  ],
  mono: [
    { family: 'JetBrains Mono Variable', style: 'normal', weight: '100 800', load: MONO_NORMAL },
    { family: 'JetBrains Mono Variable', style: 'italic', weight: '100 800', load: MONO_ITALIC },
  ],
};

function familyKey(stack: string): string | null {
  if (stack.includes('Bricolage Grotesque')) return 'bricolage';
  if (stack.includes('Space Grotesk')) return 'space';
  if (stack.includes('Fraunces')) return 'fraunces';
  if (stack.includes('Newsreader')) return 'newsreader';
  if (stack.includes('Instrument Serif')) return 'instrument';
  if (stack.includes('JetBrains Mono')) return 'mono';
  if (stack.includes('Inter')) return 'inter';
  return null;
}

/**
 * Embeds the exact font files the theme uses as data URLs, so an exported file
 * looks identical offline — no Google Fonts request, no silent fallback.
 */
export async function embedThemeFonts(theme: Theme): Promise<string> {
  const keys = new Set<string>();
  for (const stack of [theme.headingFont, theme.bodyFont, theme.monoFont]) {
    const key = familyKey(stack);
    if (key) keys.add(key);
  }

  const faces = [...keys].flatMap((key) => FACES[key] ?? []);
  const css = await Promise.all(
    faces.map(async (face) => {
      try {
        const module = await face.load();
        const url = module.default;
        if (!url || !url.startsWith('data:')) return '';
        return `@font-face{font-family:'${face.family}';font-style:${face.style};font-weight:${face.weight};font-display:swap;src:url("${url}") format('woff2');}`;
      } catch {
        return '';
      }
    }),
  );

  return css.filter(Boolean).join('\n');
}

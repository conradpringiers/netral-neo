export type ProjectKind = 'deck' | 'block' | 'doc';

export type Align = 'left' | 'center';
export type Tone = 'plain' | 'muted' | 'accent';

export interface NavLink {
  id: string;
  label: string;
  href: string;
}

export interface ListItem {
  id: string;
  text: string;
  checked?: boolean;
}

export interface ImageAsset {
  src: string;
  alt?: string;
  caption?: string;
}

export interface Column {
  id: string;
  blocks: Block[];
}

export interface FeatureItem {
  id: string;
  icon: string;
  title: string;
  text: string;
}

export interface StatItem {
  id: string;
  value: string;
  label: string;
}

interface BlockBase {
  id: string;
}

export interface HeadingBlock extends BlockBase {
  type: 'heading';
  level: 1 | 2 | 3;
  text: string;
  align?: Align;
}

export interface TextBlock extends BlockBase {
  type: 'text';
  text: string;
  align?: Align;
}

export interface ListBlock extends BlockBase {
  type: 'bullets' | 'numbers' | 'todo';
  items: ListItem[];
}

export interface QuoteBlock extends BlockBase {
  type: 'quote';
  text: string;
  author?: string;
}

export interface DividerBlock extends BlockBase {
  type: 'divider';
}

export interface ImageBlock extends BlockBase {
  type: 'image';
  image: ImageAsset;
}

export interface CalloutBlock extends BlockBase {
  type: 'callout';
  text: string;
  icon: string;
  tone: 'neutral' | 'accent';
}

export interface StatsBlock extends BlockBase {
  type: 'stats';
  items: StatItem[];
}

export interface ColumnsBlock extends BlockBase {
  type: 'columns';
  columns: Column[];
}

export interface NavbarBlock extends BlockBase {
  type: 'navbar';
  brand: string;
  links: NavLink[];
  action: string;
}

export interface HeroBlock extends BlockBase {
  type: 'hero';
  eyebrow: string;
  title: string;
  subtitle: string;
  primaryLabel: string;
  secondaryLabel: string;
  image: ImageAsset | null;
}

export interface FeaturesBlock extends BlockBase {
  type: 'features';
  title: string;
  subtitle: string;
  items: FeatureItem[];
}

export interface SiteSectionBlock extends BlockBase {
  type: 'section';
  tone: Tone;
  blocks: Block[];
}

export interface CtaBlock extends BlockBase {
  type: 'cta';
  title: string;
  text: string;
  buttonLabel: string;
}

export interface FooterBlock extends BlockBase {
  type: 'footer';
  brand: string;
  tagline: string;
  links: NavLink[];
}

export interface TableBlock extends BlockBase {
  type: 'table';
  header: string[];
  rows: Array<{ id: string; cells: string[] }>;
}

export interface ChartBlock extends BlockBase {
  type: 'chart';
  variant: 'bar' | 'line' | 'donut';
  title: string;
  items: Array<{ id: string; label: string; value: string }>;
}

export interface TimelineBlock extends BlockBase {
  type: 'timeline';
  items: Array<{ id: string; marker: string; title: string; text: string }>;
}

export interface CardsBlock extends BlockBase {
  type: 'cards';
  columns: 2 | 3;
  items: FeatureItem[];
}

export interface CodeBlock extends BlockBase {
  type: 'code';
  language: string;
  code: string;
}

export interface KpiBlock extends BlockBase {
  type: 'kpi';
  value: string;
  label: string;
  note: string;
}

export interface PeopleBlock extends BlockBase {
  type: 'people';
  items: Array<{ id: string; name: string; role: string }>;
}

export interface ProgressBlock extends BlockBase {
  type: 'progress';
  items: Array<{ id: string; label: string; value: string }>;
}

export interface GalleryBlock extends BlockBase {
  type: 'gallery';
  columns: 2 | 3;
  items: Array<{ id: string; image: ImageAsset }>;
}

export interface ComparisonBlock extends BlockBase {
  type: 'comparison';
  leftTitle: string;
  rightTitle: string;
  left: Array<{ id: string; text: string }>;
  right: Array<{ id: string; text: string }>;
}

export interface PricingBlock extends BlockBase {
  type: 'pricing';
  title: string;
  subtitle: string;
  plans: Array<{
    id: string;
    name: string;
    price: string;
    period: string;
    blurb: string;
    features: ListItem[];
    action: string;
    featured: boolean;
  }>;
}

export interface FaqBlock extends BlockBase {
  type: 'faq';
  title: string;
  subtitle: string;
  items: Array<{ id: string; question: string; answer: string }>;
}

export interface TestimonialsBlock extends BlockBase {
  type: 'testimonials';
  title: string;
  subtitle: string;
  items: Array<{ id: string; quote: string; name: string; role: string }>;
}

export interface LogosBlock extends BlockBase {
  type: 'logos';
  title: string;
  items: Array<{ id: string; name: string }>;
}

export interface ContactBlock extends BlockBase {
  type: 'contact';
  title: string;
  text: string;
  email: string;
  action: string;
}

export type Block =
  | HeadingBlock
  | TextBlock
  | ListBlock
  | QuoteBlock
  | DividerBlock
  | ImageBlock
  | CalloutBlock
  | StatsBlock
  | ColumnsBlock
  | NavbarBlock
  | HeroBlock
  | FeaturesBlock
  | SiteSectionBlock
  | CtaBlock
  | FooterBlock
  | TableBlock
  | ChartBlock
  | TimelineBlock
  | CardsBlock
  | CodeBlock
  | KpiBlock
  | PeopleBlock
  | ProgressBlock
  | GalleryBlock
  | ComparisonBlock
  | PricingBlock
  | FaqBlock
  | TestimonialsBlock
  | LogosBlock
  | ContactBlock;

export type ContentBlockType =
  | 'text'
  | 'heading'
  | 'bullets'
  | 'numbers'
  | 'todo'
  | 'quote'
  | 'divider'
  | 'image'
  | 'callout'
  | 'stats'
  | 'columns'
  | 'table'
  | 'chart'
  | 'timeline'
  | 'cards'
  | 'code'
  | 'people'
  | 'progress'
  | 'gallery'
  | 'comparison';

export type SiteBlockType =
  | 'navbar'
  | 'hero'
  | 'features'
  | 'section'
  | 'cta'
  | 'footer'
  | 'image'
  | 'pricing'
  | 'faq'
  | 'testimonials'
  | 'logos'
  | 'contact';

export type SlideLayout = 'cover' | 'content' | 'section';

export interface SlideBackground {
  image: ImageAsset;
  overlay: number;
}

export interface Slide {
  id: string;
  title: string;
  layout: SlideLayout;
  blocks: Block[];
  background?: SlideBackground | null;
}

export interface NetralDoc {
  format: 'netral';
  version: 1;
  kind: ProjectKind;
  id: string;
  title: string;
  theme: string;
  createdAt: string;
  updatedAt: string;
  slides: Slide[];
  blocks: Block[];
}

export const PROJECT_EXTENSIONS: Record<ProjectKind, string> = {
  deck: 'netdeck',
  block: 'netblock',
  doc: 'netdoc',
};

export const KIND_LABEL: Record<ProjectKind, string> = {
  deck: 'Deck',
  block: 'Block',
  doc: 'Doc',
};

export const KIND_PLURAL: Record<ProjectKind, string> = {
  deck: 'Decks',
  block: 'Blocks',
  doc: 'Docs',
};

export function kindFromExtension(ext: string): ProjectKind | null {
  switch (ext.toLowerCase()) {
    case 'netdeck':
      return 'deck';
    case 'netblock':
      return 'block';
    case 'netdoc':
      return 'doc';
    default:
      return null;
  }
}

export const SITE_BLOCK_TYPES: SiteBlockType[] = [
  'navbar',
  'hero',
  'features',
  'section',
  'cta',
  'footer',
  'image',
  'pricing',
  'faq',
  'testimonials',
  'logos',
  'contact',
];

export const CONTENT_BLOCK_TYPES: ContentBlockType[] = [
  'text',
  'heading',
  'bullets',
  'numbers',
  'todo',
  'quote',
  'divider',
  'image',
  'callout',
  'stats',
  'columns',
  'table',
  'chart',
  'timeline',
  'cards',
  'code',
  'people',
  'progress',
  'gallery',
  'comparison',
];

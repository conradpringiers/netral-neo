import {
  BarChart3,
  Building2,
  Clock,
  Code2,
  Columns,
  CreditCard,
  Heading1,
  Heading2,
  Heading3,
  HelpCircle,
  Image as ImageIcon,
  Images,
  Layers,
  LayoutGrid,
  List,
  ListChecks,
  ListOrdered,
  Mail,
  MessageSquare,
  Minus,
  MousePointerClick,
  PanelBottom,
  PanelTop,
  Quote,
  Sparkles,
  SquareCheck,
  Table2,
  Type,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { createBlock } from '../model/factory';
import type { Block } from '../model/types';

export interface SlashCommand {
  id: string;
  label: string;
  group: 'Basic' | 'Layout' | 'Media' | 'Site';
  keywords: string;
  icon: LucideIcon;
  build: () => Block;
}

// Kept in display order (Basic → Layout → Media) so arrow-key navigation
// always matches what the grouped list shows.
const CONTENT_COMMANDS: SlashCommand[] = [
  { id: 'text', label: 'Text', group: 'Basic', keywords: 'paragraph plain body', icon: Type, build: () => createBlock('text') },
  { id: 'heading1', label: 'Heading 1', group: 'Basic', keywords: 'title h1 big', icon: Heading1, build: () => createBlock('heading1') },
  { id: 'heading2', label: 'Heading 2', group: 'Basic', keywords: 'subtitle h2', icon: Heading2, build: () => createBlock('heading2') },
  { id: 'heading3', label: 'Heading 3', group: 'Basic', keywords: 'h3 small', icon: Heading3, build: () => createBlock('heading3') },
  { id: 'bullets', label: 'Bulleted list', group: 'Basic', keywords: 'bullets unordered list', icon: List, build: () => createBlock('bullets') },
  { id: 'numbers', label: 'Numbered list', group: 'Basic', keywords: 'ordered numbers steps', icon: ListOrdered, build: () => createBlock('numbers') },
  { id: 'todo', label: 'To-do list', group: 'Basic', keywords: 'checkbox task check', icon: SquareCheck, build: () => createBlock('todo') },
  { id: 'quote', label: 'Quote', group: 'Basic', keywords: 'citation blockquote', icon: Quote, build: () => createBlock('quote') },
  { id: 'divider', label: 'Divider', group: 'Basic', keywords: 'line separator rule', icon: Minus, build: () => createBlock('divider') },
  { id: 'callout', label: 'Callout', group: 'Basic', keywords: 'note tip info highlight', icon: Sparkles, build: () => createBlock('callout') },
  { id: 'code', label: 'Code', group: 'Basic', keywords: 'code snippet mono terminal', icon: Code2, build: () => createBlock('code') },
  { id: 'stats', label: 'Stats', group: 'Layout', keywords: 'numbers metrics figures', icon: BarChart3, build: () => createBlock('stats') },
  { id: 'columns2', label: 'Two columns', group: 'Layout', keywords: 'columns split side', icon: Columns, build: () => createBlock('columns2') },
  { id: 'columns3', label: 'Three columns', group: 'Layout', keywords: 'columns split grid', icon: LayoutGrid, build: () => createBlock('columns3') },
  { id: 'table', label: 'Table', group: 'Layout', keywords: 'table rows columns grid data', icon: Table2, build: () => createBlock('table') },
  { id: 'chart', label: 'Chart', group: 'Layout', keywords: 'chart graph bar line donut data', icon: BarChart3, build: () => createBlock('chart') },
  { id: 'timeline', label: 'Timeline', group: 'Layout', keywords: 'timeline history roadmap milestones', icon: Clock, build: () => createBlock('timeline') },
  { id: 'cards', label: 'Cards', group: 'Layout', keywords: 'cards grid compact features', icon: LayoutGrid, build: () => createBlock('cards') },
  { id: 'people', label: 'People', group: 'Layout', keywords: 'people team avatars names roles', icon: Users, build: () => createBlock('people') },
  { id: 'progress', label: 'Progress bars', group: 'Layout', keywords: 'progress bars percent skills', icon: ListChecks, build: () => createBlock('progress') },
  { id: 'comparison', label: 'Comparison', group: 'Layout', keywords: 'compare before after pros cons', icon: Columns, build: () => createBlock('comparison') },
  { id: 'image', label: 'Image', group: 'Media', keywords: 'picture photo media', icon: ImageIcon, build: () => createBlock('image') },
  { id: 'gallery', label: 'Gallery', group: 'Media', keywords: 'gallery images photos grid', icon: Images, build: () => createBlock('gallery') },
];

const SITE_COMMANDS: SlashCommand[] = [
  { id: 'navbar', label: 'Navbar', group: 'Site', keywords: 'header menu navigation top', icon: PanelTop, build: () => createBlock('navbar') },
  { id: 'hero', label: 'Hero', group: 'Site', keywords: 'header intro headline cover', icon: Sparkles, build: () => createBlock('hero') },
  { id: 'features', label: 'Features', group: 'Site', keywords: 'grid cards benefits', icon: LayoutGrid, build: () => createBlock('features') },
  { id: 'section', label: 'Text section', group: 'Site', keywords: 'content about story section', icon: Layers, build: () => createBlock('section') },
  { id: 'stats', label: 'Stats', group: 'Site', keywords: 'numbers metrics', icon: BarChart3, build: () => createBlock('stats') },
  { id: 'image', label: 'Image', group: 'Site', keywords: 'picture photo media', icon: ImageIcon, build: () => createBlock('image') },
  { id: 'quote', label: 'Quote', group: 'Site', keywords: 'citation testimonial', icon: Quote, build: () => createBlock('quote') },
  { id: 'cta', label: 'Call to action', group: 'Site', keywords: 'button contact signup cta', icon: MousePointerClick, build: () => createBlock('cta') },
  { id: 'pricing', label: 'Pricing', group: 'Site', keywords: 'plans price tiers billing', icon: CreditCard, build: () => createBlock('pricing') },
  { id: 'faq', label: 'FAQ', group: 'Site', keywords: 'questions answers help', icon: HelpCircle, build: () => createBlock('faq') },
  { id: 'testimonials', label: 'Testimonials', group: 'Site', keywords: 'quotes reviews social proof', icon: MessageSquare, build: () => createBlock('testimonials') },
  { id: 'logos', label: 'Logos', group: 'Site', keywords: 'clients brands trusted strip', icon: Building2, build: () => createBlock('logos') },
  { id: 'contact', label: 'Contact', group: 'Site', keywords: 'email reach out call', icon: Mail, build: () => createBlock('contact') },
  { id: 'cards', label: 'Cards', group: 'Site', keywords: 'grid compact features', icon: LayoutGrid, build: () => createBlock('cards') },
  { id: 'timeline', label: 'Timeline', group: 'Site', keywords: 'history roadmap milestones', icon: Clock, build: () => createBlock('timeline') },
  { id: 'chart', label: 'Chart', group: 'Site', keywords: 'graph data bar line', icon: BarChart3, build: () => createBlock('chart') },
  { id: 'gallery', label: 'Gallery', group: 'Site', keywords: 'images photos grid', icon: Images, build: () => createBlock('gallery') },
  { id: 'footer', label: 'Footer', group: 'Site', keywords: 'bottom links bottom', icon: PanelBottom, build: () => createBlock('footer') },
  { id: 'divider', label: 'Divider', group: 'Site', keywords: 'line separator', icon: Minus, build: () => createBlock('divider') },
];

export function getCommands(palette: 'content' | 'site', topLevel: boolean): SlashCommand[] {
  if (palette === 'site' && topLevel) return SITE_COMMANDS;
  return CONTENT_COMMANDS;
}

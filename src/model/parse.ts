import { uid } from '../lib/utils';
import {
  type Block,
  type Column,
  type FeatureItem,
  type ImageAsset,
  type ListItem,
  type NavLink,
  type NetralDoc,
  type ProjectKind,
  type Slide,
  type SlideLayout,
  type StatItem,
} from './types';
import { resolveThemeId } from './themes';
import { createDocument } from './factory';

type ParseOk = { ok: true; doc: NetralDoc };
type ParseError = { ok: false; error: string };
export type ParseResult = ParseOk | ParseError;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function oneOf<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return typeof value === 'string' && (options as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function safeImage(value: unknown): ImageAsset | null {
  if (!isRecord(value)) return null;
  const src = str(value.src);
  if (!src) return null;
  if (!/^(data:image\/|https?:\/\/|blob:)/i.test(src)) return null;
  return {
    src,
    ...(typeof value.alt === 'string' ? { alt: value.alt } : {}),
    ...(typeof value.caption === 'string' ? { caption: value.caption } : {}),
  };
}

interface NormalizeContext {
  usedIds: Set<string>;
}

function idOf(value: unknown, prefix: string, ctx: NormalizeContext): string {
  let id = typeof value === 'string' && value.trim() ? value.trim() : '';
  if (!id || ctx.usedIds.has(id)) id = uid(prefix);
  ctx.usedIds.add(id);
  return id;
}

function normalizeLinks(value: unknown, ctx: NormalizeContext): NavLink[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).map((link) => ({
    id: idOf(link.id, 'l', ctx),
    label: str(link.label, 'Link'),
    href: str(link.href, '#'),
  }));
}

function normalizeListItems(value: unknown, ctx: NormalizeContext): ListItem[] {
  const source = Array.isArray(value) ? value : [];
  const items = source.filter(isRecord).map((item) => ({
    id: idOf(item.id, 'i', ctx),
    text: str(item.text),
    ...(item.checked === true ? { checked: true } : {}),
  }));
  return items.length ? items : [{ id: uid('i'), text: '' }];
}

function normalizeStats(value: unknown, ctx: NormalizeContext): StatItem[] {
  const source = Array.isArray(value) ? value : [];
  const items = source.filter(isRecord).map((item) => ({
    id: idOf(item.id, 'i', ctx),
    value: str(item.value, '—'),
    label: str(item.label, 'Label'),
  }));
  return items.length ? items : [{ id: uid('i'), value: '—', label: 'Label' }];
}

function normalizeFeatures(value: unknown, ctx: NormalizeContext): FeatureItem[] {
  const source = Array.isArray(value) ? value : [];
  const items = source.filter(isRecord).map((item) => ({
    id: idOf(item.id, 'i', ctx),
    icon: str(item.icon, '✦'),
    title: str(item.title, 'Feature'),
    text: str(item.text),
  }));
  return items.length
    ? items
    : [{ id: uid('i'), icon: '✦', title: 'Feature', text: 'Describe it in a sentence.' }];
}

function normalizeTableBlock(raw: Record<string, unknown>, ctx: NormalizeContext) {
  const header = Array.isArray(raw.header) ? raw.header.map((cell) => str(cell)) : ['Item', 'Value'];
  const columns = Math.max(1, header.length || 2);
  const rowsSource = Array.isArray(raw.rows) ? raw.rows.filter(isRecord) : [];
  const rows = rowsSource.map((row) => {
    const cells = Array.isArray(row.cells) ? row.cells.map((cell) => str(cell)) : [];
    while (cells.length < columns) cells.push('');
    return { id: idOf(row.id, 'r', ctx), cells: cells.slice(0, columns) };
  });
  return {
    header: header.length ? header : Array.from({ length: columns }, () => 'Column'),
    rows: rows.length ? rows : [{ id: uid('r'), cells: Array.from({ length: columns }, () => '') }],
  };
}

function normalizeNumberText(value: unknown, fallback = '0'): string {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return str(value, fallback);
}

function normalizeChartItems(value: unknown, ctx: NormalizeContext) {
  const source = Array.isArray(value) ? value.filter(isRecord) : [];
  const items = source.map((item) => ({
    id: idOf(item.id, 'i', ctx),
    label: str(item.label, 'Label'),
    value: normalizeNumberText(item.value, '0'),
  }));
  return items.length
    ? items
    : [
        { id: uid('i'), label: 'A', value: '24' },
        { id: uid('i'), label: 'B', value: '38' },
        { id: uid('i'), label: 'C', value: '31' },
      ];
}

function normalizeTimeline(value: unknown, ctx: NormalizeContext) {
  const source = Array.isArray(value) ? value.filter(isRecord) : [];
  const items = source.map((item) => ({
    id: idOf(item.id, 'i', ctx),
    marker: str(item.marker, '•'),
    title: str(item.title, 'Milestone'),
    text: str(item.text),
  }));
  return items.length
    ? items
    : [
        { id: uid('i'), marker: 'Now', title: 'Milestone', text: 'What happened here?' },
      ];
}

function normalizePeople(value: unknown, ctx: NormalizeContext) {
  const source = Array.isArray(value) ? value.filter(isRecord) : [];
  const items = source.map((item) => ({
    id: idOf(item.id, 'i', ctx),
    name: str(item.name, 'Name'),
    role: str(item.role, 'Role'),
  }));
  return items.length ? items : [{ id: uid('i'), name: 'Name', role: 'Role' }];
}

function normalizeProgress(value: unknown, ctx: NormalizeContext) {
  const source = Array.isArray(value) ? value.filter(isRecord) : [];
  const items = source.map((item) => ({
    id: idOf(item.id, 'i', ctx),
    label: str(item.label, 'Label'),
    value: normalizeNumberText(item.value, '50'),
  }));
  return items.length ? items : [{ id: uid('i'), label: 'Progress', value: '50' }];
}

function normalizeGallery(value: unknown, ctx: NormalizeContext) {
  const source = Array.isArray(value) ? value.filter(isRecord) : [];
  const items = source.map((item) => {
    const image = safeImage(item.image);
    return {
      id: idOf(item.id, 'i', ctx),
      image: image ?? { src: '' },
    };
  });
  return items;
}

function normalizeTextItems(value: unknown, ctx: NormalizeContext) {
  const source = Array.isArray(value) ? value.filter(isRecord) : [];
  const items = source.map((item) => ({
    id: idOf(item.id, 'i', ctx),
    text: str(item.text),
  }));
  return items.length ? items : [{ id: uid('i'), text: '' }];
}

function normalizePricing(value: unknown, ctx: NormalizeContext) {
  const source = Array.isArray(value) ? value.filter(isRecord) : [];
  const plans = source.map((plan) => ({
    id: idOf(plan.id, 'i', ctx),
    name: str(plan.name, 'Plan'),
    price: str(plan.price, '$0'),
    period: str(plan.period, 'forever'),
    blurb: str(plan.blurb),
    features: normalizeListItems(plan.features, ctx),
    action: str(plan.action, 'Choose'),
    featured: plan.featured === true,
  }));
  return plans.length
    ? plans
    : [
        {
          id: uid('i'),
          name: 'Plan',
          price: '$0',
          period: 'forever',
          blurb: '',
          features: [{ id: uid('i'), text: 'Feature' }],
          action: 'Choose',
          featured: false,
        },
      ];
}

function normalizeFaq(value: unknown, ctx: NormalizeContext) {
  const source = Array.isArray(value) ? value.filter(isRecord) : [];
  const items = source.map((item) => ({
    id: idOf(item.id, 'i', ctx),
    question: str(item.question, 'Question'),
    answer: str(item.answer),
  }));
  return items.length ? items : [{ id: uid('i'), question: 'Question', answer: '' }];
}

function normalizeTestimonials(value: unknown, ctx: NormalizeContext) {
  const source = Array.isArray(value) ? value.filter(isRecord) : [];
  const items = source.map((item) => ({
    id: idOf(item.id, 'i', ctx),
    quote: str(item.quote),
    name: str(item.name, 'Name'),
    role: str(item.role),
  }));
  return items.length ? items : [{ id: uid('i'), quote: '', name: 'Name', role: '' }];
}

function normalizeLogos(value: unknown, ctx: NormalizeContext) {
  const source = Array.isArray(value) ? value.filter(isRecord) : [];
  const items = source.map((item) => ({
    id: idOf(item.id, 'i', ctx),
    name: str(item.name, 'Logo'),
  }));
  return items.length ? items : [{ id: uid('i'), name: 'Logo' }];
}

function normalizeBlocks(value: unknown, ctx: NormalizeContext, depth = 0): Block[] {
  if (!Array.isArray(value) || depth > 4) return [];
  const blocks: Block[] = [];
  for (const raw of value) {
    if (!isRecord(raw)) continue;
    const type = str(raw.type);
    const id = idOf(raw.id, 'b', ctx);
    const align = raw.align === 'center' ? { align: 'center' as const } : {};
    switch (type) {
      case 'heading':
        blocks.push({
          id,
          type: 'heading',
          level: raw.level === 2 || raw.level === 3 ? raw.level : 1,
          text: str(raw.text),
          ...align,
        });
        break;
      case 'text':
        blocks.push({ id, type: 'text', text: str(raw.text), ...align });
        break;
      case 'bullets':
      case 'numbers':
      case 'todo':
        blocks.push({ id, type, items: normalizeListItems(raw.items, ctx) });
        break;
      case 'quote':
        blocks.push({
          id,
          type: 'quote',
          text: str(raw.text),
          ...(typeof raw.author === 'string' ? { author: raw.author } : {}),
        });
        break;
      case 'divider':
        blocks.push({ id, type: 'divider' });
        break;
      case 'image': {
        const image = safeImage(raw.image);
        if (image) blocks.push({ id, type: 'image', image });
        break;
      }
      case 'callout':
        blocks.push({
          id,
          type: 'callout',
          text: str(raw.text),
          icon: str(raw.icon, '💡'),
          tone: oneOf(raw.tone, ['neutral', 'accent'] as const, 'neutral'),
        });
        break;
      case 'stats':
        blocks.push({ id, type: 'stats', items: normalizeStats(raw.items, ctx) });
        break;
      case 'columns': {
        const columns = Array.isArray(raw.columns)
          ? raw.columns.filter(isRecord).map((column) => ({
              id: idOf(column.id, 'c', ctx),
              blocks: normalizeBlocks(column.blocks, ctx, depth + 1),
            }))
          : [];
        if (columns.length) blocks.push({ id, type: 'columns', columns });
        break;
      }
      case 'navbar':
        blocks.push({
          id,
          type: 'navbar',
          brand: str(raw.brand, 'Brand'),
          links: normalizeLinks(raw.links, ctx),
          action: str(raw.action),
        });
        break;
      case 'hero':
        blocks.push({
          id,
          type: 'hero',
          eyebrow: str(raw.eyebrow),
          title: str(raw.title, 'Your headline'),
          subtitle: str(raw.subtitle),
          primaryLabel: str(raw.primaryLabel, 'Get started'),
          secondaryLabel: str(raw.secondaryLabel),
          image: safeImage(raw.image),
        });
        break;
      case 'features':
        blocks.push({
          id,
          type: 'features',
          title: str(raw.title, 'Features'),
          subtitle: str(raw.subtitle),
          items: normalizeFeatures(raw.items, ctx),
        });
        break;
      case 'section':
        blocks.push({
          id,
          type: 'section',
          tone: oneOf(raw.tone, ['plain', 'muted', 'accent'] as const, 'plain'),
          blocks: normalizeBlocks(raw.blocks, ctx, depth + 1),
        });
        break;
      case 'cta':
        blocks.push({
          id,
          type: 'cta',
          title: str(raw.title, 'Ready when you are.'),
          text: str(raw.text),
          buttonLabel: str(raw.buttonLabel, 'Get started'),
        });
        break;
      case 'footer':
        blocks.push({
          id,
          type: 'footer',
          brand: str(raw.brand, 'Brand'),
          tagline: str(raw.tagline),
          links: normalizeLinks(raw.links, ctx),
        });
        break;
      case 'table':
        blocks.push({ id, type: 'table', ...normalizeTableBlock(raw, ctx) });
        break;
      case 'chart':
        blocks.push({
          id,
          type: 'chart',
          variant: oneOf(raw.variant, ['bar', 'line', 'donut'] as const, 'bar'),
          title: str(raw.title),
          items: normalizeChartItems(raw.items, ctx),
        });
        break;
      case 'timeline':
        blocks.push({ id, type: 'timeline', items: normalizeTimeline(raw.items, ctx) });
        break;
      case 'cards':
        blocks.push({
          id,
          type: 'cards',
          columns: raw.columns === 2 ? 2 : 3,
          items: normalizeFeatures(raw.items, ctx),
        });
        break;
      case 'code':
        blocks.push({
          id,
          type: 'code',
          language: str(raw.language, 'text'),
          code: str(raw.code),
        });
        break;
      case 'kpi':
        blocks.push({
          id,
          type: 'kpi',
          value: str(raw.value, '100'),
          label: str(raw.label, 'Label'),
          note: str(raw.note),
        });
        break;
      case 'people':
        blocks.push({ id, type: 'people', items: normalizePeople(raw.items, ctx) });
        break;
      case 'progress':
        blocks.push({ id, type: 'progress', items: normalizeProgress(raw.items, ctx) });
        break;
      case 'gallery':
        blocks.push({
          id,
          type: 'gallery',
          columns: raw.columns === 3 ? 3 : 2,
          items: normalizeGallery(raw.items, ctx),
        });
        break;
      case 'comparison':
        blocks.push({
          id,
          type: 'comparison',
          leftTitle: str(raw.leftTitle, 'Before'),
          rightTitle: str(raw.rightTitle, 'After'),
          left: normalizeTextItems(raw.left, ctx),
          right: normalizeTextItems(raw.right, ctx),
        });
        break;
      case 'pricing':
        blocks.push({
          id,
          type: 'pricing',
          title: str(raw.title, 'Pricing'),
          subtitle: str(raw.subtitle),
          plans: normalizePricing(raw.plans, ctx),
        });
        break;
      case 'faq':
        blocks.push({
          id,
          type: 'faq',
          title: str(raw.title, 'FAQ'),
          subtitle: str(raw.subtitle),
          items: normalizeFaq(raw.items, ctx),
        });
        break;
      case 'testimonials':
        blocks.push({
          id,
          type: 'testimonials',
          title: str(raw.title, 'Testimonials'),
          subtitle: str(raw.subtitle),
          items: normalizeTestimonials(raw.items, ctx),
        });
        break;
      case 'logos':
        blocks.push({
          id,
          type: 'logos',
          title: str(raw.title),
          items: normalizeLogos(raw.items, ctx),
        });
        break;
      case 'contact':
        blocks.push({
          id,
          type: 'contact',
          title: str(raw.title, 'Contact'),
          text: str(raw.text),
          email: str(raw.email),
          action: str(raw.action, 'Get in touch'),
        });
        break;
      default:
        break;
    }
  }
  return blocks;
}

function normalizeSlides(value: unknown, ctx: NormalizeContext): Slide[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).map((raw) => {
    const layout: SlideLayout = oneOf(raw.layout, ['cover', 'content', 'section'] as const, 'content');
    const backgroundRaw = isRecord(raw.background) ? raw.background : null;
    const backgroundImage = backgroundRaw ? safeImage(backgroundRaw.image) : null;
    const overlayValue = backgroundRaw ? Number(backgroundRaw.overlay) : NaN;
    const background = backgroundImage
      ? {
          image: backgroundImage,
          overlay: Number.isFinite(overlayValue) ? Math.min(1, Math.max(0, overlayValue)) : 0.62,
        }
      : undefined;
    return {
      id: idOf(raw.id, 's', ctx),
      title: str(raw.title, 'Slide'),
      layout,
      blocks: normalizeBlocks(raw.blocks, ctx),
      ...(background ? { background } : {}),
    };
  });
}

export function parseDocument(
  raw: string,
  options: { fallbackTitle: string; expectedKind?: ProjectKind },
): ParseResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'This file is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    const looksLegacy = /^---\s/m.test(trimmed) || /\[[^\]]*;/.test(trimmed);
    return {
      ok: false,
      error: looksLegacy
        ? 'This looks like a Netral 2 file. Neo uses a new block-based format, so it cannot open it yet.'
        : 'This file is not a valid Netral project.',
    };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'This file is not a valid Netral project.' };
  }

  if (parsed.format !== 'netral' && !('slides' in parsed) && !('blocks' in parsed)) {
    return { ok: false, error: 'This file is not a valid Netral project.' };
  }

  const kindValue = parsed.kind;
  const kind: ProjectKind | null =
    kindValue === 'deck' || kindValue === 'block' || kindValue === 'doc'
      ? kindValue
      : (options.expectedKind ?? null);
  if (!kind) {
    return { ok: false, error: 'Netral could not tell what kind of project this is.' };
  }

  const ctx: NormalizeContext = { usedIds: new Set<string>() };
  const docId = idOf(parsed.id, 'd', ctx);
  const themeId = resolveThemeId(str(parsed.theme, '') || null);

  const now = new Date().toISOString();
  const doc: NetralDoc = {
    format: 'netral',
    version: 1,
    kind,
    id: docId,
    title: str(parsed.title, options.fallbackTitle) || options.fallbackTitle,
    theme: themeId,
    createdAt: str(parsed.createdAt, now),
    updatedAt: str(parsed.updatedAt, now),
    slides: kind === 'deck' ? normalizeSlides(parsed.slides, ctx) : [],
    blocks: kind === 'deck' ? [] : normalizeBlocks(parsed.blocks, ctx),
  };

  if (kind === 'deck' && doc.slides.length === 0) {
    doc.slides = createDocument('deck', doc.title).slides;
  }
  if (kind !== 'deck' && doc.blocks.length === 0) {
    doc.blocks = [{ id: uid('b'), type: 'text', text: '' }];
  }

  return { ok: true, doc };
}

export function serializeDocument(doc: NetralDoc): string {
  return JSON.stringify({ ...doc, updatedAt: new Date().toISOString() }, null, 2) + '\n';
}

export function findBlockInList(blocks: Block[], id: string): Block | null {
  for (const block of blocks) {
    if (block.id === id) return block;
    if (block.type === 'columns') {
      for (const column of block.columns) {
        const found = findBlockInList(column.blocks, id);
        if (found) return found;
      }
    }
    if (block.type === 'section') {
      const found = findBlockInList(block.blocks, id);
      if (found) return found;
    }
  }
  return null;
}

export function findBlockInDocument(doc: NetralDoc, id: string): Block | null {
  const fromBlocks = findBlockInList(doc.blocks, id);
  if (fromBlocks) return fromBlocks;
  for (const slide of doc.slides) {
    const found = findBlockInList(slide.blocks, id);
    if (found) return found;
  }
  return null;
}

export function updateBlockInList(blocks: Block[], id: string, patch: Partial<Block>): Block[] {
  return blocks.map((block) => {
    if (block.id === id) return { ...block, ...patch } as Block;
    if (block.type === 'columns') {
      return {
        ...block,
        columns: block.columns.map((column) => ({
          ...column,
          blocks: updateBlockInList(column.blocks, id, patch),
        })),
      };
    }
    if (block.type === 'section') {
      return { ...block, blocks: updateBlockInList(block.blocks, id, patch) };
    }
    return block;
  });
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || from >= items.length) return items;
  const next = items.slice();
  const [moved] = next.splice(from, 1);
  const target = Math.max(0, Math.min(next.length, to));
  next.splice(target, 0, moved);
  return next;
}

export function removeBlockById(blocks: Block[], id: string): Block[] {
  return blocks
    .filter((block) => block.id !== id)
    .map((block) => {
      if (block.type === 'columns') {
        return {
          ...block,
          columns: block.columns.map((column) => ({
            ...column,
            blocks: removeBlockById(column.blocks, id),
          })),
        };
      }
      if (block.type === 'section') {
        return { ...block, blocks: removeBlockById(block.blocks, id) };
      }
      return block;
    });
}

export function duplicateBlock(block: Block): Block {
  const clone = structuredClone(block);
  const reid = (current: Block): Block => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const next: any = { ...current, id: uid('b') };
    if (next.type === 'columns') {
      next.columns = next.columns.map((column: Column) => ({
        id: uid('c'),
        blocks: column.blocks.map(reid),
      }));
    }
    if (next.type === 'section') {
      next.blocks = next.blocks.map(reid);
    }
    if (Array.isArray(next.items)) {
      next.items = next.items.map((item: { id: string }) => ({ ...item, id: uid('i') }));
    }
    if (Array.isArray(next.links)) {
      next.links = next.links.map((link: { id: string }) => ({ ...link, id: uid('l') }));
    }
    if (Array.isArray(next.rows)) {
      next.rows = next.rows.map((row: { id: string }) => ({ ...row, id: uid('r') }));
    }
    if (Array.isArray(next.left)) {
      next.left = next.left.map((item: { id: string }) => ({ ...item, id: uid('i') }));
    }
    if (Array.isArray(next.right)) {
      next.right = next.right.map((item: { id: string }) => ({ ...item, id: uid('i') }));
    }
    if (Array.isArray(next.plans)) {
      next.plans = next.plans.map((plan: { id: string; features?: Array<{ id: string }> }) => ({
        ...plan,
        id: uid('i'),
        ...(Array.isArray(plan.features)
          ? { features: plan.features.map((feature) => ({ ...feature, id: uid('i') })) }
          : {}),
      }));
    }
    return next as Block;
  };
  return reid(clone);
}

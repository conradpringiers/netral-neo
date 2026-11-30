import { stripHtml } from '../lib/utils';
import type { Block, NetralDoc, ProjectKind } from '../model/types';

export const KIND_META: Record<ProjectKind, { label: string; color: string; soft: string }> = {
  deck: { label: 'Deck', color: 'var(--kind-deck)', soft: 'var(--kind-deck-soft)' },
  block: { label: 'Block', color: 'var(--kind-site)', soft: 'var(--kind-site-soft)' },
  doc: { label: 'Doc', color: 'var(--kind-doc)', soft: 'var(--kind-doc-soft)' },
};

export function blockLabel(block: Block): string {
  switch (block.type) {
    case 'navbar':
      return 'Navbar';
    case 'hero':
      return 'Hero';
    case 'features':
      return 'Features';
    case 'section':
      return 'Section';
    case 'cta':
      return 'Call to action';
    case 'footer':
      return 'Footer';
    case 'image':
      return 'Image';
    case 'quote':
      return 'Quote';
    case 'stats':
      return 'Stats';
    case 'divider':
      return 'Divider';
    case 'columns':
      return 'Columns';
    case 'bullets':
      return 'List';
    case 'numbers':
      return 'Numbered list';
    case 'todo':
      return 'To-do list';
    case 'heading':
      return 'Heading';
    case 'callout':
      return 'Callout';
    case 'table':
      return 'Table';
    case 'chart':
      return 'Chart';
    case 'timeline':
      return 'Timeline';
    case 'cards':
      return 'Cards';
    case 'code':
      return 'Code';
    case 'kpi':
      return 'Key metric';
    case 'people':
      return 'People';
    case 'progress':
      return 'Progress';
    case 'gallery':
      return 'Gallery';
    case 'comparison':
      return 'Comparison';
    case 'pricing':
      return 'Pricing';
    case 'faq':
      return 'FAQ';
    case 'testimonials':
      return 'Testimonials';
    case 'logos':
      return 'Logos';
    case 'contact':
      return 'Contact';
    default:
      return 'Text';
  }
}

export function blockSubtitle(block: Block): string {
  switch (block.type) {
    case 'hero':
      return stripHtml(block.title);
    case 'features':
      return stripHtml(block.title);
    case 'cta':
      return stripHtml(block.title);
    case 'section': {
      const heading = block.blocks.find((entry) => entry.type === 'heading' || entry.type === 'text');
      if (heading && 'text' in heading) return stripHtml(heading.text);
      return `${block.blocks.length} blocks`;
    }
    case 'quote':
      return stripHtml(block.text);
    case 'navbar':
    case 'footer':
      return stripHtml(block.brand);
    case 'heading':
    case 'text':
    case 'callout':
      return stripHtml(block.text);
    case 'table':
      return `${block.header.length} columns · ${block.rows.length} rows`;
    case 'chart':
      return stripHtml(block.title) || `${block.items.length} points`;
    case 'timeline':
      return `${block.items.length} milestones`;
    case 'cards':
      return `${block.items.length} cards`;
    case 'code':
      return stripHtml(block.language);
    case 'kpi':
      return stripHtml(block.label);
    case 'people':
      return block.items.map((item) => stripHtml(item.name)).join(', ');
    case 'progress':
      return `${block.items.length} bars`;
    case 'gallery':
      return `${block.items.length} images`;
    case 'comparison':
      return `${stripHtml(block.leftTitle)} / ${stripHtml(block.rightTitle)}`;
    case 'pricing':
      return stripHtml(block.title) || `${block.plans.length} plans`;
    case 'faq':
      return stripHtml(block.title) || `${block.items.length} questions`;
    case 'testimonials':
      return stripHtml(block.title) || `${block.items.length} quotes`;
    case 'logos':
      return block.items.map((item) => stripHtml(item.name)).join(', ');
    case 'contact':
      return stripHtml(block.title);
    default:
      return '';
  }
}

export function countWords(doc: NetralDoc): number {
  let text = '';
  const walk = (blocks: Block[]) => {
    for (const block of blocks) {
      switch (block.type) {
        case 'heading':
        case 'text':
        case 'quote':
        case 'callout':
          text += ` ${stripHtml(block.text)}`;
          break;
        case 'bullets':
        case 'numbers':
        case 'todo':
          text += ` ${block.items.map((item) => stripHtml(item.text)).join(' ')}`;
          break;
        case 'columns':
          block.columns.forEach((column) => walk(column.blocks));
          break;
        case 'section':
          walk(block.blocks);
          break;
        case 'hero':
          text += ` ${stripHtml(block.title)} ${stripHtml(block.subtitle)}`;
          break;
        case 'features':
          text += ` ${stripHtml(block.title)} ${block.items
            .map((item) => `${stripHtml(item.title)} ${stripHtml(item.text)}`)
            .join(' ')}`;
          break;
        case 'cta':
          text += ` ${stripHtml(block.title)} ${stripHtml(block.text)}`;
          break;
        case 'table':
          text += ` ${block.header.map(stripHtml).join(' ')} ${block.rows
            .map((row) => row.cells.map(stripHtml).join(' '))
            .join(' ')}`;
          break;
        case 'chart':
          text += ` ${stripHtml(block.title)} ${block.items
            .map((item) => `${stripHtml(item.label)} ${stripHtml(item.value)}`)
            .join(' ')}`;
          break;
        case 'timeline':
          text += ` ${block.items
            .map((item) => `${stripHtml(item.marker)} ${stripHtml(item.title)} ${stripHtml(item.text)}`)
            .join(' ')}`;
          break;
        case 'cards':
          text += ` ${block.items
            .map((item) => `${stripHtml(item.title)} ${stripHtml(item.text)}`)
            .join(' ')}`;
          break;
        case 'code':
          text += ` ${block.code}`;
          break;
        case 'kpi':
          text += ` ${stripHtml(block.value)} ${stripHtml(block.label)} ${stripHtml(block.note)}`;
          break;
        case 'people':
          text += ` ${block.items
            .map((item) => `${stripHtml(item.name)} ${stripHtml(item.role)}`)
            .join(' ')}`;
          break;
        case 'progress':
          text += ` ${block.items.map((item) => stripHtml(item.label)).join(' ')}`;
          break;
        case 'comparison':
          text += ` ${stripHtml(block.leftTitle)} ${stripHtml(block.rightTitle)} ${block.left
            .map((item) => stripHtml(item.text))
            .join(' ')} ${block.right.map((item) => stripHtml(item.text)).join(' ')}`;
          break;
        case 'pricing':
          text += ` ${stripHtml(block.title)} ${stripHtml(block.subtitle)}`;
          for (const plan of block.plans) {
            text += ` ${stripHtml(plan.name)} ${stripHtml(plan.price)} ${stripHtml(plan.period)} ${stripHtml(
              plan.blurb,
            )} ${plan.features.map((feature) => stripHtml(feature.text)).join(' ')}`;
          }
          break;
        case 'faq':
          text += ` ${stripHtml(block.title)} ${stripHtml(block.subtitle)} ${block.items
            .map((item) => `${stripHtml(item.question)} ${stripHtml(item.answer)}`)
            .join(' ')}`;
          break;
        case 'testimonials':
          text += ` ${stripHtml(block.title)} ${stripHtml(block.subtitle)} ${block.items
            .map((item) => `${stripHtml(item.quote)} ${stripHtml(item.name)} ${stripHtml(item.role)}`)
            .join(' ')}`;
          break;
        case 'logos':
          text += ` ${stripHtml(block.title)} ${block.items.map((item) => stripHtml(item.name)).join(' ')}`;
          break;
        case 'contact':
          text += ` ${stripHtml(block.title)} ${stripHtml(block.text)} ${stripHtml(block.email)}`;
          break;
        default:
          break;
      }
    }
  };
  walk(doc.blocks);
  for (const slide of doc.slides) {
    text += ` ${stripHtml(slide.title)}`;
    walk(slide.blocks);
  }
  return text.split(/\s+/).filter(Boolean).length;
}

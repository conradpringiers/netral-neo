import type { Block, NetralDoc } from '../model/types';

/** The field a block exposes as its "main" text, used for Enter/arrow navigation. */
export function primaryFieldOfBlock(block: Block): string | null {
  switch (block.type) {
    case 'text':
    case 'heading':
    case 'quote':
    case 'callout':
      return block.id;
    case 'bullets':
    case 'numbers':
    case 'todo':
      return block.items[0]?.id ?? null;
    case 'stats':
      return block.items[0] ? `${block.items[0].id}:value` : null;
    case 'navbar':
    case 'footer':
      return `${block.id}:brand`;
    case 'hero':
    case 'features':
    case 'cta':
      return `${block.id}:title`;
    case 'section':
      return block.blocks.length > 0 ? primaryFieldOfBlock(block.blocks[0]) : null;
    case 'table':
      return `${block.id}:h:0`;
    case 'chart':
    case 'pricing':
    case 'faq':
    case 'testimonials':
    case 'contact':
      return `${block.id}:title`;
    case 'timeline':
    case 'cards':
    case 'people':
    case 'progress':
    case 'logos':
      return block.items[0] ? `${block.items[0].id}:${block.type === 'people' ? 'name' : block.type === 'progress' ? 'label' : block.type === 'logos' ? 'name' : 'title'}` : null;
    case 'code':
      return `${block.id}:code`;
    case 'kpi':
      return `${block.id}:value`;
    case 'comparison':
      return `${block.id}:leftTitle`;
    case 'gallery':
      return null;
    default:
      return null;
  }
}

export function firstFieldOfBlocks(blocks: Block[]): string | null {
  for (const block of blocks) {
    const field = primaryFieldOfBlock(block);
    if (field) return field;
  }
  return null;
}

export function firstFieldOfDocument(
  doc: NetralDoc,
  activeSlideId: string | null,
): string | null {
  if (doc.kind === 'deck') {
    const slide = doc.slides.find((entry) => entry.id === activeSlideId) ?? doc.slides[0];
    return slide ? firstFieldOfBlocks(slide.blocks) : null;
  }
  return firstFieldOfBlocks(doc.blocks);
}

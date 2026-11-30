import { uid } from '../lib/utils';
import {
  type Block,
  type Column,
  type NetralDoc,
  type ProjectKind,
  type Slide,
  type SlideLayout,
} from './types';
import { DEFAULT_THEME_ID } from './themes';

export function textBlock(text = ''): Block {
  return { id: uid('b'), type: 'text', text };
}

export function headingBlock(level: 1 | 2 | 3 = 1, text = ''): Block {
  return { id: uid('b'), type: 'heading', level, text };
}

export function listBlock(type: 'bullets' | 'numbers' | 'todo', items?: string[]): Block {
  return {
    id: uid('b'),
    type,
    items: (items ?? ['']).map((text) => ({ id: uid('i'), text, ...(type === 'todo' ? { checked: false } : {}) })),
  };
}

export function imageBlock(src = ''): Block {
  return { id: uid('b'), type: 'image', image: { src } };
}

export function columnsBlock(count: 2 | 3 = 2): Block {
  const columns: Column[] = Array.from({ length: count }, () => ({
    id: uid('c'),
    blocks: [textBlock()],
  }));
  return { id: uid('b'), type: 'columns', columns };
}

export function createBlock(type: string): Block {
  switch (type) {
    case 'text':
      return textBlock();
    case 'heading1':
      return headingBlock(1);
    case 'heading2':
      return headingBlock(2);
    case 'heading3':
      return headingBlock(3);
    case 'bullets':
      return listBlock('bullets');
    case 'numbers':
      return listBlock('numbers');
    case 'todo':
      return listBlock('todo');
    case 'quote':
      return { id: uid('b'), type: 'quote', text: '', author: '' };
    case 'divider':
      return { id: uid('b'), type: 'divider' };
    case 'image':
      return imageBlock();
    case 'callout':
      return { id: uid('b'), type: 'callout', text: '', icon: '💡', tone: 'neutral' };
    case 'stats':
      return {
        id: uid('b'),
        type: 'stats',
        items: [
          { id: uid('i'), value: '3×', label: 'Faster' },
          { id: uid('i'), value: '100%', label: 'Local' },
          { id: uid('i'), value: '0', label: 'Setups' },
        ],
      };
    case 'columns2':
      return columnsBlock(2);
    case 'columns3':
      return columnsBlock(3);
    case 'table':
      return {
        id: uid('b'),
        type: 'table',
        header: ['Item', 'Value'],
        rows: [
          { id: uid('r'), cells: ['First', '1'] },
          { id: uid('r'), cells: ['Second', '2'] },
        ],
      };
    case 'chart':
      return {
        id: uid('b'),
        type: 'chart',
        variant: 'bar',
        title: 'Revenue',
        items: [
          { id: uid('i'), label: 'Q1', value: '24' },
          { id: uid('i'), label: 'Q2', value: '38' },
          { id: uid('i'), label: 'Q3', value: '31' },
          { id: uid('i'), label: 'Q4', value: '52' },
        ],
      };
    case 'timeline':
      return {
        id: uid('b'),
        type: 'timeline',
        items: [
          { id: uid('i'), marker: '2023', title: 'The beginning', text: 'First version and first users.' },
          { id: uid('i'), marker: '2024', title: 'Traction', text: 'The idea finds its shape.' },
          { id: uid('i'), marker: '2025', title: 'What is next', text: 'A bigger, quieter product.' },
        ],
      };
    case 'cards':
      return {
        id: uid('b'),
        type: 'cards',
        columns: 3,
        items: [
          { id: uid('i'), icon: '✦', title: 'Simple', text: 'Everything is a block.' },
          { id: uid('i'), icon: '◈', title: 'Fast', text: 'No setup, no waiting.' },
          { id: uid('i'), icon: '❖', title: 'Yours', text: 'Files stay in your folder.' },
        ],
      };
    case 'code':
      return {
        id: uid('b'),
        type: 'code',
        language: 'ts',
        code: "const greet = (name: string) => `Hello, ${name}`;",
      };
    case 'kpi':
      return {
        id: uid('b'),
        type: 'kpi',
        value: '3×',
        label: 'Faster',
        note: 'Measured across the first month of use.',
      };
    case 'people':
      return {
        id: uid('b'),
        type: 'people',
        items: [
          { id: uid('i'), name: 'Ada Lovelace', role: 'Research' },
          { id: uid('i'), name: 'Grace Hopper', role: 'Engineering' },
          { id: uid('i'), name: 'Alan Turing', role: 'Design' },
        ],
      };
    case 'progress':
      return {
        id: uid('b'),
        type: 'progress',
        items: [
          { id: uid('i'), label: 'Design', value: '82' },
          { id: uid('i'), label: 'Engineering', value: '64' },
          { id: uid('i'), label: 'Writing', value: '45' },
        ],
      };
    case 'gallery':
      return {
        id: uid('b'),
        type: 'gallery',
        columns: 2,
        items: [
          { id: uid('i'), image: { src: '' } },
          { id: uid('i'), image: { src: '' } },
        ],
      };
    case 'comparison':
      return {
        id: uid('b'),
        type: 'comparison',
        leftTitle: 'Before',
        rightTitle: 'After',
        left: [
          { id: uid('i'), text: 'Everything is manual' },
          { id: uid('i'), text: 'Slow feedback' },
          { id: uid('i'), text: 'Hard to share' },
        ],
        right: [
          { id: uid('i'), text: 'One calm workspace' },
          { id: uid('i'), text: 'Instant results' },
          { id: uid('i'), text: 'A file you own' },
        ],
      };
    case 'pricing':
      return {
        id: uid('b'),
        type: 'pricing',
        title: 'Simple pricing',
        subtitle: 'Start free. Upgrade when it earns it.',
        plans: [
          {
            id: uid('i'),
            name: 'Starter',
            price: '$0',
            period: 'forever',
            blurb: 'For trying things out.',
            features: [
              { id: uid('i'), text: 'Unlimited docs' },
              { id: uid('i'), text: 'Local files' },
              { id: uid('i'), text: 'HTML export' },
            ],
            action: 'Start free',
            featured: false,
          },
          {
            id: uid('i'),
            name: 'Studio',
            price: '$12',
            period: 'per month',
            blurb: 'For people who ship.',
            features: [
              { id: uid('i'), text: 'Everything in Starter' },
              { id: uid('i'), text: 'PDF export' },
              { id: uid('i'), text: 'Custom themes' },
            ],
            action: 'Choose Studio',
            featured: true,
          },
          {
            id: uid('i'),
            name: 'Team',
            price: '$29',
            period: 'per month',
            blurb: 'For small teams.',
            features: [
              { id: uid('i'), text: 'Everything in Studio' },
              { id: uid('i'), text: 'Shared library' },
              { id: uid('i'), text: 'Priority support' },
            ],
            action: 'Talk to us',
            featured: false,
          },
        ],
      };
    case 'faq':
      return {
        id: uid('b'),
        type: 'faq',
        title: 'Questions, answered',
        subtitle: 'The short version, without the small print.',
        items: [
          {
            id: uid('i'),
            question: 'Where are my files stored?',
            answer: 'In the folder you chose. Every project is a readable file.',
          },
          {
            id: uid('i'),
            question: 'Do I need an account?',
            answer: 'No. There is no cloud and no sign-in.',
          },
          {
            id: uid('i'),
            question: 'Can I export everything?',
            answer: 'Yes — PDF, HTML, and a self-contained slideshow.',
          },
        ],
      };
    case 'testimonials':
      return {
        id: uid('b'),
        type: 'testimonials',
        title: 'What people say',
        subtitle: 'A few words from people who use it every day.',
        items: [
          {
            id: uid('i'),
            quote: 'It disappears and lets me think. That is the highest compliment I can give a tool.',
            name: 'Maya Chen',
            role: 'Product designer',
          },
          {
            id: uid('i'),
            quote: 'I made a pitch deck on a train with no connection. It was ready before I arrived.',
            name: 'Lucas Moreau',
            role: 'Founder',
          },
        ],
      };
    case 'logos':
      return {
        id: uid('b'),
        type: 'logos',
        title: 'Trusted by teams at',
        items: [
          { id: uid('i'), name: 'Northwind' },
          { id: uid('i'), name: 'Halo' },
          { id: uid('i'), name: 'Atlas' },
          { id: uid('i'), name: 'Field' },
        ],
      };
    case 'contact':
      return {
        id: uid('b'),
        type: 'contact',
        title: 'Let’s talk.',
        text: 'Tell me what you are building. I read everything.',
        email: 'hello@example.com',
        action: 'Send an email',
      };
    case 'navbar':
      return {
        id: uid('b'),
        type: 'navbar',
        brand: 'Northwind',
        links: [
          { id: uid('l'), label: 'Product', href: '#features' },
          { id: uid('l'), label: 'About', href: '#about' },
          { id: uid('l'), label: 'Contact', href: '#contact' },
        ],
        action: 'Get started',
      };
    case 'hero':
      return {
        id: uid('b'),
        type: 'hero',
        eyebrow: '',
        title: 'Make something people remember.',
        subtitle: 'A calm, focused place to shape your next idea.',
        primaryLabel: 'Get started',
        secondaryLabel: 'Learn more',
        image: null,
      };
    case 'features':
      return {
        id: uid('b'),
        type: 'features',
        title: 'Built around what matters',
        subtitle: 'Three reasons this works.',
        items: [
          {
            id: uid('i'),
            icon: '✦',
            title: 'Simple by default',
            text: 'Everything is a block. Add one, move it, make it yours.',
          },
          {
            id: uid('i'),
            icon: '◈',
            title: 'Fast to shape',
            text: 'Drag, drop and type. No setup, no configuration.',
          },
          {
            id: uid('i'),
            icon: '❖',
            title: 'Yours to keep',
            text: 'Your work lives in a folder you own — never locked away.',
          },
        ],
      };
    case 'section':
      return {
        id: uid('b'),
        type: 'section',
        tone: 'plain',
        blocks: [
          { id: uid('b'), type: 'heading', level: 2, text: 'A section with room to breathe' },
          {
            id: uid('b'),
            type: 'text',
            text: 'Use sections to tell a longer story. Mix text, images, quotes and columns however you like.',
          },
        ],
      };
    case 'cta':
      return {
        id: uid('b'),
        type: 'cta',
        title: 'Ready when you are.',
        text: 'Take the next step. It only takes a minute.',
        buttonLabel: 'Start now',
      };
    case 'footer':
      return {
        id: uid('b'),
        type: 'footer',
        brand: 'Northwind',
        tagline: 'Made with Netral.',
        links: [
          { id: uid('l'), label: 'Privacy', href: '#' },
          { id: uid('l'), label: 'Contact', href: '#' },
        ],
      };
    default:
      return textBlock();
  }
}

export function newSlide(layout: SlideLayout = 'content', title = 'New slide'): Slide {
  return {
    id: uid('s'),
    title,
    layout,
    blocks: [textBlock()],
  };
}

export function slideLabel(slide: Slide): string {
  const title = slide.title.trim();
  return title || 'Untitled slide';
}

export function blankDocument(kind: ProjectKind, title: string): NetralDoc {
  const now = new Date().toISOString();
  return {
    format: 'netral',
    version: 1,
    kind,
    id: uid('d'),
    title,
    theme: DEFAULT_THEME_ID,
    createdAt: now,
    updatedAt: now,
    slides: [],
    blocks: [],
  };
}

/** A brand new project: a title and one empty line to start typing on. */
export function createDocument(kind: ProjectKind, title: string): NetralDoc {
  const doc = blankDocument(kind, title);
  if (kind === 'deck') {
    doc.slides = [{ id: uid('s'), title, layout: 'cover', blocks: [textBlock()] }];
  } else if (kind === 'doc') {
    doc.blocks = [textBlock()];
  }
  return doc;
}

export function defaultTitleFor(kind: ProjectKind): string {
  switch (kind) {
    case 'deck':
      return 'Untitled deck';
    case 'block':
      return 'Untitled block';
    case 'doc':
      return 'Untitled doc';
  }
}

import { uid } from '../lib/utils';
import {
  blankDocument,
  createBlock,
  headingBlock,
  listBlock,
  textBlock,
} from './factory';
import type {
  Block,
  CtaBlock,
  FeaturesBlock,
  FooterBlock,
  HeroBlock,
  NavbarBlock,
  NetralDoc,
  ProjectKind,
  QuoteBlock,
  SiteSectionBlock,
  Slide,
  SlideLayout,
} from './types';

export interface Template {
  id: string;
  kind: ProjectKind;
  name: string;
  blurb: string;
  theme: string;
  build(title: string): NetralDoc;
}

function deckDoc(
  title: string,
  theme: string,
  slides: Array<{ title: string; layout: SlideLayout; blocks: Block[] }>,
): NetralDoc {
  const doc = blankDocument('deck', title);
  doc.theme = theme;
  doc.slides = slides.map<Slide>((slide) => ({ id: uid('s'), ...slide }));
  return doc;
}

function docDoc(title: string, theme: string, blocks: Block[]): NetralDoc {
  const doc = blankDocument('doc', title);
  doc.theme = theme;
  doc.blocks = blocks;
  return doc;
}

function siteDoc(title: string, theme: string, blocks: Block[]): NetralDoc {
  const doc = blankDocument('block', title);
  doc.theme = theme;
  doc.blocks = blocks;
  return doc;
}

function navbar(brand: string, labels: string[]): NavbarBlock {
  return {
    ...(createBlock('navbar') as NavbarBlock),
    brand,
    links: labels.map((label) => ({ id: uid('l'), label, href: `#${label.toLowerCase()}` })),
    action: 'Get started',
  };
}

function hero(overrides: Partial<HeroBlock> = {}): HeroBlock {
  return { ...(createBlock('hero') as HeroBlock), ...overrides };
}

function features(overrides: Partial<FeaturesBlock> = {}): FeaturesBlock {
  return { ...(createBlock('features') as FeaturesBlock), ...overrides };
}

function footer(brand: string, tagline: string): FooterBlock {
  return {
    ...(createBlock('footer') as FooterBlock),
    brand,
    tagline,
    links: [
      { id: uid('l'), label: 'Privacy', href: '#' },
      { id: uid('l'), label: 'Contact', href: '#' },
    ],
  };
}

const PITCH: Template = {
  id: 'deck-pitch',
  kind: 'deck',
  name: 'Pitch',
  blurb: 'Problem, approach, proof.',
  theme: 'modern',
  build: (title) =>
    deckDoc(title, 'modern', [
      {
        title,
        layout: 'cover',
        blocks: [textBlock('One clear idea, told well.')],
      },
      {
        title: 'The problem',
        layout: 'content',
        blocks: [
          listBlock('bullets', [
            'People scroll past noise',
            'The good work is hard to make',
            'Most tools get in the way',
          ]),
        ],
      },
      {
        title: 'What we do',
        layout: 'content',
        blocks: [
          listBlock('bullets', [
            'Start from a blank page',
            'Add only what matters',
            'Share it anywhere',
          ]),
        ],
      },
      {
        title: 'By the numbers',
        layout: 'content',
        blocks: [
          {
            id: uid('b'),
            type: 'stats',
            items: [
              { id: uid('i'), value: '3×', label: 'Faster' },
              { id: uid('i'), value: '100%', label: 'Local' },
              { id: uid('i'), value: '0', label: 'Accounts' },
            ],
          },
        ],
      },
    ]),
};

const UPDATE: Template = {
  id: 'deck-update',
  kind: 'deck',
  name: 'Update',
  blurb: 'A short weekly recap.',
  theme: 'ocean',
  build: (title) =>
    deckDoc(title, 'tide', [
      {
        title,
        layout: 'cover',
        blocks: [textBlock('A short look at where things stand.')],
      },
      {
        title: 'This week',
        layout: 'content',
        blocks: [
          listBlock('bullets', [
            'Shipped the new editor',
            'Fixed the save loop',
            'Wrote the release notes',
          ]),
        ],
      },
      {
        title: 'Next week',
        layout: 'content',
        blocks: [
          listBlock('numbers', [
            'Polish the empty states',
            'Test on a clean machine',
            'Cut the release',
          ]),
        ],
      },
      {
        title: 'Keep in mind',
        layout: 'section',
        blocks: [
          {
            id: uid('b'),
            type: 'quote',
            text: 'Momentum is a series of small, finished things.',
            author: 'Netral',
          },
        ],
      },
    ]),
};

const MINIMAL: Template = {
  id: 'deck-minimal',
  kind: 'deck',
  name: 'Minimal',
  blurb: 'Fewer words, more space.',
  theme: 'editorial',
  build: (title) =>
    deckDoc(title, 'editorial', [
      {
        title,
        layout: 'cover',
        blocks: [textBlock('Fewer words. More room.')],
      },
      {
        title: 'Make it quiet',
        layout: 'section',
        blocks: [textBlock('The best slides ask for attention once.')],
      },
      {
        title: 'Three things',
        layout: 'content',
        blocks: [
          listBlock('bullets', ['A clear point', 'A little proof', 'A next step']),
        ],
      },
    ]),
};

const NOTES: Template = {
  id: 'doc-notes',
  kind: 'doc',
  name: 'Notes',
  blurb: 'A clean space to think.',
  theme: 'minimal',
  build: (title) =>
    docDoc(title, 'minimal', [
      textBlock('A quiet place to collect what matters.'),
      headingBlock(2, 'Today'),
      listBlock('bullets', ['What I noticed', 'What I decided', 'What I will do next']),
      headingBlock(2, 'Later'),
      listBlock('todo', ['Revisit this on Monday', 'Share it with someone']),
    ]),
};

const BRIEF: Template = {
  id: 'doc-brief',
  kind: 'doc',
  name: 'Brief',
  blurb: 'Align everyone before the work.',
  theme: 'editorial',
  build: (title) =>
    docDoc(title, 'editorial', [
      textBlock('One page to align everyone before the work starts.'),
      headingBlock(2, 'Goal'),
      textBlock('Say what success looks like in a sentence.'),
      headingBlock(2, 'Scope'),
      listBlock('bullets', ['What is included', 'What is explicitly not']),
      {
        id: uid('b'),
        type: 'callout',
        text: 'The smaller the first version, the sooner you learn.',
        icon: '✦',
        tone: 'neutral',
      },
      headingBlock(2, 'Open questions'),
      listBlock('todo', ['Who decides?', 'What is the deadline?']),
    ]),
};

const MEETING: Template = {
  id: 'doc-meeting',
  kind: 'doc',
  name: 'Meeting',
  blurb: 'Agenda, notes, next steps.',
  theme: 'ocean',
  build: (title) =>
    docDoc(title, 'tide', [
      textBlock('A short record of what was said and what happens next.'),
      headingBlock(2, 'Agenda'),
      listBlock('numbers', ['Context', 'Decisions', 'Next steps']),
      headingBlock(2, 'Notes'),
      textBlock(''),
      headingBlock(2, 'Actions'),
      listBlock('todo', ['Assign an owner', 'Set a date']),
    ]),
};

const LANDING: Template = {
  id: 'block-landing',
  kind: 'block',
  name: 'Landing',
  blurb: 'A complete one-page site.',
  theme: 'modern',
  build: (title) =>
    siteDoc(title, 'modern', [
      navbar('Northwind', ['Product', 'About', 'Contact']),
      hero(),
      features(),
      {
        ...(createBlock('section') as SiteSectionBlock),
        blocks: [
          headingBlock(2, 'Made for people who would rather create'),
          textBlock(
            'This is a text section. Add columns, images or lists inside it. When you are done, export the whole page as a single HTML file — it works anywhere.',
          ),
          {
            id: uid('b'),
            type: 'stats',
            items: [
              { id: uid('i'), value: '3', label: 'Tools' },
              { id: uid('i'), value: '1', label: 'Folder' },
              { id: uid('i'), value: '0', label: 'Accounts' },
            ],
          },
        ],
      },
      createBlock('cta') as CtaBlock,
      footer('Northwind', 'Made with Netral.'),
    ]),
};

const LAUNCH: Template = {
  id: 'block-launch',
  kind: 'block',
  name: 'Launch',
  blurb: 'Announce something new.',
  theme: 'aurora',
  build: (title) =>
    siteDoc(title, 'bloom', [
      navbar('Halo', ['Features', 'Pricing', 'Contact']),
      hero({
        eyebrow: 'Now available',
        title: 'Everything you need. Nothing you do not.',
        subtitle: 'A small, fast tool that gets out of your way.',
        primaryLabel: 'Try it now',
        secondaryLabel: 'See how it works',
      }),
      features({
        title: 'Why it feels different',
        subtitle: 'Three decisions that shape everything.',
        items: [
          {
            id: uid('i'),
            icon: '✦',
            title: 'Instant',
            text: 'No setup, no waiting. Open it and start.',
          },
          {
            id: uid('i'),
            icon: '◈',
            title: 'Quiet',
            text: 'A calm interface that keeps you on the work.',
          },
          {
            id: uid('i'),
            icon: '❖',
            title: 'Yours',
            text: 'Files live in your folder, not ours.',
          },
        ],
      }),
      {
        ...(createBlock('cta') as CtaBlock),
        title: 'Be first in line.',
        text: 'It takes a minute to try and seconds to love.',
        buttonLabel: 'Get early access',
      },
      footer('Halo', 'A calmer way to launch.'),
    ]),
};

const PERSONAL: Template = {
  id: 'block-personal',
  kind: 'block',
  name: 'Personal',
  blurb: 'A quiet page about you.',
  theme: 'latte',
  build: (title) =>
    siteDoc(title, 'editorial', [
      navbar('Your name', ['About', 'Work', 'Contact']),
      hero({
        eyebrow: 'Hello',
        title: 'I make small things with care.',
        subtitle: 'A short page for the work and the person behind it.',
        primaryLabel: 'Say hello',
        secondaryLabel: 'See selected work',
      }),
      {
        ...(createBlock('section') as SiteSectionBlock),
        tone: 'muted',
        blocks: [
          headingBlock(2, 'About'),
          textBlock(
            'A paragraph or two is plenty. What you care about, what you are building, and how someone can reach you.',
          ),
          {
            id: uid('b'),
            type: 'quote',
            text: 'Good work is quiet. It does not need to shout.',
            author: '',
          } as QuoteBlock,
        ],
      },
      footer('Your name', 'Made with care.'),
    ]),
};

export const TEMPLATES: Template[] = [
  PITCH,
  UPDATE,
  MINIMAL,
  NOTES,
  BRIEF,
  MEETING,
  LANDING,
  LAUNCH,
  PERSONAL,
];

export function templatesFor(kind: ProjectKind): Template[] {
  return TEMPLATES.filter((template) => template.kind === kind);
}

export function templateById(id: string): Template | undefined {
  return TEMPLATES.find((template) => template.id === id);
}

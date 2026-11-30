import { Check, Image as ImageIcon, MoreHorizontal, Plus, RefreshCw, X } from 'lucide-react';
import { useEffect, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { focusFieldSoon, isBlankHtml, stripHtml, uid } from '../lib/utils';
import type {
  Block,
  CalloutBlock,
  CardsBlock,
  ChartBlock,
  CodeBlock,
  ColumnsBlock,
  ComparisonBlock,
  ContactBlock,
  CtaBlock,
  FaqBlock,
  FeaturesBlock,
  FooterBlock,
  GalleryBlock,
  HeadingBlock,
  HeroBlock,
  ImageBlock,
  KpiBlock,
  ListBlock,
  ListItem,
  LogosBlock,
  NavbarBlock,
  PeopleBlock,
  PricingBlock,
  ProgressBlock,
  QuoteBlock,
  SiteSectionBlock,
  StatsBlock,
  TableBlock,
  TestimonialsBlock,
  TextBlock,
  TimelineBlock,
} from '../model/types';
import type { RendererApi, RichFn } from './api';
import { Rich } from './primitives';

export function makeRich(api?: RendererApi): RichFn {
  if (api) return api.rich;
  return (html, _onChange, options) => (
    <Rich html={html} as={options.tag} className={options.className} />
  );
}

const ALIGN = (align?: string) => (align === 'center' ? 'is-center' : undefined);

function HeadingView({ block, api }: { block: HeadingBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  const tag = `h${block.level}` as 'h1' | 'h2' | 'h3';
  return (
    <div className={`nr-block ${ALIGN(block.align) ?? ''}`}>
      {rich(block.text, api ? (value) => api.patch(block.id, { text: value }) : null, {
        fieldId: block.id,
        tag,
        className: `nr-h nr-h${block.level}`,
        placeholder: 'Heading',
        role: 'primary',
      })}
    </div>
  );
}

function TextView({ block, api }: { block: TextBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  return (
    <div className={`nr-block ${ALIGN(block.align) ?? ''}`}>
      {rich(block.text, api ? (value) => api.patch(block.id, { text: value }) : null, {
        fieldId: block.id,
        tag: 'p',
        className: 'nr-p',
        placeholder: "Write something, or type '/' for blocks",
        role: 'primary',
      })}
    </div>
  );
}

function ListView({ block, api }: { block: ListBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  const items = block.items;
  const update = (next: ListItem[]) => api?.patch(block.id, { items: next });

  const addAfter = (itemId: string) => {
    if (!api) return;
    const index = items.findIndex((item) => item.id === itemId);
    const current = items[index];
    if (index === items.length - 1 && current && isBlankHtml(current.text)) {
      api.exitList(block.id);
      return;
    }
    const next = items.slice();
    const item: ListItem = { id: uid('i'), text: '', ...(block.type === 'todo' ? { checked: false } : {}) };
    next.splice(index + 1, 0, item);
    update(next);
    focusFieldSoon(item.id);
  };

  const remove = (itemId: string) => {
    if (!api) return;
    const index = items.findIndex((item) => item.id === itemId);
    if (items.length === 1) {
      api.removeBlock(block.id);
      return;
    }
    const next = items.filter((item) => item.id !== itemId);
    update(next);
    const neighbor = items[index - 1] ?? items[index + 1];
    if (neighbor) focusFieldSoon(neighbor.id);
  };

  const toggle = (itemId: string) => {
    update(items.map((item) => (item.id === itemId ? { ...item, checked: !item.checked } : item)));
  };

  const Tag = block.type === 'numbers' ? 'ol' : 'ul';
  const className =
    block.type === 'numbers' ? 'nr-numbers' : block.type === 'todo' ? 'nr-bullets nr-todos' : 'nr-bullets';

  return (
    <Tag className={`nr-block ${className}`}>
      {items.map((item) => (
        <li key={item.id} className={`nr-li ${block.type === 'todo' ? 'is-todo' : ''} ${item.checked ? 'is-done' : ''}`}>
          {block.type === 'todo' &&
            (api ? (
              <button
                type="button"
                role="checkbox"
                aria-checked={Boolean(item.checked)}
                className={`nr-check ${item.checked ? 'is-checked' : ''}`}
                onClick={() => toggle(item.id)}
              >
                <Check size={12} strokeWidth={3} />
              </button>
            ) : (
              <span className={`nr-check ${item.checked ? 'is-checked' : ''}`} aria-hidden="true">
                <Check size={12} strokeWidth={3} />
              </span>
            ))}
          {rich(
            item.text,
            api
              ? (value) =>
                  update(items.map((entry) => (entry.id === item.id ? { ...entry, text: value } : entry)))
              : null,
            {
              fieldId: item.id,
              tag: 'span',
              className: 'nr-li-text',
              placeholder: block.type === 'todo' ? 'To-do' : 'List item',
              role: 'secondary',
              onEnter: api ? () => addAfter(item.id) : undefined,
              onBackspaceEmpty: api ? () => remove(item.id) : undefined,
            },
          )}
        </li>
      ))}
    </Tag>
  );
}

function QuoteView({ block, api }: { block: QuoteBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  return (
    <blockquote className="nr-block nr-quote">
      {rich(block.text, api ? (value) => api.patch(block.id, { text: value }) : null, {
        fieldId: block.id,
        tag: 'p',
        className: 'nr-quote-text',
        placeholder: 'A quote worth keeping',
        role: 'primary',
      })}
      {(api || block.author) &&
        rich(block.author ?? '', api ? (value) => api.patch(block.id, { author: value }) : null, {
          fieldId: `${block.id}:author`,
          tag: 'cite',
          className: 'nr-quote-author',
          placeholder: 'Author',
          singleLine: true,
        })}
    </blockquote>
  );
}

function ImageView({ block, api }: { block: ImageBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  const src = block.image.src;

  if (!src) {
    if (!api) return null;
    return (
      <div className="nr-block nr-image-empty" data-image-slot={block.id}>
        <button type="button" className="nr-image-empty-btn" onClick={() => api.chooseImage(block.id)}>
          <ImageIcon size={18} />
          <span>Add an image</span>
        </button>
        <span className="nr-image-empty-hint">or drop one here</span>
      </div>
    );
  }

  return (
    <figure className="nr-block nr-image" data-image-slot={block.id}>
      <div className="nr-image-frame">
        <img src={src} alt={block.image.alt ?? ''} loading="lazy" draggable={false} />
        {api && (
          <div className="nr-image-tools">
            <button type="button" title="Replace image" onClick={() => api.chooseImage(block.id)}>
              <RefreshCw size={14} />
            </button>
            <button
              type="button"
              title="Remove image"
              onClick={() => api.patch(block.id, { image: { ...block.image, src: '' } })}
            >
              <X size={14} />
            </button>
          </div>
        )}
      </div>
      {(api || block.image.caption) &&
        rich(block.image.caption ?? '', api ? (value) => api.patch(block.id, { image: { ...block.image, caption: value } }) : null, {
          fieldId: `${block.id}:caption`,
          tag: 'figcaption',
          className: 'nr-caption',
          placeholder: 'Add a caption',
          singleLine: true,
        })}
    </figure>
  );
}

function CalloutView({ block, api }: { block: CalloutBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  return (
    <div className={`nr-block nr-callout ${block.tone === 'accent' ? 'is-accent' : ''}`}>
      <span className="nr-callout-icon" aria-hidden="true">
        {block.icon || '💡'}
      </span>
      <div className="nr-callout-body">
        {rich(block.text, api ? (value) => api.patch(block.id, { text: value }) : null, {
          fieldId: block.id,
          tag: 'p',
          className: 'nr-p',
          placeholder: 'Something worth pointing out',
          role: 'primary',
        })}
      </div>
    </div>
  );
}

function StatsView({ block, api }: { block: StatsBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  const items = block.items;
  const update = (next: StatsBlock['items']) => api?.patch(block.id, { items: next });

  return (
    <div
      className="nr-block nr-stats"
      style={{ gridTemplateColumns: `repeat(${Math.max(1, items.length)}, minmax(0, 1fr))` }}
    >
      {items.map((item) => (
        <div className="nr-stat" key={item.id}>
          {rich(item.value, api ? (value) => update(items.map((entry) => (entry.id === item.id ? { ...entry, value } : entry))) : null, {
            fieldId: `${item.id}:value`,
            tag: 'div',
            className: 'nr-stat-value',
            placeholder: '10×',
            singleLine: true,
          })}
          {rich(item.label, api ? (value) => update(items.map((entry) => (entry.id === item.id ? { ...entry, label: value } : entry))) : null, {
            fieldId: `${item.id}:label`,
            tag: 'div',
            className: 'nr-stat-label',
            placeholder: 'Label',
            singleLine: true,
          })}
          {api && items.length > 1 && (
            <button
              type="button"
              className="nr-stat-remove"
              title="Remove stat"
              onClick={() => update(items.filter((entry) => entry.id !== item.id))}
            >
              <X size={12} />
            </button>
          )}
        </div>
      ))}
      {api && (
        <button
          type="button"
          className="nr-stat-add"
          title="Add a stat"
          onClick={() =>
            update([...items, { id: uid('i'), value: '10×', label: 'Label' }])
          }
        >
          <Plus size={16} />
        </button>
      )}
    </div>
  );
}

function ColumnsView({ block, api }: { block: ColumnsBlock; api?: RendererApi }) {
  return (
    <div
      className="nr-block nr-columns"
      style={{ gridTemplateColumns: `repeat(${Math.max(1, block.columns.length)}, minmax(0, 1fr))` }}
    >
      {block.columns.map((column) => (
        <div className="nr-col" key={column.id}>
          {api ? (
            api.nested(column.blocks, (next) =>
              api.patch(block.id, {
                columns: block.columns.map((entry) =>
                  entry.id === column.id ? { ...entry, blocks: next } : entry,
                ),
              }),
            )
          ) : (
            <BlocksView blocks={column.blocks} api={api} />
          )}
        </div>
      ))}
    </div>
  );
}

function NavbarView({ block, api }: { block: NavbarBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  const links = block.links;
  const updateLinks = (next: NavbarBlock['links']) => api?.patch(block.id, { links: next });

  return (
    <header className="nr-nav">
      <div className="nr-nav-inner">
        <div className="nr-nav-brand">
          {rich(block.brand, api ? (value) => api.patch(block.id, { brand: value }) : null, {
            fieldId: `${block.id}:brand`,
            tag: 'span',
            className: 'nr-brand',
            placeholder: 'Brand',
            singleLine: true,
          })}
        </div>
        <nav className="nr-nav-links" aria-label="Main">
          {links.map((link) =>
            api ? (
              <span className="nr-nav-link" key={link.id}>
                {rich(link.label, (value) => updateLinks(links.map((entry) => (entry.id === link.id ? { ...entry, label: value } : entry))), {
                  fieldId: link.id,
                  tag: 'span',
                  placeholder: 'Link',
                  singleLine: true,
                })}
                {links.length > 1 && (
                  <button
                    type="button"
                    className="nr-mini-btn"
                    title="Remove link"
                    onClick={() => updateLinks(links.filter((entry) => entry.id !== link.id))}
                  >
                    <X size={10} />
                  </button>
                )}
              </span>
            ) : (
              <a className="nr-nav-link" key={link.id} href={link.href || '#'}>
                <Rich html={link.label} as="span" />
              </a>
            ),
          )}
          {api && (
            <button
              type="button"
              className="nr-mini-btn nr-nav-add"
              title="Add a link"
              onClick={() => updateLinks([...links, { id: uid('l'), label: 'Link', href: '#' }])}
            >
              <Plus size={12} />
            </button>
          )}
        </nav>
        {(api || block.action) && (
          <span className="nr-btn nr-btn-primary nr-btn-sm nr-nav-action">
            {rich(block.action, api ? (value) => api.patch(block.id, { action: value }) : null, {
              fieldId: `${block.id}:action`,
              tag: 'span',
              placeholder: 'Button',
              singleLine: true,
            })}
          </span>
        )}
      </div>
    </header>
  );
}

function HeroView({ block, api }: { block: HeroBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  const hasImage = Boolean(block.image?.src);

  return (
    <section className={`nr-hero ${hasImage ? 'has-image' : ''}`}>
      <div className="nr-hero-inner">
        <div className="nr-hero-copy">
          {(api || block.eyebrow) && (
            <div className="nr-eyebrow">
              {rich(block.eyebrow, api ? (value) => api.patch(block.id, { eyebrow: value }) : null, {
                fieldId: `${block.id}:eyebrow`,
                tag: 'span',
                placeholder: 'Eyebrow',
                singleLine: true,
              })}
            </div>
          )}
          {rich(block.title, api ? (value) => api.patch(block.id, { title: value }) : null, {
            fieldId: `${block.id}:title`,
            tag: 'h1',
            className: 'nr-hero-title',
            placeholder: 'Your headline',
            role: 'secondary',
            onEnter: api ? () => api.focusField(`${block.id}:subtitle`) : undefined,
          })}
          {rich(block.subtitle, api ? (value) => api.patch(block.id, { subtitle: value }) : null, {
            fieldId: `${block.id}:subtitle`,
            tag: 'p',
            className: 'nr-hero-sub',
            placeholder: 'One sentence that explains it.',
          })}
          <div className="nr-hero-actions">
            {(api || block.primaryLabel) &&
              (api ? (
                <span className="nr-btn nr-btn-primary">
                  {rich(block.primaryLabel, (value) => api.patch(block.id, { primaryLabel: value }), {
                    fieldId: `${block.id}:primary`,
                    tag: 'span',
                    placeholder: 'Primary button',
                    singleLine: true,
                  })}
                </span>
              ) : (
                <a className="nr-btn nr-btn-primary" href="#contact">
                  <Rich html={block.primaryLabel} as="span" />
                </a>
              ))}
            {(api || block.secondaryLabel) &&
              (api ? (
                <span className="nr-btn nr-btn-ghost">
                  {rich(block.secondaryLabel, (value) => api.patch(block.id, { secondaryLabel: value }), {
                    fieldId: `${block.id}:secondary`,
                    tag: 'span',
                    placeholder: 'Secondary button',
                    singleLine: true,
                  })}
                </span>
              ) : (
                <a className="nr-btn nr-btn-ghost" href="#features">
                  <Rich html={block.secondaryLabel} as="span" />
                </a>
              ))}
            {api && !hasImage && (
              <button type="button" className="nr-hero-addimage" onClick={() => api.chooseImage(block.id)}>
                <ImageIcon size={14} /> Add an image
              </button>
            )}
          </div>
        </div>
        {hasImage && (
          <div className="nr-hero-media" data-image-slot={block.id}>
            <img src={block.image?.src} alt={block.image?.alt ?? ''} draggable={false} />
            {api && (
              <div className="nr-image-tools">
                <button type="button" title="Replace image" onClick={() => api.chooseImage(block.id)}>
                  <RefreshCw size={14} />
                </button>
                <button
                  type="button"
                  title="Remove image"
                  onClick={() => api.patch(block.id, { image: null })}
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function FeaturesView({ block, api }: { block: FeaturesBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  const items = block.items;
  const update = (next: FeaturesBlock['items']) => api?.patch(block.id, { items: next });

  return (
    <section className="nr-features" id="features">
      <div className="nr-sec-inner">
        {rich(block.title, api ? (value) => api.patch(block.id, { title: value }) : null, {
          fieldId: `${block.id}:title`,
          tag: 'h2',
          className: 'nr-section-title',
          placeholder: 'Section title',
          onEnter: api ? () => api.focusField(`${block.id}:subtitle`) : undefined,
        })}
        {(api || block.subtitle) &&
          rich(block.subtitle, api ? (value) => api.patch(block.id, { subtitle: value }) : null, {
            fieldId: `${block.id}:subtitle`,
            tag: 'p',
            className: 'nr-section-sub',
            placeholder: 'A short introduction.',
          })}
        <div className="nr-feature-grid">
          {items.map((item) => (
            <article className="nr-feature" key={item.id}>
              <div className="nr-feature-icon">
                {rich(item.icon, api ? (value) => update(items.map((entry) => (entry.id === item.id ? { ...entry, icon: value } : entry))) : null, {
                  fieldId: `${item.id}:icon`,
                  tag: 'span',
                  placeholder: '✦',
                  singleLine: true,
                })}
              </div>
              {rich(item.title, api ? (value) => update(items.map((entry) => (entry.id === item.id ? { ...entry, title: value } : entry))) : null, {
                fieldId: `${item.id}:title`,
                tag: 'h3',
                className: 'nr-feature-title',
                placeholder: 'Feature name',
                singleLine: true,
              })}
              {rich(item.text, api ? (value) => update(items.map((entry) => (entry.id === item.id ? { ...entry, text: value } : entry))) : null, {
                fieldId: `${item.id}:text`,
                tag: 'p',
                className: 'nr-feature-text',
                placeholder: 'Describe it in a sentence.',
              })}
              {api && items.length > 1 && (
                <button
                  type="button"
                  className="nr-feature-remove"
                  title="Remove"
                  onClick={() => update(items.filter((entry) => entry.id !== item.id))}
                >
                  <X size={12} />
                </button>
              )}
            </article>
          ))}
          {api && (
            <button
              type="button"
              className="nr-feature nr-feature-add"
              onClick={() =>
                update([
                  ...items,
                  { id: uid('i'), icon: '✦', title: 'New feature', text: 'What makes it useful?' },
                ])
              }
            >
              <Plus size={18} />
              <span>Add a feature</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

function SiteSectionView({ block, api }: { block: SiteSectionBlock; api?: RendererApi }) {
  return (
    <section className={`nr-section tone-${block.tone}`}>
      <div className="nr-sec-inner">
        {api ? (
          api.nested(block.blocks, (next) => api.patch(block.id, { blocks: next }))
        ) : (
          <BlocksView blocks={block.blocks} api={api} />
        )}
      </div>
    </section>
  );
}

function CtaView({ block, api }: { block: CtaBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  return (
    <section className="nr-cta" id="contact">
      <div className="nr-cta-inner">
        {rich(block.title, api ? (value) => api.patch(block.id, { title: value }) : null, {
          fieldId: `${block.id}:title`,
          tag: 'h2',
          className: 'nr-cta-title',
          placeholder: 'Ready when you are.',
          onEnter: api ? () => api.focusField(`${block.id}:text`) : undefined,
        })}
        {rich(block.text, api ? (value) => api.patch(block.id, { text: value }) : null, {
          fieldId: `${block.id}:text`,
          tag: 'p',
          className: 'nr-cta-text',
          placeholder: 'One line about what happens next.',
        })}
        {api ? (
          <span className="nr-btn nr-btn-primary">
            {rich(block.buttonLabel, (value) => api.patch(block.id, { buttonLabel: value }), {
              fieldId: `${block.id}:button`,
              tag: 'span',
              placeholder: 'Button',
              singleLine: true,
            })}
          </span>
        ) : (
          <a className="nr-btn nr-btn-primary" href="#contact">
            <Rich html={block.buttonLabel} as="span" />
          </a>
        )}
      </div>
    </section>
  );
}

function FooterView({ block, api }: { block: FooterBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  const links = block.links;
  const updateLinks = (next: FooterBlock['links']) => api?.patch(block.id, { links: next });

  return (
    <footer className="nr-footer">
      <div className="nr-footer-inner">
        <div className="nr-footer-brand">
          {rich(block.brand, api ? (value) => api.patch(block.id, { brand: value }) : null, {
            fieldId: `${block.id}:brand`,
            tag: 'span',
            className: 'nr-brand',
            placeholder: 'Brand',
            singleLine: true,
          })}
          {(api || block.tagline) &&
            rich(block.tagline, api ? (value) => api.patch(block.id, { tagline: value }) : null, {
              fieldId: `${block.id}:tagline`,
              tag: 'span',
              className: 'nr-footer-tagline',
              placeholder: 'A small line about you.',
              singleLine: true,
            })}
        </div>
        <div className="nr-footer-links">
          {links.map((link) =>
            api ? (
              <span className="nr-footer-link" key={link.id}>
                {rich(link.label, (value) => updateLinks(links.map((entry) => (entry.id === link.id ? { ...entry, label: value } : entry))), {
                  fieldId: link.id,
                  tag: 'span',
                  singleLine: true,
                  placeholder: 'Link',
                })}
                {links.length > 1 && (
                  <button
                    type="button"
                    className="nr-mini-btn"
                    title="Remove link"
                    onClick={() => updateLinks(links.filter((entry) => entry.id !== link.id))}
                  >
                    <X size={10} />
                  </button>
                )}
              </span>
            ) : (
              <a className="nr-footer-link" key={link.id} href={link.href || '#'}>
                <Rich html={link.label} as="span" />
              </a>
            ),
          )}
          {api && (
            <button
              type="button"
              className="nr-mini-btn"
              title="Add a link"
              onClick={() => updateLinks([...links, { id: uid('l'), label: 'Link', href: '#' }])}
            >
              <Plus size={12} />
            </button>
          )}
        </div>
      </div>
      <div className="nr-footer-note">Made with Netral</div>
    </footer>
  );
}

function initialsOf(name: string): string {
  const parts = stripHtml(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '—';
  return parts
    .slice(0, 2)
    .map((part) => Array.from(part)[0]?.toUpperCase() ?? '')
    .join('');
}

function parseNumber(value: string): number {
  const numeric = Number(stripHtml(value).replace(/[^0-9.+-.]/g, ''));
  return Number.isFinite(numeric) ? numeric : 0;
}

type TableMenu = {
  kind: 'col' | 'row';
  index: number;
  x: number;
  y: number;
  bg: string;
  fg: string;
  line: string;
  radius: string;
};

function TableView({ block, api }: { block: TableBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  const columns = Math.max(1, block.header.length);
  const update = (patch: Record<string, unknown>) => api?.patch(block.id, patch);
  const [menu, setMenu] = useState<TableMenu | null>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest('.nr-table-menu-pop') && !target?.closest('.nr-table-menu-btn')) {
        setMenu(null);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenu(null);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [menu]);

  const openMenu = (
    event: ReactMouseEvent<HTMLButtonElement>,
    kind: 'col' | 'row',
    index: number,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    if (menu && menu.kind === kind && menu.index === index) {
      setMenu(null);
      return;
    }
    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();
    const root = button.closest('.nr') as HTMLElement | null;
    const css = root ? getComputedStyle(root) : null;
    const read = (name: string, fallback: string) => css?.getPropertyValue(name).trim() || fallback;
    setMenu({
      kind,
      index,
      x: Math.max(8, Math.min(rect.left, window.innerWidth - 196)),
      y: rect.bottom + 4,
      bg: read('--nr-bg', '#ffffff'),
      fg: read('--nr-fg', '#111111'),
      line: read('--nr-line', '#dddddd'),
      radius: read('--nr-radius', '6px'),
    });
  };

  const setHeader = (index: number, value: string) =>
    update({ header: block.header.map((cell, i) => (i === index ? value : cell)) });
  const setCell = (rowIndex: number, colIndex: number, value: string) =>
    update({
      rows: block.rows.map((row, i) =>
        i === rowIndex
          ? { ...row, cells: row.cells.map((cell, j) => (j === colIndex ? value : cell)) }
          : row,
      ),
    });

  const insertRow = (at: number) => {
    const row = { id: uid('r'), cells: Array.from({ length: columns }, () => '') };
    update({ rows: [...block.rows.slice(0, at), row, ...block.rows.slice(at)] });
  };
  const removeRow = (rowIndex: number) => update({ rows: block.rows.filter((_, i) => i !== rowIndex) });
  const insertColumn = (at: number) =>
    update({
      header: [...block.header.slice(0, at), 'Column', ...block.header.slice(at)],
      rows: block.rows.map((row) => ({
        ...row,
        cells: [...row.cells.slice(0, at), '', ...row.cells.slice(at)],
      })),
    });
  const removeColumn = (colIndex: number) =>
    update({
      header: block.header.filter((_, i) => i !== colIndex),
      rows: block.rows.map((row) => ({ ...row, cells: row.cells.filter((_, i) => i !== colIndex) })),
    });
  const focusCell = (rowIndex: number, colIndex: number) => {
    const row = block.rows[rowIndex];
    if (row) focusFieldSoon(`${row.id}:c:${colIndex}`);
  };
  const run = (action: () => void) => {
    action();
    setMenu(null);
  };

  return (
    <div className="nr-block nr-table-wrap">
      <table className="nr-table">
        <thead>
          <tr>
            {block.header.map((cell, col) => (
              <th key={col} className="nr-table-th">
                <span className="nr-table-head">
                  {rich(cell, api ? (value) => setHeader(col, value) : null, {
                    fieldId: `${block.id}:h:${col}`,
                    tag: 'span',
                    placeholder: 'Header',
                    singleLine: true,
                    onEnter: api ? () => focusCell(0, col) : undefined,
                  })}
                </span>
                {api ? (
                  <button
                    type="button"
                    className="nr-table-menu-btn"
                    title="Column options"
                    aria-label="Column options"
                    onClick={(event) => openMenu(event, 'col', col)}
                  >
                    <MoreHorizontal size={13} />
                  </button>
                ) : null}
              </th>
            ))}
            {api ? <th className="nr-table-gutter" aria-hidden="true" /> : null}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, rowIndex) => (
            <tr key={row.id}>
              {block.header.map((_, col) => (
                <td key={col} className="nr-table-td">
                  {rich(row.cells[col] ?? '', api ? (value) => setCell(rowIndex, col, value) : null, {
                    fieldId: `${row.id}:c:${col}`,
                    tag: 'span',
                    placeholder: '',
                    onEnter: api
                      ? () => {
                          if (col < block.header.length - 1) focusCell(rowIndex, col + 1);
                          else if (block.rows[rowIndex + 1]) {
                            focusFieldSoon(`${block.rows[rowIndex + 1].id}:c:0`);
                          } else {
                            const row = {
                              id: uid('r'),
                              cells: Array.from({ length: columns }, () => ''),
                            };
                            update({ rows: [...block.rows, row] });
                            focusFieldSoon(`${row.id}:c:0`);
                          }
                        }
                      : undefined,
                  })}
                </td>
              ))}
              {api ? (
                <td className="nr-table-gutter">
                  <button
                    type="button"
                    className="nr-table-menu-btn"
                    title="Row options"
                    aria-label="Row options"
                    onClick={(event) => openMenu(event, 'row', rowIndex)}
                  >
                    <MoreHorizontal size={13} />
                  </button>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
      {api && menu
        ? createPortal(
            <div
              className="nr-table-menu-pop"
              role="menu"
              style={{
                left: menu.x,
                top: menu.y,
                background: menu.bg,
                color: menu.fg,
                borderColor: menu.line,
                borderRadius: menu.radius,
              }}
            >
              {menu.kind === 'col' ? (
                <>
                  <button type="button" onClick={() => run(() => insertColumn(menu.index))}>
                    Insert column left
                  </button>
                  <button type="button" onClick={() => run(() => insertColumn(menu.index + 1))}>
                    Insert column right
                  </button>
                  <span className="nr-table-menu-sep" style={{ background: menu.line }} />
                  <button
                    type="button"
                    className="is-danger"
                    disabled={columns <= 1}
                    onClick={() => run(() => removeColumn(menu.index))}
                  >
                    Delete column
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => run(() => insertRow(menu.index))}>
                    Insert row above
                  </button>
                  <button type="button" onClick={() => run(() => insertRow(menu.index + 1))}>
                    Insert row below
                  </button>
                  <span className="nr-table-menu-sep" style={{ background: menu.line }} />
                  <button
                    type="button"
                    className="is-danger"
                    disabled={block.rows.length <= 1}
                    onClick={() => run(() => removeRow(menu.index))}
                  >
                    Delete row
                  </button>
                </>
              )}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function ChartSvg({ block, values }: { block: ChartBlock; values: number[] }) {
  const width = 560;
  const height = 280;
  const pad = { top: 26, right: 18, bottom: 34, left: 18 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const baseline = pad.top + innerH;
  const max = Math.max(1, ...values.map((value) => Math.abs(value)));
  const labels = block.items.map((item) => stripHtml(item.label));
  const opacities = [1, 0.82, 0.64, 0.48, 0.34, 0.24];

  if (block.variant === 'donut') {
    const total = values.reduce((sum, value) => sum + Math.abs(value), 0);
    const cx = pad.left + innerW * 0.3;
    const cy = height / 2;
    const outer = Math.min(innerW * 0.42, innerH * 0.48);
    const inner = outer * 0.62;
    let angle = -Math.PI / 2;
    const segments = values.map((value, index) => {
      const span = total ? (Math.abs(value) / total) * Math.PI * 2 : 0;
      const start = angle;
      angle += span;
      return { start, end: angle, index };
    });
    const pointAt = (radius: number, current: number) =>
      `${cx + Math.cos(current) * radius} ${cy + Math.sin(current) * radius}`;
    const arcPath = (start: number, end: number) => {
      const large = end - start > Math.PI ? 1 : 0;
      return `M ${pointAt(outer, start)} A ${outer} ${outer} 0 ${large} 1 ${pointAt(
        outer,
        end,
      )} L ${pointAt(inner, end)} A ${inner} ${inner} 0 ${large} 0 ${pointAt(inner, start)} Z`;
    };

    return (
      <svg className="nr-chart-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={stripHtml(block.title) || 'Chart'}>
        {segments.map((segment) => (
          <path
            key={segment.index}
            d={arcPath(segment.start, segment.end)}
            fill="var(--nr-accent)"
            opacity={opacities[segment.index % opacities.length]}
          />
        ))}
        <text x={cx} y={cy + 5} textAnchor="middle" className="nr-chart-total">
          {total ? Math.round(total) : '—'}
        </text>
        {block.items.map((item, index) => (
          <g key={item.id} transform={`translate(${pad.left + innerW * 0.64}, ${pad.top + 18 + index * 24})`}>
            <rect width="9" height="9" rx="2" fill="var(--nr-accent)" opacity={opacities[index % opacities.length]} />
            <text x="15" y="8" className="nr-chart-legend">
              {labels[index] || '—'} · {values[index]}
            </text>
          </g>
        ))}
      </svg>
    );
  }

  const slot = innerW / Math.max(1, values.length);
  const points = values.map((value, index) => ({
    x: pad.left + slot * index + slot / 2,
    y: baseline - (Math.max(0, value) / max) * innerH,
    value,
    label: labels[index],
    id: block.items[index]?.id ?? String(index),
  }));
  const guides = [0, 0.5, 1].map((ratio) => pad.top + innerH * ratio);

  if (block.variant === 'line') {
    return (
      <svg className="nr-chart-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={stripHtml(block.title) || 'Chart'}>
        {guides.map((y) => (
          <line key={y} x1={pad.left} x2={width - pad.right} y1={y} y2={y} className="nr-chart-grid" />
        ))}
        <polyline
          points={points.map((point) => `${point.x},${point.y}`).join(' ')}
          fill="none"
          stroke="var(--nr-accent)"
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {points.map((point) => (
          <circle key={point.id} cx={point.x} cy={point.y} r="3.6" fill="var(--nr-accent)" />
        ))}
        {points.map((point) => (
          <g key={`${point.id}-label`}>
            <text x={point.x} y={point.y - 11} textAnchor="middle" className="nr-chart-value">
              {point.value}
            </text>
            <text x={point.x} y={height - pad.bottom + 20} textAnchor="middle" className="nr-chart-axis">
              {point.label || '—'}
            </text>
          </g>
        ))}
      </svg>
    );
  }

  const barW = Math.min(58, slot * 0.56);
  return (
    <svg className="nr-chart-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={stripHtml(block.title) || 'Chart'}>
      {guides.map((y) => (
        <line key={y} x1={pad.left} x2={width - pad.right} y1={y} y2={y} className="nr-chart-grid" />
      ))}
      {points.map((point) => (
        <g key={point.id}>
          <rect
            x={point.x - barW / 2}
            y={point.y}
            width={barW}
            height={Math.max(1, baseline - point.y)}
            rx="3"
            fill="var(--nr-accent)"
            opacity="0.9"
          />
          <text x={point.x} y={point.y - 9} textAnchor="middle" className="nr-chart-value">
            {point.value}
          </text>
          <text x={point.x} y={height - pad.bottom + 20} textAnchor="middle" className="nr-chart-axis">
            {point.label || '—'}
          </text>
        </g>
      ))}
    </svg>
  );
}

function ChartView({ block, api }: { block: ChartBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  const items = block.items;
  const values = items.map((item) => parseNumber(item.value));
  const update = (patch: Record<string, unknown>) => api?.patch(block.id, patch);
  const updateItem = (id: string, patch: Record<string, unknown>) =>
    update({ items: items.map((item) => (item.id === id ? { ...item, ...patch } : item)) });

  return (
    <div className="nr-block nr-chart">
      {(api || block.title) &&
        rich(block.title, api ? (value) => update({ title: value }) : null, {
          fieldId: `${block.id}:title`,
          tag: 'div',
          className: 'nr-chart-title',
          placeholder: 'Chart title',
          singleLine: true,
        })}
      <ChartSvg block={block} values={values} />
      {api ? (
        <div className="nr-chart-editor">
          <div className="nr-chart-variants">
            {(['bar', 'line', 'donut'] as const).map((variant) => (
              <button
                key={variant}
                type="button"
                className={block.variant === variant ? 'is-active' : ''}
                onClick={() => update({ variant })}
              >
                {variant === 'bar' ? 'Bar' : variant === 'line' ? 'Line' : 'Donut'}
              </button>
            ))}
          </div>
          <div className="nr-chart-data">
            {items.map((item) => (
              <div className="nr-chart-row" key={item.id}>
                {rich(item.label, (value) => updateItem(item.id, { label: value }), {
                  fieldId: `${item.id}:label`,
                  tag: 'span',
                  className: 'nr-chart-label',
                  placeholder: 'Label',
                  singleLine: true,
                })}
                {rich(item.value, (value) => updateItem(item.id, { value }), {
                  fieldId: `${item.id}:value`,
                  tag: 'span',
                  className: 'nr-chart-value-input',
                  placeholder: '0',
                  singleLine: true,
                  plain: true,
                })}
                {items.length > 1 ? (
                  <button
                    type="button"
                    className="nr-mini-btn"
                    title="Remove point"
                    onClick={() => update({ items: items.filter((entry) => entry.id !== item.id) })}
                  >
                    <X size={10} />
                  </button>
                ) : null}
              </div>
            ))}
            <button
              type="button"
              className="nr-chart-add"
              onClick={() => update({ items: [...items, { id: uid('i'), label: 'New', value: '10' }] })}
            >
              + Data point
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function TimelineView({ block, api }: { block: TimelineBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  const items = block.items;
  const update = (next: TimelineBlock['items']) => api?.patch(block.id, { items: next });

  return (
    <div className="nr-block nr-timeline-block">
      <ol className="nr-timeline">
        {items.map((item) => (
          <li className="nr-timeline-item" key={item.id}>
            <span className="nr-timeline-dot" aria-hidden="true" />
            <div className="nr-timeline-content">
              <div className="nr-timeline-marker">
                {rich(item.marker, api ? (value) => update(items.map((entry) => (entry.id === item.id ? { ...entry, marker: value } : entry))) : null, {
                  fieldId: `${item.id}:marker`,
                  tag: 'span',
                  placeholder: 'Now',
                  singleLine: true,
                })}
              </div>
              {rich(item.title, api ? (value) => update(items.map((entry) => (entry.id === item.id ? { ...entry, title: value } : entry))) : null, {
                fieldId: `${item.id}:title`,
                tag: 'h3',
                className: 'nr-timeline-title',
                placeholder: 'Milestone',
                singleLine: true,
              })}
              {rich(item.text, api ? (value) => update(items.map((entry) => (entry.id === item.id ? { ...entry, text: value } : entry))) : null, {
                fieldId: `${item.id}:text`,
                tag: 'p',
                className: 'nr-timeline-text',
                placeholder: 'What happened here?',
              })}
            </div>
            {api && items.length > 1 ? (
              <button
                type="button"
                className="nr-mini-btn nr-item-x"
                title="Remove milestone"
                onClick={() => update(items.filter((entry) => entry.id !== item.id))}
              >
                <X size={10} />
              </button>
            ) : null}
          </li>
        ))}
      </ol>
      {api ? (
        <button
          type="button"
          className="nr-add-row"
          onClick={() => update([...items, { id: uid('i'), marker: 'Next', title: 'New milestone', text: '' }])}
        >
          <Plus size={12} /> Add milestone
        </button>
      ) : null}
    </div>
  );
}

function CardsView({ block, api }: { block: CardsBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  const items = block.items;
  const update = (next: CardsBlock['items']) => api?.patch(block.id, { items: next });

  return (
    <div
      className="nr-block nr-cards"
      style={{ gridTemplateColumns: `repeat(${block.columns}, minmax(0, 1fr))` }}
    >
      {items.map((item) => (
        <article className="nr-card" key={item.id}>
          <div className="nr-card-icon">
            {rich(item.icon, api ? (value) => update(items.map((entry) => (entry.id === item.id ? { ...entry, icon: value } : entry))) : null, {
              fieldId: `${item.id}:icon`,
              tag: 'span',
              placeholder: '✦',
              singleLine: true,
            })}
          </div>
          {rich(item.title, api ? (value) => update(items.map((entry) => (entry.id === item.id ? { ...entry, title: value } : entry))) : null, {
            fieldId: `${item.id}:title`,
            tag: 'h3',
            className: 'nr-card-title',
            placeholder: 'Title',
            singleLine: true,
          })}
          {rich(item.text, api ? (value) => update(items.map((entry) => (entry.id === item.id ? { ...entry, text: value } : entry))) : null, {
            fieldId: `${item.id}:text`,
            tag: 'p',
            className: 'nr-card-text',
            placeholder: 'One short sentence.',
          })}
          {api && items.length > 1 ? (
            <button
              type="button"
              className="nr-mini-btn nr-item-x"
              title="Remove card"
              onClick={() => update(items.filter((entry) => entry.id !== item.id))}
            >
              <X size={10} />
            </button>
          ) : null}
        </article>
      ))}
      {api ? (
        <button
          type="button"
          className="nr-card nr-card-add"
          onClick={() => update([...items, { id: uid('i'), icon: '✦', title: 'New card', text: '' }])}
        >
          <Plus size={16} /> Add card
        </button>
      ) : null}
    </div>
  );
}

function CodeView({ block, api }: { block: CodeBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  return (
    <div className="nr-block nr-code">
      <div className="nr-code-head">
        {rich(block.language, api ? (value) => api.patch(block.id, { language: value }) : null, {
          fieldId: `${block.id}:language`,
          tag: 'span',
          className: 'nr-code-lang',
          placeholder: 'lang',
          singleLine: true,
          plain: true,
        })}
      </div>
      <pre className="nr-code-block">
        {rich(block.code, api ? (value) => api.patch(block.id, { code: value }) : null, {
          fieldId: `${block.id}:code`,
          tag: 'code',
          className: 'nr-code-text',
          placeholder: 'Paste or type code',
          plain: true,
          multiline: true,
        })}
      </pre>
    </div>
  );
}

function KpiView({ block, api }: { block: KpiBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  return (
    <div className="nr-block nr-kpi">
      {rich(block.value, api ? (value) => api.patch(block.id, { value }) : null, {
        fieldId: `${block.id}:value`,
        tag: 'div',
        className: 'nr-kpi-value',
        placeholder: '3×',
        singleLine: true,
      })}
      {rich(block.label, api ? (value) => api.patch(block.id, { label: value }) : null, {
        fieldId: `${block.id}:label`,
        tag: 'div',
        className: 'nr-kpi-label',
        placeholder: 'Faster',
        singleLine: true,
      })}
      {(api || block.note) &&
        rich(block.note, api ? (value) => api.patch(block.id, { note: value }) : null, {
          fieldId: `${block.id}:note`,
          tag: 'p',
          className: 'nr-kpi-note',
          placeholder: 'One line of context.',
        })}
    </div>
  );
}

function PeopleView({ block, api }: { block: PeopleBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  const items = block.items;
  const update = (next: PeopleBlock['items']) => api?.patch(block.id, { items: next });

  return (
    <div className="nr-block nr-people">
      {items.map((item) => (
        <div className="nr-person" key={item.id}>
          <span className="nr-avatar" aria-hidden="true">
            {initialsOf(item.name)}
          </span>
          {rich(item.name, api ? (value) => update(items.map((entry) => (entry.id === item.id ? { ...entry, name: value } : entry))) : null, {
            fieldId: `${item.id}:name`,
            tag: 'div',
            className: 'nr-person-name',
            placeholder: 'Name',
            singleLine: true,
          })}
          {rich(item.role, api ? (value) => update(items.map((entry) => (entry.id === item.id ? { ...entry, role: value } : entry))) : null, {
            fieldId: `${item.id}:role`,
            tag: 'div',
            className: 'nr-person-role',
            placeholder: 'Role',
            singleLine: true,
          })}
          {api && items.length > 1 ? (
            <button
              type="button"
              className="nr-mini-btn nr-item-x"
              title="Remove person"
              onClick={() => update(items.filter((entry) => entry.id !== item.id))}
            >
              <X size={10} />
            </button>
          ) : null}
        </div>
      ))}
      {api ? (
        <button
          type="button"
          className="nr-person nr-person-add"
          onClick={() => update([...items, { id: uid('i'), name: 'New name', role: 'Role' }])}
        >
          <Plus size={14} /> Add
        </button>
      ) : null}
    </div>
  );
}

function ProgressView({ block, api }: { block: ProgressBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  const items = block.items;
  const update = (next: ProgressBlock['items']) => api?.patch(block.id, { items: next });

  return (
    <div className="nr-block nr-progress">
      {items.map((item) => {
        const value = Math.max(0, Math.min(100, parseNumber(item.value)));
        return (
          <div className="nr-progress-row" key={item.id}>
            <div className="nr-progress-head">
              {rich(item.label, api ? (cell) => update(items.map((entry) => (entry.id === item.id ? { ...entry, label: cell } : entry))) : null, {
                fieldId: `${item.id}:label`,
                tag: 'span',
                className: 'nr-progress-label',
                placeholder: 'Label',
                singleLine: true,
              })}
              <span className="nr-progress-value">
                {rich(item.value, api ? (cell) => update(items.map((entry) => (entry.id === item.id ? { ...entry, value: cell } : entry))) : null, {
                  fieldId: `${item.id}:value`,
                  tag: 'span',
                  className: 'nr-progress-input',
                  placeholder: '0',
                  singleLine: true,
                  plain: true,
                })}
                %
              </span>
            </div>
            <div className="nr-progress-track">
              <span style={{ width: `${value}%` }} />
            </div>
            {api && items.length > 1 ? (
              <button
                type="button"
                className="nr-mini-btn nr-item-x"
                title="Remove bar"
                onClick={() => update(items.filter((entry) => entry.id !== item.id))}
              >
                <X size={10} />
              </button>
            ) : null}
          </div>
        );
      })}
      {api ? (
        <button
          type="button"
          className="nr-add-row"
          onClick={() => update([...items, { id: uid('i'), label: 'New', value: '50' }])}
        >
          <Plus size={12} /> Add bar
        </button>
      ) : null}
    </div>
  );
}

function GalleryView({ block, api }: { block: GalleryBlock; api?: RendererApi }) {
  const items = block.items;
  const update = (next: GalleryBlock['items']) => api?.patch(block.id, { items: next });
  const visible = items.filter((item) => item.image.src);
  if (!api && !visible.length) return null;

  return (
    <div
      className="nr-block nr-gallery"
      style={{ gridTemplateColumns: `repeat(${block.columns}, minmax(0, 1fr))` }}
    >
      {items.map((item, index) => (
        <div className="nr-gallery-item" key={item.id} data-image-slot={`${block.id}:${index}`}>
          {item.image.src ? (
            <img src={item.image.src} alt={item.image.alt ?? ''} loading="lazy" draggable={false} />
          ) : api ? (
            <button
              type="button"
              className="nr-gallery-empty"
              onClick={() => api.chooseImage(block.id, index)}
            >
              <ImageIcon size={17} />
              <span>Add image</span>
            </button>
          ) : null}
          {api ? (
            <div className="nr-image-tools">
              <button type="button" title="Replace image" onClick={() => api.chooseImage(block.id, index)}>
                <RefreshCw size={13} />
              </button>
              <button
                type="button"
                title="Remove image"
                onClick={() => update(items.filter((entry) => entry.id !== item.id))}
              >
                <X size={13} />
              </button>
            </div>
          ) : null}
        </div>
      ))}
      {api && items.length < 6 ? (
        <button
          type="button"
          className="nr-gallery-item nr-gallery-add"
          onClick={() => update([...items, { id: uid('i'), image: { src: '' } }])}
        >
          <Plus size={16} /> Add image
        </button>
      ) : null}
    </div>
  );
}

function ComparisonView({ block, api }: { block: ComparisonBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  return (
    <div className="nr-block nr-compare">
      {(['left', 'right'] as const).map((side) => {
        const items = block[side];
        const title = side === 'left' ? block.leftTitle : block.rightTitle;
        const updateItems = (next: typeof items) =>
          api?.patch(block.id, { [side]: next } as Record<string, unknown>);
        return (
          <div className={`nr-compare-side is-${side}`} key={side}>
            {rich(title, api ? (value) => api.patch(block.id, { [`${side}Title`]: value }) : null, {
              fieldId: `${block.id}:${side}Title`,
              tag: 'div',
              className: 'nr-compare-title',
              placeholder: side === 'left' ? 'Before' : 'After',
              singleLine: true,
            })}
            <ul className="nr-compare-list">
              {items.map((item) => (
                <li key={item.id}>
                  {rich(item.text, api ? (value) => updateItems(items.map((entry) => (entry.id === item.id ? { ...entry, text: value } : entry))) : null, {
                    fieldId: `${item.id}:text`,
                    tag: 'span',
                    placeholder: 'Point',
                  })}
                  {api && items.length > 1 ? (
                    <button
                      type="button"
                      className="nr-mini-btn nr-item-x"
                      title="Remove point"
                      onClick={() => updateItems(items.filter((entry) => entry.id !== item.id))}
                    >
                      <X size={10} />
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
            {api ? (
              <button
                type="button"
                className="nr-add-row"
                onClick={() => updateItems([...items, { id: uid('i'), text: '' }])}
              >
                <Plus size={12} /> Add point
              </button>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function PricingView({ block, api }: { block: PricingBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  const plans = block.plans;
  const updatePlans = (next: PricingBlock['plans']) => api?.patch(block.id, { plans: next });
  const updatePlan = (id: string, patch: Record<string, unknown>) =>
    updatePlans(plans.map((plan) => (plan.id === id ? { ...plan, ...patch } : plan)));

  return (
    <section className="nr-pricing" id="pricing">
      <div className="nr-sec-inner">
        {rich(block.title, api ? (value) => api.patch(block.id, { title: value }) : null, {
          fieldId: `${block.id}:title`,
          tag: 'h2',
          className: 'nr-section-title',
          placeholder: 'Pricing',
        })}
        {(api || block.subtitle) &&
          rich(block.subtitle, api ? (value) => api.patch(block.id, { subtitle: value }) : null, {
            fieldId: `${block.id}:subtitle`,
            tag: 'p',
            className: 'nr-section-sub',
            placeholder: 'A short line about the plans.',
          })}
        <div className="nr-plan-grid">
          {plans.map((plan) => (
            <article className={`nr-plan ${plan.featured ? 'is-featured' : ''}`} key={plan.id}>
              {api ? (
                <button
                  type="button"
                  className="nr-plan-flag"
                  title={plan.featured ? 'Remove highlight' : 'Highlight this plan'}
                  onClick={() => updatePlan(plan.id, { featured: !plan.featured })}
                >
                  {plan.featured ? '★' : '☆'}
                </button>
              ) : null}
              {rich(plan.name, api ? (value) => updatePlan(plan.id, { name: value }) : null, {
                fieldId: `${plan.id}:name`,
                tag: 'div',
                className: 'nr-plan-name',
                placeholder: 'Plan',
                singleLine: true,
              })}
              <div className="nr-plan-price">
                {rich(plan.price, api ? (value) => updatePlan(plan.id, { price: value }) : null, {
                  fieldId: `${plan.id}:price`,
                  tag: 'span',
                  className: 'nr-plan-amount',
                  placeholder: '$0',
                  singleLine: true,
                })}
                {rich(plan.period, api ? (value) => updatePlan(plan.id, { period: value }) : null, {
                  fieldId: `${plan.id}:period`,
                  tag: 'span',
                  className: 'nr-plan-period',
                  placeholder: 'per month',
                  singleLine: true,
                })}
              </div>
              {(api || plan.blurb) &&
                rich(plan.blurb, api ? (value) => updatePlan(plan.id, { blurb: value }) : null, {
                  fieldId: `${plan.id}:blurb`,
                  tag: 'p',
                  className: 'nr-plan-blurb',
                  placeholder: 'Who is this for?',
                })}
              <ul className="nr-plan-features">
                {plan.features.map((feature) => (
                  <li key={feature.id}>
                    <span className="nr-plan-check" aria-hidden="true">
                      <Check size={11} strokeWidth={3} />
                    </span>
                    {rich(feature.text, api ? (value) => updatePlan(plan.id, {
                      features: plan.features.map((entry) => (entry.id === feature.id ? { ...entry, text: value } : entry)),
                    }) : null, {
                      fieldId: `${feature.id}:text`,
                      tag: 'span',
                      placeholder: 'Included',
                    })}
                    {api && plan.features.length > 1 ? (
                      <button
                        type="button"
                        className="nr-mini-btn nr-item-x"
                        title="Remove feature"
                        onClick={() =>
                          updatePlan(plan.id, {
                            features: plan.features.filter((entry) => entry.id !== feature.id),
                          })
                        }
                      >
                        <X size={10} />
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
              {api ? (
                <div className="nr-plan-actions">
                  <button
                    type="button"
                    className="nr-mini-btn nr-add-row"
                    onClick={() =>
                      updatePlan(plan.id, {
                        features: [...plan.features, { id: uid('i'), text: 'New feature' }],
                      })
                    }
                  >
                    <Plus size={11} /> Feature
                  </button>
                  {api ? (
                    <span className="nr-btn nr-btn-primary nr-btn-sm">
                      {rich(plan.action, (value) => updatePlan(plan.id, { action: value }), {
                        fieldId: `${plan.id}:action`,
                        tag: 'span',
                        placeholder: 'Choose',
                        singleLine: true,
                      })}
                    </span>
                  ) : null}
                </div>
              ) : (
                <a className="nr-btn nr-btn-primary" href="#contact">
                  <Rich html={plan.action} as="span" />
                </a>
              )}
              {api && plans.length > 1 ? (
                <button
                  type="button"
                  className="nr-plan-remove nr-mini-btn"
                  title="Remove plan"
                  onClick={() => updatePlans(plans.filter((entry) => entry.id !== plan.id))}
                >
                  <X size={11} />
                </button>
              ) : null}
            </article>
          ))}
          {api ? (
            <button
              type="button"
              className="nr-plan nr-plan-add"
              onClick={() =>
                updatePlans([
                  ...plans,
                  {
                    id: uid('i'),
                    name: 'New plan',
                    price: '$0',
                    period: 'per month',
                    blurb: '',
                    features: [{ id: uid('i'), text: 'Feature' }],
                    action: 'Choose',
                    featured: false,
                  },
                ])
              }
            >
              <Plus size={16} /> Add plan
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function FaqView({ block, api }: { block: FaqBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  const items = block.items;
  const update = (next: FaqBlock['items']) => api?.patch(block.id, { items: next });

  return (
    <section className="nr-faq" id="faq">
      <div className="nr-sec-inner">
        {rich(block.title, api ? (value) => api.patch(block.id, { title: value }) : null, {
          fieldId: `${block.id}:title`,
          tag: 'h2',
          className: 'nr-section-title',
          placeholder: 'Questions, answered',
        })}
        {(api || block.subtitle) &&
          rich(block.subtitle, api ? (value) => api.patch(block.id, { subtitle: value }) : null, {
            fieldId: `${block.id}:subtitle`,
            tag: 'p',
            className: 'nr-section-sub',
            placeholder: 'A short introduction.',
          })}
        <div className="nr-faq-list">
          {items.map((item) => (
            <div className="nr-faq-item" key={item.id}>
              {rich(item.question, api ? (value) => update(items.map((entry) => (entry.id === item.id ? { ...entry, question: value } : entry))) : null, {
                fieldId: `${item.id}:question`,
                tag: 'h3',
                className: 'nr-faq-q',
                placeholder: 'Question',
              })}
              {rich(item.answer, api ? (value) => update(items.map((entry) => (entry.id === item.id ? { ...entry, answer: value } : entry))) : null, {
                fieldId: `${item.id}:answer`,
                tag: 'p',
                className: 'nr-faq-a',
                placeholder: 'Answer',
              })}
              {api && items.length > 1 ? (
                <button
                  type="button"
                  className="nr-mini-btn nr-item-x"
                  title="Remove question"
                  onClick={() => update(items.filter((entry) => entry.id !== item.id))}
                >
                  <X size={10} />
                </button>
              ) : null}
            </div>
          ))}
        </div>
        {api ? (
          <button
            type="button"
            className="nr-add-row"
            onClick={() => update([...items, { id: uid('i'), question: 'New question', answer: '' }])}
          >
            <Plus size={12} /> Add question
          </button>
        ) : null}
      </div>
    </section>
  );
}

function TestimonialsView({ block, api }: { block: TestimonialsBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  const items = block.items;
  const update = (next: TestimonialsBlock['items']) => api?.patch(block.id, { items: next });

  return (
    <section className="nr-testimonials" id="testimonials">
      <div className="nr-sec-inner">
        {rich(block.title, api ? (value) => api.patch(block.id, { title: value }) : null, {
          fieldId: `${block.id}:title`,
          tag: 'h2',
          className: 'nr-section-title',
          placeholder: 'What people say',
        })}
        {(api || block.subtitle) &&
          rich(block.subtitle, api ? (value) => api.patch(block.id, { subtitle: value }) : null, {
            fieldId: `${block.id}:subtitle`,
            tag: 'p',
            className: 'nr-section-sub',
            placeholder: 'A short introduction.',
          })}
        <div className="nr-testimonial-grid">
          {items.map((item) => (
            <figure className="nr-testimonial" key={item.id}>
              {rich(item.quote, api ? (value) => update(items.map((entry) => (entry.id === item.id ? { ...entry, quote: value } : entry))) : null, {
                fieldId: `${item.id}:quote`,
                tag: 'blockquote',
                className: 'nr-testimonial-quote',
                placeholder: 'A few words about it.',
              })}
              <figcaption className="nr-testimonial-author">
                <span className="nr-avatar" aria-hidden="true">
                  {initialsOf(item.name)}
                </span>
                <span>
                  {rich(item.name, api ? (value) => update(items.map((entry) => (entry.id === item.id ? { ...entry, name: value } : entry))) : null, {
                    fieldId: `${item.id}:name`,
                    tag: 'span',
                    className: 'nr-testimonial-name',
                    placeholder: 'Name',
                    singleLine: true,
                  })}
                  {rich(item.role, api ? (value) => update(items.map((entry) => (entry.id === item.id ? { ...entry, role: value } : entry))) : null, {
                    fieldId: `${item.id}:role`,
                    tag: 'span',
                    className: 'nr-testimonial-role',
                    placeholder: 'Role',
                    singleLine: true,
                  })}
                </span>
              </figcaption>
              {api && items.length > 1 ? (
                <button
                  type="button"
                  className="nr-mini-btn nr-item-x"
                  title="Remove testimonial"
                  onClick={() => update(items.filter((entry) => entry.id !== item.id))}
                >
                  <X size={10} />
                </button>
              ) : null}
            </figure>
          ))}
        </div>
        {api ? (
          <button
            type="button"
            className="nr-add-row"
            onClick={() => update([...items, { id: uid('i'), quote: '', name: 'Name', role: 'Role' }])}
          >
            <Plus size={12} /> Add testimonial
          </button>
        ) : null}
      </div>
    </section>
  );
}

function LogosView({ block, api }: { block: LogosBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  const items = block.items;
  const update = (next: LogosBlock['items']) => api?.patch(block.id, { items: next });

  return (
    <section className="nr-logos" id="logos">
      <div className="nr-sec-inner">
        {(api || block.title) &&
          rich(block.title, api ? (value) => api.patch(block.id, { title: value }) : null, {
            fieldId: `${block.id}:title`,
            tag: 'p',
            className: 'nr-logos-title',
            placeholder: 'Trusted by teams at',
            singleLine: true,
          })}
        <div className="nr-logo-row">
          {items.map((item) => (
            <span className="nr-logo" key={item.id}>
              {rich(item.name, api ? (value) => update(items.map((entry) => (entry.id === item.id ? { ...entry, name: value } : entry))) : null, {
                fieldId: `${item.id}:name`,
                tag: 'span',
                placeholder: 'Logo',
                singleLine: true,
              })}
              {api && items.length > 1 ? (
                <button
                  type="button"
                  className="nr-mini-btn nr-item-x"
                  title="Remove logo"
                  onClick={() => update(items.filter((entry) => entry.id !== item.id))}
                >
                  <X size={9} />
                </button>
              ) : null}
            </span>
          ))}
          {api ? (
            <button
              type="button"
              className="nr-logo nr-logo-add"
              onClick={() => update([...items, { id: uid('i'), name: 'Logo' }])}
            >
              <Plus size={12} />
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function ContactView({ block, api }: { block: ContactBlock; api?: RendererApi }) {
  const rich = makeRich(api);
  const email = stripHtml(block.email).trim();
  return (
    <section className="nr-contact" id="contact-block">
      <div className="nr-contact-inner">
        {rich(block.title, api ? (value) => api.patch(block.id, { title: value }) : null, {
          fieldId: `${block.id}:title`,
          tag: 'h2',
          className: 'nr-contact-title',
          placeholder: 'Let’s talk.',
        })}
        {(api || block.text) &&
          rich(block.text, api ? (value) => api.patch(block.id, { text: value }) : null, {
            fieldId: `${block.id}:text`,
            tag: 'p',
            className: 'nr-contact-text',
            placeholder: 'What are you building?',
          })}
        <div className="nr-contact-actions">
          {api ? (
            <span className="nr-btn nr-btn-primary">
              {rich(block.action, (value) => api.patch(block.id, { action: value }), {
                fieldId: `${block.id}:action`,
                tag: 'span',
                placeholder: 'Send an email',
                singleLine: true,
              })}
            </span>
          ) : (
            <a className="nr-btn nr-btn-primary" href={`mailto:${email}`}>
              <Rich html={block.action} as="span" />
            </a>
          )}
          {(api || email) &&
            rich(block.email, api ? (value) => api.patch(block.id, { email: value }) : null, {
              fieldId: `${block.id}:email`,
              tag: 'span',
              className: 'nr-contact-email',
              placeholder: 'you@example.com',
              singleLine: true,
            })}
        </div>
      </div>
    </section>
  );
}

export function BlockView({ block, api }: { block: Block; api?: RendererApi }) {
  switch (block.type) {
    case 'heading':
      return <HeadingView block={block} api={api} />;
    case 'text':
      return <TextView block={block} api={api} />;
    case 'bullets':
    case 'numbers':
    case 'todo':
      return <ListView block={block} api={api} />;
    case 'quote':
      return <QuoteView block={block} api={api} />;
    case 'divider':
      return <div className="nr-block nr-divider" role="separator" />;
    case 'image':
      return <ImageView block={block} api={api} />;
    case 'callout':
      return <CalloutView block={block} api={api} />;
    case 'stats':
      return <StatsView block={block} api={api} />;
    case 'columns':
      return <ColumnsView block={block} api={api} />;
    case 'navbar':
      return <NavbarView block={block} api={api} />;
    case 'hero':
      return <HeroView block={block} api={api} />;
    case 'features':
      return <FeaturesView block={block} api={api} />;
    case 'section':
      return <SiteSectionView block={block} api={api} />;
    case 'cta':
      return <CtaView block={block} api={api} />;
    case 'footer':
      return <FooterView block={block} api={api} />;
    case 'table':
      return <TableView block={block} api={api} />;
    case 'chart':
      return <ChartView block={block} api={api} />;
    case 'timeline':
      return <TimelineView block={block} api={api} />;
    case 'cards':
      return <CardsView block={block} api={api} />;
    case 'code':
      return <CodeView block={block} api={api} />;
    case 'kpi':
      return <KpiView block={block} api={api} />;
    case 'people':
      return <PeopleView block={block} api={api} />;
    case 'progress':
      return <ProgressView block={block} api={api} />;
    case 'gallery':
      return <GalleryView block={block} api={api} />;
    case 'comparison':
      return <ComparisonView block={block} api={api} />;
    case 'pricing':
      return <PricingView block={block} api={api} />;
    case 'faq':
      return <FaqView block={block} api={api} />;
    case 'testimonials':
      return <TestimonialsView block={block} api={api} />;
    case 'logos':
      return <LogosView block={block} api={api} />;
    case 'contact':
      return <ContactView block={block} api={api} />;
    default:
      return null;
  }
}

export function BlocksView({ blocks, api }: { blocks: Block[]; api?: RendererApi }) {
  return (
    <>
      {blocks.map((block) => (
        <BlockView key={block.id} block={block} api={api} />
      ))}
    </>
  );
}

import {
  BarChart3,
  Eye,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Minus,
  Monitor,
  MousePointerClick,
  PanelBottom,
  PanelTop,
  Pencil,
  Plus,
  Quote,
  Smartphone,
  Sparkles,
  Tablet,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { cx, scrollIntoViewSoft } from '../lib/utils';
import { blockLabel, blockSubtitle } from '../model/meta';
import { moveItem } from '../model/parse';
import type { Block, NetralDoc } from '../model/types';
import { SiteShell } from '../renderer/DocumentSurface';
import { useAppStore } from '../state/store';
import { Menu, MenuItem, MenuLabel, MenuSeparator } from '../ui/Menu';
import { Popover } from '../ui/Popover';
import { BlockEditor } from './BlockEditor';
import { getCommands } from './commands';
import { EditorFrame } from './EditorFrame';
import { StartChooser } from './StartChooser';

type Device = 'desktop' | 'tablet' | 'mobile';

const STRUCTURE_SECTIONS = [
  'navbar',
  'hero',
  'features',
  'section',
  'cta',
  'pricing',
  'faq',
  'testimonials',
  'logos',
  'contact',
  'footer',
];

const CONTENT_SECTIONS = ['stats', 'image', 'quote', 'cards', 'timeline', 'chart', 'gallery', 'divider'];

const SECTION_ICONS = {
  navbar: PanelTop,
  hero: Sparkles,
  features: LayoutGrid,
  section: Layers,
  stats: BarChart3,
  image: ImageIcon,
  quote: Quote,
  cta: MousePointerClick,
  footer: PanelBottom,
  divider: Minus,
} as const;

function iconFor(block: Block) {
  if (block.type in SECTION_ICONS) {
    return SECTION_ICONS[block.type as keyof typeof SECTION_ICONS];
  }
  return Layers;
}

function SiteRail({ doc }: { doc: NetralDoc }) {
  const store = useAppStore.getState();
  const dragId = useRef<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [addAnchor, setAddAnchor] = useState<HTMLElement | null>(null);
  const sectionCommands = getCommands('site', true);
  const commandsFor = (ids: string[]) =>
    ids.flatMap((id) => {
      const command = sectionCommands.find((entry) => entry.id === id);
      return command ? [command] : [];
    });
  const structureCommands = commandsFor(STRUCTURE_SECTIONS);
  const contentCommands = commandsFor(CONTENT_SECTIONS);
  const addSection = (build: () => Block) => {
    const block = build();
    store.updateDoc((draft) => {
      draft.blocks.push(block);
    });
    setAddAnchor(null);
  };

  const reorder = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    store.updateDoc((draft) => {
      const from = draft.blocks.findIndex((block) => block.id === fromId);
      const to = draft.blocks.findIndex((block) => block.id === toId);
      if (from === -1 || to === -1) return;
      draft.blocks = moveItem(draft.blocks, from, to);
    });
  };

  return (
    <>
      <div className="rail-head">
        <span className="rail-title">Sections</span>
        <span className="rail-count">{doc.blocks.length}</span>
      </div>
      <div className="rail-scroll">
        {doc.blocks.map((block) => {
          const Icon = iconFor(block);
          return (
            <div
              key={block.id}
              className={cx('section-item', dropTarget === block.id && 'is-drop')}
              draggable
              onDragStart={(event) => {
                dragId.current = block.id;
                event.dataTransfer.effectAllowed = 'move';
                try {
                  event.dataTransfer.setData('text/plain', block.id);
                } catch {
                  // ignore
                }
              }}
              onDragOver={(event) => {
                event.preventDefault();
                setDropTarget(block.id);
              }}
              onDragLeave={() =>
                setDropTarget((current) => (current === block.id ? null : current))
              }
              onDrop={(event) => {
                event.preventDefault();
                if (dragId.current) reorder(dragId.current, block.id);
                dragId.current = null;
                setDropTarget(null);
              }}
              onDragEnd={() => {
                dragId.current = null;
                setDropTarget(null);
              }}
            >
              <button
                type="button"
                className="section-button"
                onClick={() => scrollIntoViewSoft(`block-${block.id}`)}
              >
                <span className="section-icon">
                  <Icon size={14} strokeWidth={1.9} />
                </span>
                <span className="section-text">
                  <span className="section-name">{blockLabel(block)}</span>
                  <span className="section-sub">{blockSubtitle(block) || 'Empty'}</span>
                </span>
                <span className="section-grip" aria-hidden="true">
                  ⋮⋮
                </span>
              </button>
            </div>
          );
        })}
        <button
          type="button"
          className="rail-add"
          onClick={(event) => setAddAnchor(event.currentTarget)}
        >
          <Plus size={14} /> Add section
        </button>
      </div>
      <div className="rail-foot">
        <span>{doc.blocks.length} sections</span>
      </div>

      <Popover
        open={Boolean(addAnchor)}
        anchor={addAnchor}
        onClose={() => setAddAnchor(null)}
        width={238}
        avoidFlip
      >
        <div className="section-picker">
          <Menu>
            <MenuLabel>Sections</MenuLabel>
            {structureCommands.map((command) => (
              <MenuItem
                key={command.id}
                icon={command.icon}
                label={command.label}
                onClick={() => addSection(command.build)}
              />
            ))}
            <MenuSeparator />
            <MenuLabel>Content</MenuLabel>
            {contentCommands.map((command) => (
              <MenuItem
                key={command.id}
                icon={command.icon}
                label={command.label}
                onClick={() => addSection(command.build)}
              />
            ))}
          </Menu>
        </div>
      </Popover>
    </>
  );
}

export function SiteEditor() {
  const session = useAppStore((state) => state.session);
  const [device, setDevice] = useState<Device>('desktop');
  const [preview, setPreview] = useState(false);
  if (!session) return null;

  const doc = session.doc;
  const store = useAppStore.getState();

  const updateBlocks = (blocks: Block[]) => {
    store.updateDoc(
      (draft) => {
        draft.blocks = blocks;
      },
      { coalesce: 'site-body' },
    );
  };

  return (
    <EditorFrame rail={<SiteRail doc={doc} />}>
      {session.startState === 'chooser' ? (
        <StartChooser kind="block" />
      ) : (
        <div className="site-stage">
          <div className="site-devices">
            <div className="segmented">
              <button
                type="button"
                className={cx(device === 'desktop' && 'is-active')}
                onClick={() => setDevice('desktop')}
                title="Desktop"
              >
                <Monitor size={14} />
              </button>
              <button
                type="button"
                className={cx(device === 'tablet' && 'is-active')}
                onClick={() => setDevice('tablet')}
                title="Tablet"
              >
                <Tablet size={14} />
              </button>
              <button
                type="button"
                className={cx(device === 'mobile' && 'is-active')}
                onClick={() => setDevice('mobile')}
                title="Phone"
              >
                <Smartphone size={14} />
              </button>
            </div>
            <span className="site-hint">
              {preview ? 'Exactly what the exported page looks like' : 'Click any text to edit it'}
            </span>
            <button
              type="button"
              className={cx('btn btn-sm site-preview-toggle', preview && 'is-active')}
              onClick={() => setPreview((current) => !current)}
            >
              {preview ? <Pencil size={13} /> : <Eye size={13} />}
              {preview ? 'Edit' : 'Preview'}
            </button>
          </div>
          <div className="site-scroll">
            <div className={cx('site-frame', `is-${device}`, preview && 'is-preview')}>
              {preview ? (
                <SiteShell doc={doc} />
              ) : (
                <SiteShell doc={doc}>
                  <BlockEditor blocks={doc.blocks} onChange={updateBlocks} palette="site" />
                </SiteShell>
              )}
            </div>
          </div>
        </div>
      )}
    </EditorFrame>
  );
}

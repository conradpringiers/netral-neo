import {
  ArrowDown,
  ArrowUp,
  Columns,
  Copy,
  GripVertical,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { host } from '../host';
import { cx, focusFieldSoon, uid } from '../lib/utils';
import { createBlock, textBlock } from '../model/factory';
import { duplicateBlock, findBlockInDocument, moveItem, updateBlockInList } from '../model/parse';
import type { Block } from '../model/types';
import type { RendererApi } from '../renderer/api';
import { BlockView } from '../renderer/blocks';
import { Rich } from '../renderer/primitives';
import { useAppStore } from '../state/store';
import { Menu, MenuItem, MenuLabel, MenuSeparator } from '../ui/Menu';
import { Popover } from '../ui/Popover';
import { EditableText } from './EditableText';
import { getCommands, type SlashCommand } from './commands';
import { primaryFieldOfBlock as primaryFieldId } from './fields';
import { applyBlockMarkdown, detectBlockMarkdown } from './markdown';

type Palette = 'content' | 'site';

interface SlashState {
  blockId: string;
  mode: 'replace' | 'insert';
  rect: DOMRect;
  query: string;
  index: number;
}

interface DragState {
  id: string;
  active: boolean;
  line: number | null;
  insertAt: number;
}

interface DragData {
  id: string;
  startY: number;
  top: number;
  rects: Array<{ id: string; top: number; bottom: number }>;
}

const GROUP_ORDER = ['Basic', 'Layout', 'Media', 'Site'] as const;

export function BlockEditor({
  blocks,
  onChange,
  palette = 'content',
  nested = false,
  className,
  placeholder,
}: {
  blocks: Block[];
  onChange: (next: Block[]) => void;
  palette?: Palette;
  nested?: boolean;
  className?: string;
  placeholder?: string;
}) {
  const blocksRef = useRef(blocks);
  blocksRef.current = blocks;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const listRef = useRef<HTMLDivElement>(null);
  const blockEls = useRef(new Map<string, HTMLElement>());
  const dragRef = useRef<DragState | null>(null);
  const dragData = useRef<DragData | null>(null);
  const slashRef = useRef<SlashState | null>(null);
  const listBoxRef = useRef<HTMLDivElement>(null);

  const [drag, setDrag] = useState<DragState | null>(null);
  const [slash, setSlash] = useState<SlashState | null>(null);
  const [blockMenu, setBlockMenu] = useState<{ id: string; anchor: HTMLElement } | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const setSlashState = (next: SlashState | null) => {
    slashRef.current = next;
    setSlash(next);
  };

  const patchBlock = (id: string, patch: Record<string, unknown>) => {
    const list = blocksRef.current;
    if (typeof patch.text === 'string') {
      const block = list.find((entry) => entry.id === id);
      if (block?.type === 'text') {
        const markdown = detectBlockMarkdown(patch.text);
        if (markdown) {
          const next = applyBlockMarkdown(block, markdown);
          onChangeRef.current(list.map((entry) => (entry.id === id ? next : entry)));
          const field = primaryFieldId(next);
          if (field) focusFieldSoon(field);
          return;
        }
      }
    }
    onChangeRef.current(updateBlockInList(list, id, patch as Partial<Block>));
  };

  const chooseImage = async (id: string, index?: number) => {
    try {
      const image = await host.pickImage();
      if (!image) return;
      if (index !== undefined) {
        const session = useAppStore.getState().session;
        const block = session ? findBlockInDocument(session.doc, id) : null;
        if (block?.type === 'gallery') {
          patchBlock(id, {
            items: block.items.map((item, position) =>
              position === index
                ? { ...item, image: { src: image.dataUrl, alt: image.name } }
                : item,
            ),
          });
          return;
        }
      }
      patchBlock(id, { image: { src: image.dataUrl, alt: image.name } });
    } catch (error) {
      useAppStore
        .getState()
        .showToast(error instanceof Error ? error.message : 'Could not add that image.', 'error');
    }
  };

  const focusSibling = (blockId: string, direction: 'up' | 'down') => {
    const list = blocksRef.current;
    const index = list.findIndex((block) => block.id === blockId);
    if (index === -1) return;
    const step = direction === 'up' ? -1 : 1;
    for (let cursor = index + step; cursor >= 0 && cursor < list.length; cursor += step) {
      const field = primaryFieldId(list[cursor]);
      if (field) {
        focusFieldSoon(field, direction === 'up' ? 'end' : 'start');
        return;
      }
    }
  };

  const insertAfter = (blockId: string) => {
    const list = blocksRef.current;
    const index = list.findIndex((block) => block.id === blockId);
    const block = textBlock();
    const next = list.slice();
    next.splice(index === -1 ? next.length : index + 1, 0, block);
    onChangeRef.current(next);
    focusFieldSoon(block.id);
  };

  const removeBlock = (blockId: string) => {
    const list = blocksRef.current;
    const index = list.findIndex((block) => block.id === blockId);
    let next = list.filter((block) => block.id !== blockId);
    if (next.length === 0) next = [textBlock()];
    onChangeRef.current(next);
    const target = next[Math.max(0, Math.min(index, next.length - 1))];
    const field = target ? primaryFieldId(target) : null;
    if (field) focusFieldSoon(field);
  };

  const exitList = (blockId: string) => {
    const list = blocksRef.current;
    const index = list.findIndex((block) => block.id === blockId);
    if (index === -1) return;
    const block = list[index];
    if (block.type !== 'bullets' && block.type !== 'numbers' && block.type !== 'todo') return;
    if (block.items.length === 0) return;
    const remaining = block.items.slice(0, -1);
    const next = list.slice();
    const paragraph = textBlock();
    if (remaining.length === 0) {
      next.splice(index, 1, paragraph);
    } else {
      next.splice(index, 1, { ...block, items: remaining }, paragraph);
    }
    onChangeRef.current(next);
    focusFieldSoon(paragraph.id);
  };

  const insertBlock = (block: Block, afterId: string, replace: boolean) => {
    const list = blocksRef.current;
    const index = list.findIndex((entry) => entry.id === afterId);
    const next = list.slice();
    if (replace && index !== -1) next.splice(index, 1, block);
    else if (index !== -1) next.splice(index + 1, 0, block);
    else next.push(block);
    onChangeRef.current(next);
  };

  const openSlashAt = (blockId: string, rect: DOMRect, mode: 'replace' | 'insert') => {
    setSlashState({ blockId, rect, mode, query: '', index: 0 });
  };

  const openSlashFromButton = (blockId: string, anchor: HTMLElement) => {
    openSlashAt(blockId, anchor.getBoundingClientRect(), 'insert');
  };

  const api: RendererApi = {
    rich: (value, onValueChange, options) => {
      if (!onValueChange) {
        return <Rich html={value} as={options.tag} className={options.className} />;
      }
      return (
        <EditableText
          html={value}
          onChange={onValueChange}
          fieldId={options.fieldId}
          as={options.tag}
          className={options.className}
          placeholder={options.placeholder ?? placeholder}
          singleLine={options.singleLine}
          plain={options.plain}
          multiline={options.multiline}
          role={options.role}
          ariaLabel={options.ariaLabel ?? options.placeholder}
          onEnter={
            options.onEnter ??
            (options.role === 'primary' ? () => insertAfter(options.fieldId) : undefined)
          }
          onBackspaceEmpty={
            options.onBackspaceEmpty ??
            (options.role === 'primary' ? () => removeBlock(options.fieldId) : undefined)
          }
          onSlash={
            options.onSlash ??
            (options.role === 'primary'
              ? (rect) => openSlashAt(options.fieldId, rect, 'replace')
              : undefined)
          }
          onArrow={
            options.role === 'primary'
              ? (direction) => focusSibling(options.fieldId, direction)
              : undefined
          }
          onEscape={() => setSlashState(null)}
        />
      );
    },
    nested: (nestedBlocks, onNestedChange) => (
      <BlockEditor
        blocks={nestedBlocks}
        onChange={onNestedChange}
        palette="content"
        nested
      />
    ),
    patch: patchBlock,
    removeBlock,
    exitList,
    chooseImage,
    focusField: (fieldId) => focusFieldSoon(fieldId),
    onLink: (href) => void host.openExternal(href),
  };

  const commands = useMemo(() => getCommands(palette, !nested), [palette, nested]);
  const filtered = useMemo(() => {
    const query = slash?.query.trim().toLowerCase() ?? '';
    if (!query) return commands;
    return commands.filter((command) =>
      `${command.label} ${command.keywords}`.toLowerCase().includes(query),
    );
  }, [commands, slash?.query]);

  const activeIndex = slash && filtered.length ? Math.min(slash.index, filtered.length - 1) : 0;

  const applyCommand = (command: SlashCommand) => {
    const current = slashRef.current;
    if (!current) return;
    const block = command.build();
    insertBlock(block, current.blockId, current.mode === 'replace');
    setSlashState(null);
    if (block.type === 'image') {
      void chooseImage(block.id);
      return;
    }
    const field = primaryFieldId(block);
    if (field) focusFieldSoon(field);
  };

  useEffect(() => {
    if (!slash) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setSlashState(null);
        return;
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        if (!filtered.length) return;
        event.preventDefault();
        event.stopPropagation();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        const next = (activeIndex + step + filtered.length) % filtered.length;
        setSlashState(slashRef.current ? { ...slashRef.current, index: next } : null);
        return;
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        const command = filtered[activeIndex];
        if (command) {
          event.preventDefault();
          event.stopPropagation();
          applyCommand(command);
        }
        return;
      }
      if (event.key === 'Backspace') {
        if (!slashRef.current) return;
        event.preventDefault();
        event.stopPropagation();
        const query = slashRef.current.query;
        if (!query) setSlashState(null);
        else setSlashState({ ...slashRef.current, query: query.slice(0, -1), index: 0 });
        return;
      }
      if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
        if (!slashRef.current) return;
        event.preventDefault();
        event.stopPropagation();
        setSlashState({
          ...slashRef.current,
          query: slashRef.current.query + event.key,
          index: 0,
        });
      }
    };
    window.addEventListener('keydown', handler, true);
    return () => window.removeEventListener('keydown', handler, true);
  }, [slash, filtered, activeIndex]);

  useEffect(() => {
    if (!slash) return;
    const list = listBoxRef.current;
    const active = list?.querySelector<HTMLElement>('.slash-item.is-active');
    active?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, slash]);

  useEffect(() => {
    return () => {
      document.body.classList.remove('is-reordering');
    };
  }, []);

  const blockForMenu = blockMenu
    ? blocksRef.current.find((block) => block.id === blockMenu.id) ?? null
    : null;

  const moveBlock = (id: string, direction: -1 | 1) => {
    const list = blocksRef.current;
    const index = list.findIndex((block) => block.id === id);
    if (index === -1) return;
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    onChangeRef.current(moveItem(list, index, target));
  };

  /** Wrap a block in a two-column layout so another block can sit to its right. */
  const addBeside = (id: string) => {
    const list = blocksRef.current;
    const index = list.findIndex((block) => block.id === id);
    if (index === -1) return;
    const target = list[index];
    const fresh = textBlock();
    const wrapped: Block = {
      id: uid('b'),
      type: 'columns',
      columns: [
        { id: uid('c'), blocks: [target] },
        { id: uid('c'), blocks: [fresh] },
      ],
    };
    const next = list.slice();
    next.splice(index, 1, wrapped);
    onChangeRef.current(next);
    focusFieldSoon(fresh.id);
  };

  const startDrag = (event: React.PointerEvent<HTMLButtonElement>, blockId: string) => {
    if (event.button !== 0) return;
    const list = listRef.current;
    if (!list) return;
    event.preventDefault();
    event.stopPropagation();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    const box = list.getBoundingClientRect();
    const rects = blocksRef.current.map((block) => {
      const node = blockEls.current.get(block.id);
      const rect = node?.getBoundingClientRect();
      return {
        id: block.id,
        top: (rect?.top ?? 0) - box.top,
        bottom: (rect?.bottom ?? 0) - box.top,
      };
    });
    dragData.current = { id: blockId, startY: event.clientY, top: box.top, rects };
    const next: DragState = { id: blockId, active: false, line: null, insertAt: 0 };
    dragRef.current = next;
    setDrag(next);
    setSlashState(null);
    setBlockMenu(null);
    document.body.classList.add('is-reordering');
  };

  const moveDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    const data = dragData.current;
    const current = dragRef.current;
    if (!data || !current) return;
    if (!current.active && Math.abs(event.clientY - data.startY) < 4) return;

    const y = event.clientY - data.top;
    const others = data.rects.filter((rect) => rect.id !== data.id);
    let insertAt = others.length;
    for (let index = 0; index < others.length; index += 1) {
      const middle = (others[index].top + others[index].bottom) / 2;
      if (y < middle) {
        insertAt = index;
        break;
      }
    }
    const line =
      insertAt === 0
        ? Math.max(0, (others[0]?.top ?? 0) - 6)
        : (others[insertAt - 1]?.bottom ?? 0) + 6;
    const next: DragState = { id: data.id, active: true, line, insertAt };
    dragRef.current = next;
    setDrag(next);
  };

  const endDrag = () => {
    const current = dragRef.current;
    document.body.classList.remove('is-reordering');
    if (current?.active) {
      const list = blocksRef.current;
      const from = list.findIndex((block) => block.id === current.id);
      if (from !== -1) {
        const next = list.filter((block) => block.id !== current.id);
        next.splice(Math.min(current.insertAt, next.length), 0, list[from]);
        onChangeRef.current(next);
      }
    }
    dragData.current = null;
    dragRef.current = null;
    setDrag(null);
  };

  return (
    <div
      ref={listRef}
      className={cx(
        'eb-list',
        nested && 'is-nested',
        palette === 'site' && !nested && 'is-site',
        drag?.active && 'is-dragging',
        className,
      )}
    >
      {blocks.map((block) => (
        <div
          key={block.id}
          ref={(node) => {
            if (node) blockEls.current.set(block.id, node);
            else blockEls.current.delete(block.id);
          }}
          id={`block-${block.id}`}
          data-block-id={block.id}
          className={cx(
            'eb-block',
            palette === 'site' && !nested && 'is-site-block',
            activeId === block.id && 'is-active',
            drag?.id === block.id && drag.active && 'is-dragged',
          )}
          onFocusCapture={() => setActiveId(block.id)}
        >
          <div className="eb-gutter" aria-hidden={false}>
            <button
              type="button"
              className="eb-gutter-btn"
              title="Add a block below"
              onClick={(event) => openSlashFromButton(block.id, event.currentTarget)}
            >
              <Plus size={14} />
            </button>
            <button
              type="button"
              className="eb-gutter-btn eb-grip"
              title="Drag to move"
              onPointerDown={(event) => startDrag(event, block.id)}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onLostPointerCapture={endDrag}
            >
              <GripVertical size={14} />
            </button>
            <button
              type="button"
              className="eb-gutter-btn"
              title="Block options"
              onClick={(event) =>
                setBlockMenu({ id: block.id, anchor: event.currentTarget as HTMLElement })
              }
            >
              <MoreHorizontal size={14} />
            </button>
          </div>
          <BlockView block={block} api={api} />
        </div>
      ))}

      {drag?.active && drag.line !== null ? (
        <div className="eb-drop-line" style={{ top: drag.line }} />
      ) : null}

      {palette === 'site' && !nested ? (
        <div className="eb-add-section">
          <button
            type="button"
            onClick={() => {
              const block = createBlock('section');
              onChangeRef.current([...blocksRef.current, block]);
              const field = primaryFieldId(block);
              if (field) focusFieldSoon(field);
            }}
          >
            <Plus size={14} /> Add a text section
          </button>
        </div>
      ) : null}

      <Popover
        open={Boolean(slash)}
        anchor={slash?.rect ?? null}
        onClose={() => setSlashState(null)}
        width={292}
        className="slash-popover"
        avoidFlip
      >
        <div className="slash">
          <div className="slash-head">
            <Search size={14} />
            <span className={slash?.query ? 'slash-query' : 'slash-query is-placeholder'}>
              {slash?.query || 'Add a block'}
            </span>
          </div>
          <div className="slash-list" ref={listBoxRef}>
            {filtered.length === 0 ? (
              <div className="slash-empty">Nothing matches “{slash?.query}”.</div>
            ) : slash?.query ? (
              filtered.map((command) => (
                <SlashRow
                  key={command.id}
                  command={command}
                  active={filtered.indexOf(command) === activeIndex}
                  onPick={() => applyCommand(command)}
                />
              ))
            ) : (
              GROUP_ORDER.map((group) => {
                const groupItems = filtered.filter((command) => command.group === group);
                if (!groupItems.length) return null;
                return (
                  <div key={group} className="slash-group">
                    <div className="slash-group-label">{group}</div>
                    {groupItems.map((command) => (
                      <SlashRow
                        key={command.id}
                        command={command}
                        active={filtered.indexOf(command) === activeIndex}
                        onPick={() => applyCommand(command)}
                      />
                    ))}
                  </div>
                );
              })
            )}
          </div>
          <div className="slash-foot">
            <kbd>↑</kbd>
            <kbd>↓</kbd>
            <span>navigate</span>
            <kbd>↵</kbd>
            <span>add</span>
            <kbd>esc</kbd>
            <span>close</span>
          </div>
        </div>
      </Popover>

      <Popover
        open={Boolean(blockMenu)}
        anchor={blockMenu?.anchor ?? null}
        onClose={() => setBlockMenu(null)}
        width={224}
      >
        <Menu>
          <MenuItem
            icon={Copy}
            label="Duplicate"
            onClick={() => {
              if (!blockMenu) return;
              const block = blocksRef.current.find((entry) => entry.id === blockMenu.id);
              if (block) {
                const clone = duplicateBlock(block);
                const list = blocksRef.current;
                const index = list.findIndex((entry) => entry.id === block.id);
                const next = list.slice();
                next.splice(index + 1, 0, clone);
                onChangeRef.current(next);
                const field = primaryFieldId(clone);
                if (field) focusFieldSoon(field);
              }
              setBlockMenu(null);
            }}
          />
          <MenuItem
            icon={ArrowUp}
            label="Move up"
            onClick={() => {
              if (!blockMenu) return;
              moveBlock(blockMenu.id, -1);
              setBlockMenu(null);
            }}
          />
          <MenuItem
            icon={ArrowDown}
            label="Move down"
            onClick={() => {
              if (!blockMenu) return;
              moveBlock(blockMenu.id, 1);
              setBlockMenu(null);
            }}
          />
          <MenuItem
            icon={Columns}
            label="Add block to the right"
            onClick={() => {
              if (!blockMenu) return;
              addBeside(blockMenu.id);
              setBlockMenu(null);
            }}
          />
          {blockForMenu?.type === 'columns' ? (
            <>
              <MenuSeparator />
              <MenuLabel>Columns</MenuLabel>
              <MenuItem
                icon={Plus}
                label="Add column"
                onClick={() => {
                  patchBlock(blockForMenu.id, {
                    columns: [...blockForMenu.columns, { id: uid('c'), blocks: [textBlock()] }],
                  });
                  setBlockMenu(null);
                }}
              />
              {blockForMenu.columns.length > 1 ? (
                <MenuItem
                  icon={Trash2}
                  label="Remove last column"
                  onClick={() => {
                    patchBlock(blockForMenu.id, {
                      columns: blockForMenu.columns.slice(0, -1),
                    });
                    setBlockMenu(null);
                  }}
                />
              ) : null}
            </>
          ) : null}
          {blockForMenu?.type === 'section' ? (
            <>
              <MenuSeparator />
              <MenuLabel>Background</MenuLabel>
              {(['plain', 'muted', 'accent'] as const).map((tone) => (
                <MenuItem
                  key={tone}
                  label={tone === 'plain' ? 'Plain' : tone === 'muted' ? 'Soft' : 'Accent'}
                  active={blockForMenu.tone === tone}
                  onClick={() => {
                    patchBlock(blockForMenu.id, { tone });
                    setBlockMenu(null);
                  }}
                />
              ))}
            </>
          ) : null}
          {blockForMenu?.type === 'cards' || blockForMenu?.type === 'gallery' ? (
            <>
              <MenuSeparator />
              <MenuLabel>Columns</MenuLabel>
              {[2, 3].map((columns) => (
                <MenuItem
                  key={columns}
                  label={`${columns} columns`}
                  active={blockForMenu.columns === columns}
                  onClick={() => {
                    patchBlock(blockForMenu.id, { columns });
                    setBlockMenu(null);
                  }}
                />
              ))}
            </>
          ) : null}
          <MenuSeparator />
          <MenuItem
            icon={Trash2}
            label="Delete"
            danger
            onClick={() => {
              if (!blockMenu) return;
              removeBlock(blockMenu.id);
              setBlockMenu(null);
            }}
          />
        </Menu>
      </Popover>
    </div>
  );
}

function SlashRow({
  command,
  active,
  onPick,
}: {
  command: SlashCommand;
  active: boolean;
  onPick: () => void;
}) {
  const Icon = command.icon;
  return (
    <button
      type="button"
      className={cx('slash-item', active && 'is-active')}
      onMouseDown={(event) => event.preventDefault()}
      onMouseEnter={() => undefined}
      onClick={onPick}
    >
      <span className="slash-icon">
        <Icon size={15} strokeWidth={1.9} />
      </span>
      <span className="slash-label">{command.label}</span>
    </button>
  );
}

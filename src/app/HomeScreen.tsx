import {
  Calculator,
  ChevronDown,
  ClipboardPaste,
  Copy,
  FileText,
  Folder,
  FolderOpen,
  Globe2,
  MoreHorizontal,
  Pencil,
  Plus,
  Presentation,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { host } from '../host';
import type { FileEntry } from '../host/types';
import { cx, relativeTime } from '../lib/utils';
import { KIND_META } from '../model/meta';
import { preparePastedDocument } from '../model/importDocument';
import { KIND_PLURAL, PROJECT_EXTENSIONS, type ProjectKind } from '../model/types';
import { useAppStore } from '../state/store';
import { APP_VERSION } from '../version';
import { Menu, MenuItem, MenuLabel, MenuSeparator } from '../ui/Menu';
import { Modal } from '../ui/Modal';
import { Popover } from '../ui/Popover';

const KIND_ICON = {
  deck: Presentation,
  block: Globe2,
  doc: FileText,
} as const;

type Filter = 'all' | ProjectKind;
type Anchor = HTMLElement | DOMRect;

function menuRect(x: number, y: number): DOMRect {
  return {
    x,
    y,
    left: x,
    right: x,
    top: y,
    bottom: y,
    width: 0,
    height: 0,
    toJSON: () => ({}),
  } as DOMRect;
}

function FileRow({
  entry,
  onOpen,
  onMenu,
}: {
  entry: FileEntry;
  onOpen: () => void;
  onMenu: (anchor: Anchor) => void;
}) {
  const Icon = KIND_ICON[entry.kind];
  const meta = KIND_META[entry.kind];
  const folder = entry.relPath.includes('/')
    ? entry.relPath.split('/').slice(0, -1).join('/')
    : '';

  return (
    <div
      className="file-row"
      onContextMenu={(event) => {
        event.preventDefault();
        onMenu(menuRect(event.clientX, event.clientY));
      }}
    >
      <button type="button" className="file-main" onClick={onOpen}>
        <span className="file-icon" style={{ background: meta.soft, color: meta.color }}>
          <Icon size={17} strokeWidth={1.9} />
        </span>
        <span className="file-text">
          <span className="file-name">{entry.name}</span>
          <span className="file-meta">
            {meta.label}
            {folder ? ` · ${folder}` : ''}
          </span>
        </span>
      </button>
      <div className="file-side">
        <span className="file-time">{relativeTime(entry.modified)}</span>
        <button
          type="button"
          className="file-more icon-btn"
          aria-label="File options"
          onClick={(event) => onMenu(event.currentTarget)}
        >
          <MoreHorizontal size={16} />
        </button>
      </div>
    </div>
  );
}

export function HomeScreen() {
  const vault = useAppStore((state) => state.vault);
  const files = useAppStore((state) => state.files);
  const loading = useAppStore((state) => state.filesLoading);
  const dropActive = useAppStore((state) => state.dropActive);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [newAnchor, setNewAnchor] = useState<HTMLElement | null>(null);
  const [menuEntry, setMenuEntry] = useState<{ entry: FileEntry; anchor: Anchor } | null>(null);
  const [renameEntry, setRenameEntry] = useState<FileEntry | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteEntry, setDeleteEntry] = useState<FileEntry | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiValue, setAiValue] = useState('');
  const [aiError, setAiError] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const store = useAppStore.getState();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const counts = useMemo(() => {
    const base: Record<Filter, number> = {
      all: files.length,
      deck: 0,
      block: 0,
      doc: 0,
    };
    for (const file of files) base[file.kind] += 1;
    return base;
  }, [files]);

  const visible = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return files.filter((entry) => {
      if (filter !== 'all' && entry.kind !== filter) return false;
      if (!normalized) return true;
      return (
        entry.name.toLowerCase().includes(normalized) ||
        entry.relPath.toLowerCase().includes(normalized)
      );
    });
  }, [files, filter, query]);

  const open = (entry: FileEntry) => {
    void store.openFile(entry);
  };

  const browse = async () => {
    try {
      const file = await host.pickProjectFile();
      if (!file) return;
      await store.openExternal(file.name, file.contents, file.path);
    } catch (error) {
      store.showToast(error instanceof Error ? error.message : 'Could not open that file.', 'error');
    }
  };

  const create = (kind: ProjectKind) => {
    setNewAnchor(null);
    void store.createProject(kind);
  };

  const openPasted = () => {
    const prepared = preparePastedDocument(aiValue);
    if (!prepared.ok) {
      setAiError(prepared.error);
      return;
    }
    setAiError(null);
    setAiOpen(false);
    setAiValue('');
    const extension = PROJECT_EXTENSIONS[prepared.kind];
    void store.openExternal(`Pasted ${prepared.kind}.${extension}`, prepared.contents, null);
  };

  const pasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setAiError('The clipboard is empty.');
        return;
      }
      setAiValue(text);
      setAiError(null);
    } catch {
      setAiError('Clipboard access was blocked. Paste with ⌘/Ctrl + V instead.');
    }
  };

  const filters: Array<{ id: Filter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'deck', label: KIND_PLURAL.deck },
    { id: 'block', label: KIND_PLURAL.block },
    { id: 'doc', label: KIND_PLURAL.doc },
  ];

  const filtered = Boolean(query.trim()) || filter !== 'all';

  return (
    <div className="home">
      <div className="home-inner">
        <div className="home-head">
          <div className="home-heading">
            <p className="home-eyebrow">
              <Folder size={13} />
              <span>{vault?.name ?? 'Your vault'}</span>
            </p>
            <h1>What will you make?</h1>
            <p className="home-sub">
              Decks, blocks and docs — saved quietly in your folder.
            </p>
          </div>
          <div className="home-head-actions">
            <button
              type="button"
              className="btn btn-primary btn-lg home-new"
              onClick={(event) => setNewAnchor(event.currentTarget)}
            >
              <Plus size={16} />
              New
              <ChevronDown size={14} className="home-new-chevron" />
            </button>
          </div>
        </div>

        <div
          className={cx('dropzone', dropActive && 'is-active')}
          role="button"
          tabIndex={0}
          onClick={() => void browse()}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              void browse();
            }
          }}
        >
          <span className="dropzone-icon">
            <Upload size={17} />
          </span>
          <span className="dropzone-text">
            <strong>Drop a Netral file to open it</strong>
            <span>It won’t be added to your vault unless you ask.</span>
          </span>
          <span className="btn btn-sm dropzone-browse">Browse</span>
        </div>

        <div className="list-head">
          <div className="filters" role="tablist" aria-label="Filter files">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={filter === item.id}
                className={cx('filter-pill', filter === item.id && 'is-active')}
                onClick={() => setFilter(item.id)}
              >
                {item.label}
                <span className="filter-count">{counts[item.id]}</span>
              </button>
            ))}
          </div>
          <label className="search">
            <Search size={14} />
            <input
              ref={searchRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search"
              aria-label="Search your vault"
            />
            {query ? (
              <button type="button" className="search-clear" onClick={() => setQuery('')} aria-label="Clear search">
                <X size={13} />
              </button>
            ) : (
              <kbd className="search-kbd">{navigator.platform.toLowerCase().includes('mac') ? '⌘K' : 'Ctrl K'}</kbd>
            )}
          </label>
        </div>

        <div className="file-list">
          {loading && files.length === 0
            ? Array.from({ length: 4 }).map((_, index) => (
                <div className="file-row is-skeleton" key={index}>
                  <div className="file-main">
                    <span className="skeleton-file-icon" />
                    <span className="file-text">
                      <span className="skeleton-line" style={{ width: `${46 + index * 7}%` }} />
                      <span className="skeleton-line short" />
                    </span>
                  </div>
                </div>
              ))
            : visible.map((entry) => (
                <FileRow
                  key={entry.path}
                  entry={entry}
                  onOpen={() => open(entry)}
                  onMenu={(anchor) => setMenuEntry({ entry, anchor })}
                />
              ))}
        </div>

        {!loading && visible.length === 0 ? (
          filtered ? (
            <div className="home-empty">
              <Search size={22} />
              <h3>No matches</h3>
              <p>Try another search, or clear the filters.</p>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="home-empty">
              <div className="empty-art" aria-hidden="true">
                <span style={{ background: 'var(--kind-deck-soft)', borderColor: 'var(--kind-deck)' }} />
                <span style={{ background: 'var(--kind-site-soft)', borderColor: 'var(--kind-site)' }} />
                <span style={{ background: 'var(--kind-doc-soft)', borderColor: 'var(--kind-doc)' }} />
              </div>
              <h3>Nothing here yet</h3>
              <p>Make your first deck, block or doc. It takes a moment.</p>
              <div className="home-empty-actions">
                <button type="button" className="btn btn-sm" onClick={() => create('deck')}>
                  <Presentation size={14} /> New deck
                </button>
                <button type="button" className="btn btn-sm" onClick={() => create('block')}>
                  <Globe2 size={14} /> New block
                </button>
                <button type="button" className="btn btn-sm" onClick={() => create('doc')}>
                  <FileText size={14} /> New doc
                </button>
              </div>
            </div>
          )
        ) : null}

        <footer className="home-foot">
          <span className="home-foot-path">
            <Folder size={12} />
            {host.demo ? 'Demo vault — changes live in memory' : vault?.path}
          </span>
          <div className="home-foot-right">
            {!host.demo ? (
              <button type="button" onClick={() => void store.chooseVault()}>
                Change folder
              </button>
            ) : null}
            <span className="home-foot-version" title={`Netral Neo ${APP_VERSION}`}>
              v{APP_VERSION}
            </span>
          </div>
        </footer>
      </div>

      <Popover
        open={Boolean(newAnchor)}
        anchor={newAnchor}
        onClose={() => setNewAnchor(null)}
        align="end"
        width={268}
      >
        <Menu>
          <MenuLabel>Create</MenuLabel>
          <MenuItem
            icon={Presentation}
            label="Deck"
            hint="Slides"
            onClick={() => create('deck')}
          />
          <MenuItem icon={Globe2} label="Block" hint="One page" onClick={() => create('block')} />
          <MenuItem icon={FileText} label="Doc" hint="Long form" onClick={() => create('doc')} />
          <MenuSeparator />
          <MenuItem
            icon={Sparkles}
            label="Paste with AI"
            hint="Import"
            onClick={() => {
              setNewAnchor(null);
              setAiError(null);
              setAiOpen(true);
            }}
          />
          <MenuItem
            icon={Calculator}
            label="Calc"
            hint="Scratchpad"
            onClick={() => {
              setNewAnchor(null);
              void store.openCalc();
            }}
          />
          <MenuSeparator />
          <MenuItem
            icon={Upload}
            label="Open a file…"
            onClick={() => {
              setNewAnchor(null);
              void browse();
            }}
          />
        </Menu>
      </Popover>

      <Popover
        open={Boolean(menuEntry)}
        anchor={menuEntry?.anchor ?? null}
        onClose={() => setMenuEntry(null)}
        align="end"
        width={228}
      >
        <Menu>
          <MenuItem
            label="Open"
            onClick={() => {
              if (menuEntry) open(menuEntry.entry);
              setMenuEntry(null);
            }}
          />
          <MenuItem
            icon={Pencil}
            label="Rename"
            onClick={() => {
              if (menuEntry) {
                setRenameEntry(menuEntry.entry);
                setRenameValue(menuEntry.entry.name);
              }
              setMenuEntry(null);
            }}
          />
          <MenuItem
            icon={Copy}
            label="Duplicate"
            onClick={() => {
              if (menuEntry) void store.duplicateFile(menuEntry.entry);
              setMenuEntry(null);
            }}
          />
          {host.isDesktop ? (
            <MenuItem
              icon={FolderOpen}
              label="Reveal in folder"
              onClick={() => {
                if (menuEntry) void host.revealPath(menuEntry.entry.path);
                setMenuEntry(null);
              }}
            />
          ) : null}
          <MenuSeparator />
          <MenuItem
            icon={Trash2}
            label="Delete"
            danger
            onClick={() => {
              if (menuEntry) setDeleteEntry(menuEntry.entry);
              setMenuEntry(null);
            }}
          />
        </Menu>
      </Popover>

      <Modal
        open={Boolean(renameEntry)}
        onClose={() => setRenameEntry(null)}
        title="Rename file"
        description="The file is renamed in your vault too."
        footer={
          <>
            <button type="button" className="btn btn-sm" onClick={() => setRenameEntry(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => {
                if (renameEntry && renameValue.trim()) void store.renameFile(renameEntry, renameValue);
                setRenameEntry(null);
              }}
            >
              Rename
            </button>
          </>
        }
      >
        <input
          className="field-input"
          value={renameValue}
          onChange={(event) => setRenameValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              if (renameEntry && renameValue.trim()) void store.renameFile(renameEntry, renameValue);
              setRenameEntry(null);
            }
          }}
          aria-label="New file name"
        />
      </Modal>

      <Modal
        open={Boolean(deleteEntry)}
        onClose={() => setDeleteEntry(null)}
        title={`Delete “${deleteEntry?.name ?? ''}”?`}
        description="It moves to the Netral trash inside your vault, so nothing is lost."
        footer={
          <>
            <button type="button" className="btn btn-sm" onClick={() => setDeleteEntry(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => {
                if (deleteEntry) void store.deleteFile(deleteEntry);
                setDeleteEntry(null);
              }}
            >
              Delete
            </button>
          </>
        }
      />

      <Modal
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        title="Paste a document"
        description="Paste a Netral document written by an AI. Netral detects whether it is a deck, block or doc, then opens it without adding it to your vault."
        width={720}
        footer={
          <>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setAiOpen(false);
                setAiError(null);
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={openPasted}
              disabled={!aiValue.trim()}
            >
              Open document
            </button>
          </>
        }
      >
        <div className="ai-import">
          <textarea
            className="ai-textarea"
            value={aiValue}
            onChange={(event) => {
              setAiValue(event.target.value);
              if (aiError) setAiError(null);
            }}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                event.preventDefault();
                if (aiValue.trim()) openPasted();
              }
            }}
            placeholder={`{\n  "kind": "doc",\n  "title": "A short plan",\n  "theme": "modern",\n  "blocks": [\n    { "type": "heading", "level": 2, "text": "Next steps" },\n    { "type": "text", "text": "Ship the <strong>foundations</strong> first." }\n  ]\n}`}
            spellCheck={false}
            aria-label="Pasted Netral document"
          />
          <div className="ai-import-row">
            <span className="ai-help">
              Full format in <code>syntax.md</code> · ⌘/Ctrl + Enter to open
            </span>
            <button type="button" className="btn btn-sm" onClick={() => void pasteClipboard()}>
              <ClipboardPaste size={13} /> Paste from clipboard
            </button>
          </div>
          {aiError ? <p className="ai-error">{aiError}</p> : null}
        </div>
      </Modal>
    </div>
  );
}

import {
  ArrowLeft,
  Check,
  ChevronDown,
  Copy,
  Download,
  FileText,
  Focus,
  FolderOpen,
  Globe2,
  Info,
  Minimize2,
  MoreHorizontal,
  Palette,
  Pencil,
  Play,
  Presentation,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { host } from '../host';
import { buildStandaloneHtml } from '../exporter/html';
import { cx, focusFieldSoon, formatDate, modKey, sanitizeTitle, stripHtml } from '../lib/utils';
import { countWords, KIND_META } from '../model/meta';
import { THEMES, themeById } from '../model/themes';
import { useAppStore, type Session } from '../state/store';
import type { FileEntry } from '../host/types';
import { Menu, MenuItem, MenuSeparator } from '../ui/Menu';
import { Modal } from '../ui/Modal';
import { Popover } from '../ui/Popover';
import { firstFieldOfDocument } from './fields';
import { FindReplace } from './FindReplace';
import { PrintPreview } from './PrintPreview';
import { SelectionToolbar } from './SelectionToolbar';

const KIND_ICON = {
  deck: Presentation,
  block: Globe2,
  doc: FileText,
} as const;

function entryFromSession(session: Session): FileEntry | null {
  if (!session.path) return null;
  return {
    path: session.path,
    relPath: session.fileName,
    name: session.name,
    fileName: session.fileName,
    kind: session.kind,
    modified: session.savedAt ?? Date.now(),
    created: session.savedAt ?? Date.now(),
    size: 0,
  };
}

function SaveStatus({ onRetry }: { onRetry: () => void }) {
  const session = useAppStore((state) => state.session);
  if (!session) return null;

  if (!session.path) {
    return (
      <span className="save-state is-external">
        <span className="save-dot" /> Not in vault
      </span>
    );
  }

  if (session.saveState === 'saving') {
    return (
      <span className="save-state">
        <span className="save-spinner" /> Saving…
      </span>
    );
  }

  if (session.saveState === 'error') {
    return (
      <button type="button" className="save-state is-error" onClick={onRetry} title={session.error ?? ''}>
        <span className="save-dot" /> Could not save — retry
      </button>
    );
  }

  if (session.dirty || session.saveState === 'dirty') {
    return (
      <span className="save-state">
        <span className="save-dot is-pending" /> Unsaved changes
      </span>
    );
  }

  return (
    <span
      className="save-state is-saved"
      title={session.savedAt ? formatDate(session.savedAt) : undefined}
    >
      <Check size={12} strokeWidth={2.4} /> Saved
    </span>
  );
}

export function EditorFrame({
  rail,
  children,
  onPresent,
}: {
  rail: ReactNode;
  children: ReactNode;
  onPresent?: () => void;
}) {
  const session = useAppStore((state) => state.session);
  const examMode = useAppStore((state) => state.examMode);
  const [themeAnchor, setThemeAnchor] = useState<HTMLElement | null>(null);
  const [exportAnchor, setExportAnchor] = useState<HTMLElement | null>(null);
  const [moreAnchor, setMoreAnchor] = useState<HTMLElement | null>(null);
  const [printOpen, setPrintOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFindOpen(false);
  }, [session?.doc.id]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typingInInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
      const mod = event.metaKey || event.ctrlKey;
      if (mod && event.key.toLowerCase() === 's') {
        event.preventDefault();
        void useAppStore.getState().saveNow();
        return;
      }
      if (
        mod &&
        event.key.toLowerCase() === 'f' &&
        useAppStore.getState().session?.kind === 'doc' &&
        useAppStore.getState().session?.startState !== 'chooser'
      ) {
        event.preventDefault();
        setFindOpen(true);
        return;
      }
      if (mod && !typingInInput && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) useAppStore.getState().redo();
        else useAppStore.getState().undo();
        return;
      }
      if (onPresent && (event.key === 'F5' || (mod && event.key === 'Enter'))) {
        if (useAppStore.getState().session?.startState === 'chooser') return;
        event.preventDefault();
        onPresent();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onPresent]);

  if (!session) return null;

  const theme = themeById(session.doc.theme);
  const choosing = session.startState === 'chooser';
  const KindIcon = KIND_ICON[session.kind];
  const kindMeta = KIND_META[session.kind];
  const entry = entryFromSession(session);
  const store = useAppStore.getState();
  const words = countWords(session.doc);
  const metaLabel = session.kind === 'deck' ? 'Slides' : session.kind === 'block' ? 'Sections' : 'Words';
  const metaValue =
    session.kind === 'deck'
      ? session.doc.slides.length
      : session.kind === 'block'
        ? session.doc.blocks.length
        : words;

  if (examMode) {
    return (
      <div className="editor is-exam">
        <div className="exam-canvas">{children}</div>
        <SelectionToolbar />
        <div className="exam-bar">
          <button
            type="button"
            className="btn btn-sm exam-exit"
            onClick={() => store.setExamMode(false)}
          >
            <Minimize2 size={13} /> Exit exam mode
          </button>
        </div>
        <div className="exam-words">{words} words</div>
      </div>
    );
  }

  const commitTitle = () => {
    const value = titleRef.current?.value ?? session.doc.title;
    void store.commitTitle(value);
  };

  const exportHtml = async () => {
    setExportAnchor(null);
    try {
      const html = await buildStandaloneHtml(session.doc);
      const base = sanitizeTitle(session.doc.title || session.name);
      const fileName =
        session.kind === 'block'
          ? 'index.html'
          : session.kind === 'deck'
            ? `${base}-slides.html`
            : `${base}.html`;
      const outcome = await host.saveExport(fileName, html, 'html', 'HTML file');
      if (!outcome) return;
      if (outcome.path) {
        const path = outcome.path;
        store.showToast('Exported', 'default', 'Open', () => {
          void host.openPath(path);
        });
      } else {
        store.showToast('HTML file downloaded');
      }
    } catch (error) {
      store.showToast(error instanceof Error ? error.message : 'Could not export this file.', 'error');
    }
  };

  return (
    <div className="editor">
      <div className="ed-toolbar">
        <button
          type="button"
          className="icon-btn ed-back"
          title="Back to home"
          onClick={() => void store.closeEditor()}
        >
          <ArrowLeft size={17} />
        </button>

        <div className="ed-title-wrap">
          <input
            ref={titleRef}
            className="ed-title-input"
            value={session.doc.title}
            onChange={(event) => store.setTitle(event.target.value)}
            onBlur={commitTitle}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                event.currentTarget.blur();
                const field = firstFieldOfDocument(
                  session.doc,
                  useAppStore.getState().activeSlideId,
                );
                if (field) focusFieldSoon(field);
              }
            }}
            spellCheck={false}
            aria-label="Document title"
          />
          <span className="kind-badge" style={{ color: kindMeta.color }}>
            <KindIcon size={12} strokeWidth={2} />
            {kindMeta.label}
          </span>
        </div>

        <SaveStatus onRetry={() => void store.saveNow()} />

        <div className="toolbar-spacer" />

        {!choosing ? (
          <>
            <button
              type="button"
              className="theme-chip"
              onClick={(event) => setThemeAnchor(event.currentTarget)}
              title="Change theme"
            >
              <span className="theme-chip-dots" aria-hidden="true">
                <i style={{ background: theme.colors.bg, borderColor: theme.colors.muted }} />
                <i style={{ background: theme.colors.accent }} />
                <i style={{ background: theme.colors.fg }} />
              </span>
              <span className="theme-chip-label">{theme.name}</span>
              <ChevronDown size={13} />
            </button>

            {onPresent ? (
              <button type="button" className="btn btn-sm btn-dark" onClick={onPresent} title="Present (F5)">
                <Play size={13} /> Present
              </button>
            ) : null}

            <button
              type="button"
              className="icon-btn"
              title="Export"
              onClick={(event) => setExportAnchor(event.currentTarget)}
            >
              <Download size={17} />
            </button>
            <button
              type="button"
              className="icon-btn"
              title="More"
              onClick={(event) => setMoreAnchor(event.currentTarget)}
            >
              <MoreHorizontal size={17} />
            </button>
          </>
        ) : null}
      </div>

      {!session.path ? (
        <div className="ed-banner">
          <Info size={15} />
          <span>
            You are viewing a file from outside your vault. Changes are kept in this session only.
          </span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => void store.addToVault()}
          >
            Add to vault
          </button>
        </div>
      ) : null}

      <div className="ed-body">
        {choosing ? null : <aside className="ed-rail">{rail}</aside>}
        <section className="ed-canvas">{children}</section>
      </div>

      <SelectionToolbar />

      {session.kind === 'doc' && findOpen ? (
        <div className="findbar-layer">
          <FindReplace doc={session.doc} onClose={() => setFindOpen(false)} />
        </div>
      ) : null}

      <Popover
        open={Boolean(themeAnchor)}
        anchor={themeAnchor}
        onClose={() => setThemeAnchor(null)}
        align="end"
        width={468}
      >
        <div className="theme-picker">
          <div className="theme-picker-head">
            <Palette size={14} />
            <span>Theme</span>
            <span className="theme-picker-hint">Applies to this document</span>
          </div>
          <div className="theme-grid">
            {THEMES.map((item) => (
              <button
                type="button"
                key={item.id}
                className={cx('theme-card', item.id === session.doc.theme && 'is-active')}
                onClick={() => {
                  useAppStore.getState().updateDoc(
                    (doc) => {
                      doc.theme = item.id;
                    },
                    { history: false },
                  );
                }}
              >
                <span
                  className="theme-swatch"
                  style={{
                    background: item.colors.bg,
                    borderColor: item.colors.line,
                    color: item.colors.fg,
                  }}
                >
                  <span
                    className="theme-swatch-aa"
                    style={{
                      fontFamily: item.headingFont,
                      fontWeight: item.headingWeight,
                      letterSpacing: item.headingTracking,
                    }}
                  >
                    Aa
                  </span>
                  <span className="theme-swatch-lines">
                    <i style={{ background: item.colors.line }} />
                    <i style={{ background: item.colors.line, opacity: 0.7 }} />
                  </span>
                  <i className="theme-swatch-dot" style={{ background: item.colors.accent }} />
                </span>
                <span className="theme-card-name">{item.name}</span>
                <span className="theme-card-blurb">{item.blurb}</span>
                {item.id === session.doc.theme ? (
                  <span className="theme-card-check">
                    <Check size={11} strokeWidth={3} />
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      </Popover>

      <Popover
        open={Boolean(exportAnchor)}
        anchor={exportAnchor}
        onClose={() => setExportAnchor(null)}
        align="end"
        width={248}
      >
        <Menu>
          <MenuItem
            icon={Printer}
            label="Print / PDF…"
            onClick={() => {
              setExportAnchor(null);
              setPrintOpen(true);
            }}
          />
          <MenuSeparator />
          <MenuItem
            icon={Download}
            label={
              session.kind === 'deck'
                ? 'Export slideshow (HTML)'
                : session.kind === 'block'
                  ? 'Export block (HTML)'
                  : 'Export doc (HTML)'
            }
            onClick={() => void exportHtml()}
          />
        </Menu>
      </Popover>

      <Popover
        open={Boolean(moreAnchor)}
        anchor={moreAnchor}
        onClose={() => setMoreAnchor(null)}
        align="end"
        width={252}
      >
        <Menu>
          {session.kind === 'deck' && onPresent ? (
            <>
              <MenuItem
                icon={Play}
                label="Start presentation"
                hint="F5"
                onClick={() => {
                  setMoreAnchor(null);
                  onPresent();
                }}
              />
              <MenuSeparator />
            </>
          ) : null}
          {session.kind === 'doc' ? (
            <>
              <MenuItem
                icon={Search}
                label="Find and replace"
                hint={`${modKey()}F`}
                onClick={() => {
                  setMoreAnchor(null);
                  setFindOpen(true);
                }}
              />
              <MenuItem
                icon={Focus}
                label="Exam mode"
                onClick={() => {
                  setMoreAnchor(null);
                  store.setExamMode(true);
                }}
              />
              <MenuSeparator />
            </>
          ) : null}
          <MenuItem
            icon={Pencil}
            label="Rename"
            onClick={() => {
              setMoreAnchor(null);
              titleRef.current?.focus();
              titleRef.current?.select();
            }}
          />
          <MenuItem
            icon={Copy}
            label="Duplicate"
            disabled={!entry}
            onClick={() => {
              setMoreAnchor(null);
              if (entry) void store.duplicateFile(entry);
            }}
          />
          {entry && host.isDesktop ? (
            <MenuItem
              icon={FolderOpen}
              label="Reveal in folder"
              onClick={() => {
                setMoreAnchor(null);
                void host.revealPath(entry.path);
              }}
            />
          ) : null}
          <MenuSeparator />
          <div className="menu-meta">
            <span>{metaLabel}</span>
            <span>{metaValue}</span>
          </div>
          <MenuSeparator />
          <MenuItem
            icon={Trash2}
            label="Delete"
            danger
            disabled={!entry}
            onClick={() => {
              setMoreAnchor(null);
              setDeleteOpen(true);
            }}
          />
        </Menu>
      </Popover>

      {printOpen ? <PrintPreview doc={session.doc} onClose={() => setPrintOpen(false)} /> : null}

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={`Delete “${stripHtml(session.doc.title) || 'Untitled'}”?`}
        description="The file moves to the Netral trash inside your vault."
        footer={
          <>
            <button type="button" className="btn btn-sm" onClick={() => setDeleteOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => {
                setDeleteOpen(false);
                if (entry) void store.deleteFile(entry);
              }}
            >
              Delete
            </button>
          </>
        }
      />
    </div>
  );
}

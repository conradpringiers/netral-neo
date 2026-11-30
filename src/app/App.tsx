import { getCurrentWebview } from '@tauri-apps/api/webview';
import { Upload, X } from 'lucide-react';
import { useEffect } from 'react';
import { host, onTauriCloseRequest, readTauriDroppedPath, windowControls } from '../host';
import type { DroppedItem } from '../host/types';
import { findBlockInDocument } from '../model/parse';
import { CalcScreen } from '../calc/CalcScreen';
import { DeckEditor } from '../editor/DeckEditor';
import { DocEditor } from '../editor/DocEditor';
import { SiteEditor } from '../editor/SiteEditor';
import { cx } from '../lib/utils';
import { useAppStore } from '../state/store';
import { HomeScreen } from './HomeScreen';
import { Logo } from './Logo';
import { Onboarding } from './Onboarding';
import { TitleBar } from './TitleBar';
import { ImageSourceModal } from '../ui/ImageSourceModal';

function EditorScreen() {
  const kind = useAppStore((state) => state.session?.kind);
  if (kind === 'deck') return <DeckEditor />;
  if (kind === 'block') return <SiteEditor />;
  return <DocEditor />;
}

function ToastView() {
  const toast = useAppStore((state) => state.toast);
  if (!toast) return null;
  return (
    <div className={cx('toast', toast.tone === 'error' && 'is-error')} role="status">
      <span className="toast-message">{toast.message}</span>
      {toast.actionLabel ? (
        <button
          type="button"
          className="toast-action"
          onClick={() => {
            toast.onAction?.();
            useAppStore.getState().dismissToast();
          }}
        >
          {toast.actionLabel}
        </button>
      ) : null}
      <button
        type="button"
        className="toast-close"
        aria-label="Dismiss"
        onClick={() => useAppStore.getState().dismissToast()}
      >
        <X size={13} />
      </button>
    </div>
  );
}

function DropOverlay() {
  const active = useAppStore((state) => state.dropActive);
  return (
    <div className={cx('drop-overlay', active && 'is-visible')} aria-hidden={!active}>
      <div className="drop-overlay-pill">
        <Upload size={17} />
        <span>Drop to open</span>
      </div>
    </div>
  );
}

const RESIZE_HANDLES = [
  { className: 'rz-n', direction: 'North' as const },
  { className: 'rz-s', direction: 'South' as const },
  { className: 'rz-e', direction: 'East' as const },
  { className: 'rz-w', direction: 'West' as const },
  { className: 'rz-ne', direction: 'NorthEast' as const },
  { className: 'rz-nw', direction: 'NorthWest' as const },
  { className: 'rz-se', direction: 'SouthEast' as const },
  { className: 'rz-sw', direction: 'SouthWest' as const },
];

function ResizeHandles() {
  return (
    <div className="resize-handles" aria-hidden="true">
      {RESIZE_HANDLES.map((handle) => (
        <div
          key={handle.className}
          className={cx('rz', handle.className)}
          onPointerDown={(event) => {
            event.preventDefault();
            windowControls.startResize(handle.direction)();
          }}
        />
      ))}
    </div>
  );
}

export function App() {
  const booted = useAppStore((state) => state.booted);
  const screen = useAppStore((state) => state.screen);
  const examMode = useAppStore((state) => state.examMode);

  useEffect(() => {
    void useAppStore.getState().boot();
  }, []);

  useEffect(() => {
    if (host.isDesktop) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      const session = useAppStore.getState().session;
      if (session?.dirty) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  useEffect(() => {
    if (!host.isDesktop) return;
    let unlisten: (() => void) | undefined;
    let cancelled = false;
    void onTauriCloseRequest(async () => {
      await useAppStore.getState().saveNow();
    }).then((fn) => {
      if (cancelled) fn();
      else unlisten = fn;
    });
    return () => {
      cancelled = true;
      unlisten?.();
    };
  }, []);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as Element | null)?.closest?.('a[href]') as
        | HTMLAnchorElement
        | null;
      if (!anchor) return;
      const href = anchor.getAttribute('href') ?? '';
      if (href.startsWith('#')) {
        event.preventDefault();
        return;
      }
      if (!/^(https?:|mailto:|tel:)/i.test(href)) return;
      event.preventDefault();
      const inEditable = Boolean(anchor.closest('[contenteditable="true"]'));
      if (inEditable && !(event.metaKey || event.ctrlKey)) return;
      void host.openExternal(href);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  useEffect(() => {
    let disposed = false;
    let unlistenWebview: (() => void) | undefined;

    const accept = async (item: DroppedItem, point: { x: number; y: number } | null) => {
      const store = useAppStore.getState();
      if (item.kind === 'project') {
        if (store.examMode) {
          store.showToast('Exit exam mode to open another file.');
          return;
        }
        await store.openExternal(item.file.name, item.file.contents, item.file.path);
        return;
      }
      if (item.kind === 'image') {
        const session = useAppStore.getState().session;
        if (!session) {
          store.showToast('Open a deck, block or doc to add an image.');
          return;
        }
        let slot: string | null = null;
        if (point) {
          const element = document.elementFromPoint(point.x, point.y) as HTMLElement | null;
          slot = element?.closest<HTMLElement>('[data-image-slot]')?.dataset.imageSlot ?? null;
        }
        if (slot) {
          const [blockId, indexText] = slot.split(':');
          const index = indexText ? Number(indexText) : null;
          const session = useAppStore.getState().session;
          const block = session ? findBlockInDocument(session.doc, blockId) : null;
          if (block?.type === 'gallery' && index !== null && Number.isInteger(index)) {
            useAppStore.getState().patchBlock(blockId, {
              items: block.items.map((entry, position) =>
                position === index
                  ? { ...entry, image: { src: item.dataUrl, alt: item.name } }
                  : entry,
              ),
            });
          } else {
            useAppStore
              .getState()
              .patchBlock(blockId, { image: { src: item.dataUrl, alt: item.name } });
          }
        } else {
          useAppStore.getState().insertImageAtEnd({ src: item.dataUrl, alt: item.name });
        }
        store.showToast('Image added');
        return;
      }
      store.showToast(`“${item.name}” is not a Netral file or an image.`, 'error');
    };

    if (host.isDesktop) {
      void getCurrentWebview()
        .onDragDropEvent(async (event) => {
          const payload = event.payload;
          const store = useAppStore.getState();
          if (payload.type === 'enter' || payload.type === 'over') {
            store.setDropActive(true);
            return;
          }
          if (payload.type === 'leave') {
            store.setDropActive(false);
            return;
          }
          if (payload.type === 'drop') {
            store.setDropActive(false);
            if (!payload.paths.length) return;
            const ratio = window.devicePixelRatio || 1;
            const point = payload.position
              ? { x: payload.position.x / ratio, y: payload.position.y / ratio }
              : null;
            try {
              const item = await readTauriDroppedPath(payload.paths[0]);
              await accept(item, point);
            } catch (error) {
              store.showToast(
                error instanceof Error ? error.message : 'Could not read the dropped file.',
                'error',
              );
            }
          }
        })
        .then((fn) => {
          if (disposed) fn();
          else unlistenWebview = fn;
        });
      return () => {
        disposed = true;
        unlistenWebview?.();
      };
    }

    let depth = 0;
    const onDragEnter = (event: DragEvent) => {
      if (event.dataTransfer?.types.includes('Files')) {
        depth += 1;
        useAppStore.getState().setDropActive(true);
      }
    };
    const onDragOver = (event: DragEvent) => {
      if (event.dataTransfer?.types.includes('Files')) event.preventDefault();
    };
    const onDragLeave = () => {
      depth = Math.max(0, depth - 1);
      if (depth === 0) useAppStore.getState().setDropActive(false);
    };
    const onDrop = async (event: DragEvent) => {
      event.preventDefault();
      depth = 0;
      useAppStore.getState().setDropActive(false);
      const files = Array.from(event.dataTransfer?.files ?? []);
      if (!files.length) return;
      try {
        const item = await host.readDroppedFile(files[0]);
        await accept(item, { x: event.clientX, y: event.clientY });
      } catch (error) {
        useAppStore
          .getState()
          .showToast(error instanceof Error ? error.message : 'Could not read the dropped file.', 'error');
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, []);

  return (
    <div className="app">
      {!examMode ? (
        <TitleBar />
      ) : host.isDesktop ? (
        <div className="exam-drag" data-tauri-drag-region />
      ) : null}
      <main className="app-main">
        {!booted ? (
          <div className="boot">
            <Logo size={40} radius={0.26} />
            <span>Netral</span>
          </div>
        ) : screen === 'onboarding' ? (
          <Onboarding />
        ) : screen === 'home' ? (
          <HomeScreen />
        ) : screen === 'calc' ? (
          <CalcScreen />
        ) : (
          <EditorScreen />
        )}
      </main>
      <ToastView />
      <ImageSourceModal />
      {!examMode ? <DropOverlay /> : null}
      {host.isDesktop ? <ResizeHandles /> : null}
    </div>
  );
}

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { host } from '../host';
import type { FileEntry, VaultInfo } from '../host/types';
import type { ImageAsset, NetralDoc, ProjectKind, Slide } from '../model/types';
import {
  createDocument,
  defaultTitleFor,
  imageBlock,
  newSlide,
} from '../model/factory';
import { templateById } from '../model/templates';
import {
  findBlockInDocument,
  parseDocument,
  serializeDocument,
  duplicateBlock,
} from '../model/parse';
import { sanitizeTitle, stripHtml } from '../lib/utils';

export type Screen = 'boot' | 'onboarding' | 'home' | 'editor' | 'calc';
export type SaveState = 'clean' | 'dirty' | 'saving' | 'error' | 'external';
export type Appearance = 'light' | 'dark' | 'system';
export type StartState = 'chooser' | 'editing';

export interface Session {
  kind: ProjectKind;
  doc: NetralDoc;
  path: string | null;
  externalPath: string | null;
  name: string;
  fileName: string;
  dirty: boolean;
  saveState: SaveState;
  savedAt: number | null;
  error: string | null;
  rev: number;
  startState: StartState;
}

export interface Toast {
  id: string;
  message: string;
  tone: 'default' | 'error';
  actionLabel?: string;
  onAction?: () => void;
}

interface StoreState {
  booted: boolean;
  screen: Screen;
  vault: VaultInfo | null;
  files: FileEntry[];
  filesLoading: boolean;
  vaultBusy: boolean;
  needsReconnect: boolean;
  appearance: Appearance;
  session: Session | null;
  past: NetralDoc[];
  future: NetralDoc[];
  activeSlideId: string | null;
  toast: Toast | null;
  dropActive: boolean;
  examMode: boolean;
  imagePrompt: { id: number; title: string } | null;

  boot(): Promise<void>;
  chooseVault(): Promise<void>;
  reconnectVault(): Promise<void>;
  forgetVault(): Promise<void>;
  refreshFiles(): Promise<void>;
  setAppearance(value: Appearance): Promise<void>;
  createProject(kind: ProjectKind): Promise<void>;
  startBlank(): void;
  applyTemplate(templateId: string): void;
  openCalc(): Promise<void>;
  closeCalc(): void;
  openFile(entry: FileEntry): Promise<void>;
  openExternal(name: string, contents: string, path: string | null): Promise<void>;
  addToVault(): Promise<void>;
  closeEditor(): Promise<void>;
  deleteFile(entry: FileEntry): Promise<void>;
  renameFile(entry: FileEntry, newName: string): Promise<void>;
  duplicateFile(entry: FileEntry): Promise<void>;
  updateDoc(recipe: (doc: NetralDoc) => void, options?: { coalesce?: string; history?: boolean }): void;
  patchBlock(id: string, patch: Record<string, unknown>): void;
  patchSlide(id: string, patch: Partial<Slide>): void;
  insertSlide(afterId?: string): void;
  duplicateSlide(id: string): void;
  deleteSlide(id: string): void;
  setActiveSlide(id: string | null): void;
  insertImageAtEnd(image: ImageAsset): void;
  requestImage(title?: string): Promise<ImageAsset | null>;
  resolveImage(asset: ImageAsset | null): void;
  setTitle(title: string): void;
  commitTitle(title: string): Promise<void>;
  undo(): void;
  redo(): void;
  saveNow(): Promise<void>;
  showToast(message: string, tone?: 'default' | 'error', actionLabel?: string, onAction?: () => void): void;
  dismissToast(): void;
  setDropActive(value: boolean): void;
  setExamMode(value: boolean): void;
}

let saveTimer: number | undefined;
let lastPushAt = 0;
let lastPushKey = '';
let imageRequest: ((asset: ImageAsset | null) => void) | null = null;
let imagePromptId = 0;

function clearSaveTimer() {
  if (saveTimer !== undefined) {
    window.clearTimeout(saveTimer);
    saveTimer = undefined;
  }
}

function scheduleSave() {
  clearSaveTimer();
  saveTimer = window.setTimeout(() => {
    saveTimer = undefined;
    void useAppStore.getState().saveNow();
  }, 700);
}

function applyAppearance(value: Appearance) {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.appearance = value;
  }
}

function resetHistory() {
  lastPushAt = 0;
  lastPushKey = '';
}

function touch(session: Session) {
  session.rev += 1;
  session.dirty = true;
  session.doc.updatedAt = new Date().toISOString();
  session.saveState = session.path ? 'dirty' : 'external';
}

function makeSession(doc: NetralDoc, entry: {
  path: string | null;
  externalPath: string | null;
  name: string;
  fileName: string;
  savedAt: number | null;
  startState?: StartState;
}): Session {
  return {
    kind: doc.kind,
    doc,
    path: entry.path,
    externalPath: entry.externalPath,
    name: entry.name,
    fileName: entry.fileName,
    dirty: false,
    saveState: entry.path ? 'clean' : 'external',
    savedAt: entry.savedAt,
    error: null,
    rev: 0,
    startState: entry.startState ?? 'editing',
  };
}

export const useAppStore = create<StoreState>()(
  immer((set, get) => ({
    booted: false,
    screen: 'boot',
    vault: null,
    files: [],
    filesLoading: false,
    vaultBusy: false,
    needsReconnect: false,
    appearance: 'light',
    session: null,
    past: [],
    future: [],
    activeSlideId: null,
    toast: null,
    dropActive: false,
    examMode: false,
    imagePrompt: null,

    async boot() {
      try {
        const settings = await host.getSettings();
        applyAppearance(settings.appearance);
        set((state) => {
          state.appearance = settings.appearance;
        });
        const vault = await host.getVault();
        if (vault) {
          set((state) => {
            state.vault = vault;
            state.screen = 'home';
            state.filesLoading = true;
          });
          await get().refreshFiles();
        } else {
          const stored = await host.hasStoredVault();
          set((state) => {
            state.needsReconnect = stored;
            state.screen = 'onboarding';
          });
        }
      } catch (error) {
        set((state) => {
          state.screen = 'onboarding';
        });
        get().showToast(
          error instanceof Error ? error.message : 'Netral could not open its settings.',
          'error',
        );
      } finally {
        set((state) => {
          state.booted = true;
        });
      }
    },

    async chooseVault() {
      set((state) => {
        state.vaultBusy = true;
      });
      try {
        const vault = await host.chooseVault();
        if (!vault) return;
        set((state) => {
          state.vault = vault;
          state.screen = 'home';
          state.needsReconnect = false;
          state.filesLoading = true;
        });
        await get().refreshFiles();
      } catch (error) {
        get().showToast(error instanceof Error ? error.message : 'Could not open that folder.', 'error');
      } finally {
        set((state) => {
          state.vaultBusy = false;
        });
      }
    },

    async reconnectVault() {
      set((state) => {
        state.vaultBusy = true;
      });
      try {
        const vault = await host.reconnectVault();
        if (!vault) {
          get().showToast('The folder is still not available.', 'error');
          return;
        }
        set((state) => {
          state.vault = vault;
          state.screen = 'home';
          state.needsReconnect = false;
          state.filesLoading = true;
        });
        await get().refreshFiles();
      } catch (error) {
        get().showToast(error instanceof Error ? error.message : 'Could not reconnect.', 'error');
      } finally {
        set((state) => {
          state.vaultBusy = false;
        });
      }
    },

    async forgetVault() {
      clearSaveTimer();
      try {
        await host.forgetVault();
      } catch {
        // The local state is cleared regardless.
      }
      set((state) => {
        state.vault = null;
        state.files = [];
        state.session = null;
        state.screen = 'onboarding';
        state.needsReconnect = false;
        state.activeSlideId = null;
        state.examMode = false;
      });
      resetHistory();
    },

    async refreshFiles() {
      set((state) => {
        state.filesLoading = true;
      });
      try {
        const files = await host.listFiles();
        set((state) => {
          state.files = files;
          state.filesLoading = false;
        });
      } catch (error) {
        set((state) => {
          state.filesLoading = false;
        });
        get().showToast(error instanceof Error ? error.message : 'Could not read the vault.', 'error');
      }
    },

    async setAppearance(value) {
      applyAppearance(value);
      set((state) => {
        state.appearance = value;
      });
      try {
        await host.setAppearance(value);
      } catch {
        // Cosmetic only.
      }
    },

    async createProject(kind) {
      const title = defaultTitleFor(kind);
      const doc = createDocument(kind, title);
      try {
        const entry = await host.createProject(title, kind, serializeDocument(doc));
        const finalDoc = { ...doc, title: entry.name };
        if (entry.name !== title) {
          await host.writeProject(entry.path, serializeDocument(finalDoc));
        }
        resetHistory();
        set((state) => {
          state.files = [entry, ...state.files.filter((file) => file.path !== entry.path)];
          state.session = makeSession(finalDoc, {
            path: entry.path,
            externalPath: null,
            name: entry.name,
            fileName: entry.fileName,
            savedAt: entry.modified,
            startState: 'chooser',
          });
          state.activeSlideId = finalDoc.slides[0]?.id ?? null;
          state.screen = 'editor';
          state.filesLoading = false;
          state.examMode = false;
        });
      } catch (error) {
        get().showToast(error instanceof Error ? error.message : 'Could not create that project.', 'error');
      }
    },

    startBlank() {
      set((state) => {
        if (state.session) state.session.startState = 'editing';
      });
    },

    applyTemplate(templateId) {
      const session = get().session;
      const template = templateById(templateId);
      if (!session || !template || template.kind !== session.kind) return;
      const doc = template.build(session.doc.title);
      doc.id = session.doc.id;
      doc.createdAt = session.doc.createdAt;
      doc.title = session.doc.title;
      resetHistory();
      set((state) => {
        if (!state.session) return;
        state.session.doc = doc;
        state.session.startState = 'editing';
        state.activeSlideId = doc.slides[0]?.id ?? null;
        state.past = [];
        state.future = [];
        touch(state.session);
      });
      scheduleSave();
    },

    async openCalc() {
      await get().saveNow();
      clearSaveTimer();
      resetHistory();
      set((state) => {
        state.screen = 'calc';
        state.session = null;
        state.past = [];
        state.future = [];
        state.activeSlideId = null;
        state.examMode = false;
      });
    },

    closeCalc() {
      set((state) => {
        state.screen = 'home';
      });
      void get().refreshFiles();
    },

    async openFile(entry) {
      try {
        await get().saveNow();
        clearSaveTimer();
        const raw = await host.readProject(entry.path);
        const result = parseDocument(raw, {
          fallbackTitle: entry.name,
          expectedKind: entry.kind,
        });
        if (!result.ok) {
          get().showToast(result.error, 'error');
          return;
        }
        clearSaveTimer();
        const doc = result.doc;
        doc.title = entry.name;
        resetHistory();
        set((state) => {
          state.session = makeSession(doc, {
            path: entry.path,
            externalPath: null,
            name: entry.name,
            fileName: entry.fileName,
            savedAt: entry.modified,
          });
          state.activeSlideId = doc.slides[0]?.id ?? null;
          state.screen = 'editor';
          state.past = [];
          state.future = [];
          state.examMode = false;
        });
      } catch (error) {
        get().showToast(error instanceof Error ? error.message : 'Could not open that file.', 'error');
      }
    },

    async openExternal(name, contents, path) {
      const ext = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1).toLowerCase() : '';
      const expectedKind =
        ext === 'netdeck' ? 'deck' : ext === 'netblock' ? 'block' : ext === 'netdoc' ? 'doc' : undefined;
      const fallbackTitle = name.replace(/\.[^.]+$/, '') || 'Untitled';
      const result = parseDocument(contents, { fallbackTitle, expectedKind });
      if (!result.ok) {
        get().showToast(result.error, 'error');
        return;
      }
      await get().saveNow();
      clearSaveTimer();
      const doc = result.doc;
      const displayTitle = sanitizeTitle(
        result.doc.title ? stripHtml(result.doc.title) : fallbackTitle,
      );
      doc.title = displayTitle;
      resetHistory();
      set((state) => {
        state.session = makeSession(doc, {
          path: null,
          externalPath: path,
          name: displayTitle,
          fileName: name,
          savedAt: null,
        });
        state.activeSlideId = doc.slides[0]?.id ?? null;
        state.screen = 'editor';
        state.past = [];
        state.future = [];
        state.examMode = false;
      });
    },

    async addToVault() {
      const session = get().session;
      if (!session) return;
      try {
        const title = sanitizeTitle(session.name || session.doc.title);
        const doc = { ...session.doc, title };
        const entry = await host.createProject(title, session.kind, serializeDocument(doc));
        if (entry.name !== title) {
          await host.writeProject(entry.path, serializeDocument({ ...doc, title: entry.name }));
        }
        set((state) => {
          if (!state.session) return;
          state.session.path = entry.path;
          state.session.externalPath = null;
          state.session.name = entry.name;
          state.session.fileName = entry.fileName;
          state.session.doc.title = entry.name;
          state.session.savedAt = entry.modified;
          state.session.dirty = false;
          state.session.saveState = 'clean';
          state.session.error = null;
          state.files = [entry, ...state.files.filter((file) => file.path !== entry.path)];
        });
        get().showToast('Saved to your vault');
      } catch (error) {
        get().showToast(error instanceof Error ? error.message : 'Could not save to the vault.', 'error');
      }
    },

    async closeEditor() {
      await get().saveNow();
      clearSaveTimer();
      resetHistory();
      set((state) => {
        state.session = null;
        state.screen = 'home';
        state.past = [];
        state.future = [];
        state.activeSlideId = null;
        state.examMode = false;
      });
      await get().refreshFiles();
    },

    async deleteFile(entry) {
      try {
        if (get().session?.path === entry.path) clearSaveTimer();
        await host.deleteProject(entry.path);
        set((state) => {
          state.files = state.files.filter((file) => file.path !== entry.path);
          if (state.session?.path === entry.path) {
            state.session = null;
            state.screen = 'home';
            state.past = [];
            state.future = [];
            state.examMode = false;
          }
        });
        get().showToast('Moved to the vault trash');
      } catch (error) {
        get().showToast(error instanceof Error ? error.message : 'Could not delete that file.', 'error');
      }
    },

    async renameFile(entry, newName) {
      const title = sanitizeTitle(newName);
      if (!title || title === entry.name) return;
      try {
        const next = await host.renameProject(entry.path, title);
        try {
          const raw = await host.readProject(next.path);
          const parsed = parseDocument(raw, { fallbackTitle: next.name, expectedKind: next.kind });
          if (parsed.ok) {
            const doc = { ...parsed.doc, title: next.name };
            await host.writeProject(next.path, serializeDocument(doc));
          }
        } catch {
          // Renaming still succeeded even if the title could not be synced.
        }
        set((state) => {
          state.files = state.files.map((file) => (file.path === entry.path ? next : file));
          if (state.session?.path === entry.path) {
            state.session.path = next.path;
            state.session.name = next.name;
            state.session.fileName = next.fileName;
            state.session.doc.title = next.name;
          }
        });
      } catch (error) {
        get().showToast(error instanceof Error ? error.message : 'Could not rename that file.', 'error');
      }
    },

    async duplicateFile(entry) {
      try {
        const raw = await host.readProject(entry.path);
        const parsed = parseDocument(raw, { fallbackTitle: entry.name, expectedKind: entry.kind });
        if (!parsed.ok) {
          get().showToast(parsed.error, 'error');
          return;
        }
        const title = `${entry.name} copy`;
        const doc = { ...parsed.doc, title };
        const created = await host.createProject(
          title,
          parsed.doc.kind,
          serializeDocument(doc),
        );
        if (created.name !== title) {
          await host.writeProject(created.path, serializeDocument({ ...doc, title: created.name }));
        }
        await get().refreshFiles();
        get().showToast('Duplicated');
      } catch (error) {
        get().showToast(error instanceof Error ? error.message : 'Could not duplicate that file.', 'error');
      }
    },

    updateDoc(recipe, options) {
      const state = get();
      if (!state.session) return;
      const history = options?.history !== false;
      const snapshot = history ? structuredClone(state.session.doc) : null;
      const key = options?.coalesce ?? '';
      const now = Date.now();
      const coalesce =
        history && snapshot !== null && key !== '' && key === lastPushKey && now - lastPushAt < 1000;

      set((draft) => {
        if (!draft.session) return;
        if (snapshot && !coalesce) {
          draft.past.push(snapshot);
          if (draft.past.length > 80) draft.past.shift();
          draft.future = [];
          lastPushAt = now;
        }
        if (history) lastPushKey = key;
        recipe(draft.session.doc as unknown as NetralDoc);
        touch(draft.session);
      });
      scheduleSave();
    },

    patchBlock(id, patch) {
      get().updateDoc(
        (doc) => {
          const block = findBlockInDocument(doc, id);
          if (block) Object.assign(block, patch);
        },
        { coalesce: `block:${id}` },
      );
    },

    patchSlide(id, patch) {
      get().updateDoc(
        (doc) => {
          const slide = doc.slides.find((item) => item.id === id);
          if (slide) Object.assign(slide, patch);
        },
        { coalesce: `slide:${id}` },
      );
    },

    insertSlide(afterId) {
      const session = get().session;
      if (!session) return;
      const after = newSlide('content', 'New slide');
      get().updateDoc((doc) => {
        const index = afterId ? doc.slides.findIndex((slide) => slide.id === afterId) : doc.slides.length - 1;
        doc.slides.splice(index + 1, 0, after);
      });
      set((state) => {
        state.activeSlideId = after.id;
      });
    },

    duplicateSlide(id) {
      const session = get().session;
      if (!session) return;
      const index = session.doc.slides.findIndex((slide) => slide.id === id);
      if (index === -1) return;
      const source = structuredClone(session.doc.slides[index]);
      const clone: Slide = {
        ...source,
        id: `${source.id}-copy-${Math.random().toString(36).slice(2, 6)}`,
        title: `${source.title} copy`,
        blocks: source.blocks.map(duplicateBlock),
      };
      get().updateDoc((doc) => {
        doc.slides.splice(index + 1, 0, clone);
      });
      set((state) => {
        state.activeSlideId = clone.id;
      });
    },

    deleteSlide(id) {
      const session = get().session;
      if (!session) return;
      if (session.doc.slides.length <= 1) {
        get().showToast('A deck needs at least one slide.');
        return;
      }
      const index = session.doc.slides.findIndex((slide) => slide.id === id);
      get().updateDoc((doc) => {
        doc.slides = doc.slides.filter((slide) => slide.id !== id);
      });
      const remaining = get().session?.doc.slides ?? [];
      const next = remaining[Math.max(0, index - 1)] ?? remaining[0];
      set((state) => {
        state.activeSlideId = next?.id ?? null;
      });
    },

    setActiveSlide(id) {
      set((state) => {
        state.activeSlideId = id;
      });
    },

    insertImageAtEnd(image) {
      const session = get().session;
      if (!session) return;
      get().updateDoc((doc) => {
        if (doc.kind === 'deck') {
          const slide =
            doc.slides.find((item) => item.id === get().activeSlideId) ?? doc.slides[0];
          if (slide) slide.blocks.push(imageBlock(image.src));
        } else {
          doc.blocks.push(imageBlock(image.src));
        }
      });
    },

    requestImage(title = 'Add an image') {
      imageRequest?.(null);
      return new Promise<ImageAsset | null>((resolve) => {
        imageRequest = resolve;
        imagePromptId += 1;
        const id = imagePromptId;
        set((state) => {
          state.imagePrompt = { id, title };
        });
      });
    },

    resolveImage(asset) {
      const resolve = imageRequest;
      imageRequest = null;
      set((state) => {
        state.imagePrompt = null;
      });
      resolve?.(asset);
    },

    setTitle(title) {
      const session = get().session;
      if (!session) return;
      set((state) => {
        if (!state.session) return;
        state.session.doc.title = title;
        state.session.dirty = true;
        state.session.saveState = state.session.path ? 'dirty' : 'external';
      });
      scheduleSave();
    },

    async commitTitle(title) {
      const session = get().session;
      if (!session) return;
      const clean = sanitizeTitle(title);
      const previous = session.name;
      set((state) => {
        if (!state.session) return;
        state.session.doc.title = clean || 'Untitled';
      });
      if (!clean || clean === previous) return;
      if (!session.path) {
        set((state) => {
          if (!state.session) return;
          state.session.name = clean;
          state.session.fileName = `${clean}.${session.fileName.split('.').pop() ?? 'netdoc'}`;
          state.session.dirty = true;
          state.session.saveState = 'external';
        });
        return;
      }
      try {
        const next = await host.renameProject(session.path, clean);
        set((state) => {
          if (!state.session) return;
          state.session.path = next.path;
          state.session.name = next.name;
          state.session.fileName = next.fileName;
          state.session.doc.title = next.name;
          state.files = state.files.map((file) =>
            file.path === session.path ? next : file,
          );
        });
        scheduleSave();
      } catch (error) {
        get().showToast(error instanceof Error ? error.message : 'Could not rename this file.', 'error');
        set((state) => {
          if (state.session) state.session.doc.title = previous;
        });
      }
    },

    undo() {
      const state = get();
      if (!state.session || state.past.length === 0) return;
      const previous = state.past[state.past.length - 1];
      const current = structuredClone(state.session.doc);
      set((draft) => {
        if (!draft.session) return;
        const title = draft.session.doc.title;
        const restored = structuredClone(previous);
        restored.title = title;
        draft.session.doc = restored;
        draft.past.pop();
        draft.future.push(current);
        touch(draft.session);
      });
      resetHistory();
      scheduleSave();
    },

    redo() {
      const state = get();
      if (!state.session || state.future.length === 0) return;
      const next = state.future[state.future.length - 1];
      const current = structuredClone(state.session.doc);
      set((draft) => {
        if (!draft.session) return;
        const title = draft.session.doc.title;
        const restored = structuredClone(next);
        restored.title = title;
        draft.session.doc = restored;
        draft.future.pop();
        draft.past.push(current);
        touch(draft.session);
      });
      resetHistory();
      scheduleSave();
    },

    async saveNow() {
      clearSaveTimer();
      const session = get().session;
      if (!session) return;
      if (!session.path) {
        if (session.saveState !== 'external') {
          set((state) => {
            if (state.session) state.session.saveState = 'external';
          });
        }
        return;
      }
      if (!session.dirty && session.saveState !== 'dirty') return;
      const path = session.path;
      const docId = session.doc.id;
      const rev = session.rev;
      const contents = serializeDocument(session.doc);
      set((state) => {
        if (state.session) state.session.saveState = 'saving';
      });
      try {
        await host.writeProject(path, contents);
        set((state) => {
          if (!state.session || state.session.doc.id !== docId) return;
          const stillDirty = state.session.rev !== rev;
          state.session.savedAt = Date.now();
          state.session.dirty = stillDirty;
          state.session.saveState = stillDirty ? 'dirty' : 'clean';
          state.session.error = null;
        });
        if (get().session?.dirty) scheduleSave();
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Could not save this file.';
        set((state) => {
          if (!state.session) return;
          state.session.saveState = 'error';
          state.session.error = message;
        });
        get().showToast(message, 'error');
      }
    },

    showToast(message, tone = 'default', actionLabel, onAction) {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      set((state) => {
        state.toast = { id, message, tone, actionLabel, onAction };
      });
      window.setTimeout(() => {
        if (useAppStore.getState().toast?.id === id) {
          set((state) => {
            state.toast = null;
          });
        }
      }, tone === 'error' ? 6000 : 4200);
    },

    dismissToast() {
      set((state) => {
        state.toast = null;
      });
    },

    setDropActive(value) {
      set((state) => {
        state.dropActive = value;
      });
    },

    setExamMode(value) {
      set((state) => {
        if (value && state.session?.kind !== 'doc') return;
        state.examMode = value;
      });
    },
  })),
);

export { applyAppearance };

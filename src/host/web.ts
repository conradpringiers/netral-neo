import type { ProjectKind } from '../model/types';
import { baseName, downloadBlob, downloadBytes, fileExtensionOf, sanitizeTitle } from '../lib/utils';
import { base64ToBytes, createZip } from '../lib/zip';
import { createDocument } from '../model/factory';
import { templateById } from '../model/templates';
import { serializeDocument } from '../model/parse';
import type {
  AppSettings,
  DroppedItem,
  FileEntry,
  Host,
  VaultInfo,
} from './types';

type AnyHandle = any;

const DB_NAME = 'netral-neo';
const DB_STORE = 'handles';
const VAULT_KEY = 'vault';
const SETTINGS_KEY = 'netral.settings';
const MAX_BYTES = 32 * 1024 * 1024;

const KIND_BY_EXT: Record<string, ProjectKind> = {
  netdeck: 'deck',
  netblock: 'block',
  netdoc: 'doc',
};

const IMAGE_EXTS = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif'];

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  try {
    const db = await openDb();
    return await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const request = tx.objectStore(DB_STORE).get(key);
      request.onsuccess = () => resolve(request.result as T | undefined);
      request.onerror = () => reject(request.error);
    });
  } catch {
    return undefined;
  }
}

async function idbSet(key: string, value: unknown): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // The handle simply won't survive a reload.
  }
}

async function idbDelete(key: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

let cachedHandle: AnyHandle | null = null;

async function loadHandle(): Promise<AnyHandle | null> {
  if (cachedHandle) return cachedHandle;
  const stored = await idbGet<AnyHandle>(VAULT_KEY);
  cachedHandle = stored ?? null;
  return cachedHandle;
}

async function hasPermission(handle: AnyHandle, request: boolean): Promise<boolean> {
  if (!handle?.queryPermission) return false;
  const options = { mode: 'readwrite' as const };
  let state: PermissionState = await handle.queryPermission(options);
  if (state === 'granted') return true;
  if (!request) return false;
  state = await handle.requestPermission(options);
  return state === 'granted';
}

async function requireVault(): Promise<AnyHandle> {
  const handle = await loadHandle();
  if (!handle) throw new Error('No vault folder is connected.');
  if (!(await hasPermission(handle, false))) {
    throw new Error('Netral needs permission to use this folder again.');
  }
  return handle;
}

async function resolveDirectory(root: AnyHandle, segments: string[], create = false): Promise<AnyHandle> {
  let dir = root;
  for (const segment of segments) {
    dir = await dir.getDirectoryHandle(segment, { create });
  }
  return dir;
}

async function resolveFileHandle(
  root: AnyHandle,
  path: string,
  create = false,
): Promise<{ dir: AnyHandle; file: AnyHandle; fileName: string }> {
  const segments = path.split('/').filter(Boolean);
  const fileName = segments.pop();
  if (!fileName) throw new Error('Invalid path.');
  const dir = await resolveDirectory(root, segments, create);
  const file = await dir.getFileHandle(fileName, { create });
  return { dir, file, fileName };
}

function entryFrom(path: string, fileName: string, file: File, kind: ProjectKind): FileEntry {
  return {
    path,
    relPath: path,
    name: baseName(fileName),
    fileName,
    kind,
    modified: file.lastModified,
    created: file.lastModified,
    size: file.size,
  };
}

async function fileExists(dir: AnyHandle, name: string): Promise<boolean> {
  try {
    await dir.getFileHandle(name);
    return true;
  } catch {
    return false;
  }
}

async function uniqueName(dir: AnyHandle, stem: string, ext: string): Promise<string> {
  let candidate = `${stem}.${ext}`;
  let index = 2;
  while (await fileExists(dir, candidate)) {
    candidate = `${stem} ${index}.${ext}`;
    index += 1;
  }
  return candidate;
}

async function collectFiles(dir: AnyHandle, prefix: string, out: FileEntry[], depth = 0): Promise<void> {
  if (depth > 6) return;
  for await (const [name, handle] of dir.entries() as AsyncIterable<[string, AnyHandle]>) {
    if (name.startsWith('.')) continue;
    if (handle.kind === 'file') {
      const kind = KIND_BY_EXT[fileExtensionOf(name)];
      if (!kind) continue;
      const file: File = await handle.getFile();
      out.push(entryFrom(`${prefix}${name}`, name, file, kind));
    } else if (handle.kind === 'directory') {
      await collectFiles(handle, `${prefix}${name}/`, out, depth + 1);
    }
  }
}

function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.style.position = 'fixed';
    input.style.opacity = '0';
    input.style.pointerEvents = 'none';
    document.body.appendChild(input);
    const cleanup = () => {
      input.remove();
      resolve(input.files?.[0] ?? null);
    };
    input.addEventListener('change', cleanup, { once: true });
    input.addEventListener('cancel', cleanup, { once: true });
    input.click();
  });
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Could not read that file.'));
    reader.readAsDataURL(file);
  });
}

function readSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { appearance?: string };
      if (parsed.appearance === 'dark' || parsed.appearance === 'system') {
        return { appearance: parsed.appearance };
      }
    }
  } catch {
    // ignore
  }
  return { appearance: 'light' };
}

export function createBrowserHost(): Host {
  const forceDemo = new URLSearchParams(window.location.search).get('demo') === '1';
  const demo =
    forceDemo ||
    typeof (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker !== 'function';
  if (demo) return createDemoHost();

  const picker = () =>
    (window as unknown as { showDirectoryPicker: (options?: unknown) => Promise<AnyHandle> })
      .showDirectoryPicker;

  return {
    id: 'web',
    isDesktop: false,
    demo: false,

    async chooseVault(): Promise<VaultInfo | null> {
      try {
        const handle = await picker()({ id: 'netral-vault', mode: 'readwrite' });
        cachedHandle = handle;
        await idbSet(VAULT_KEY, handle);
        return { name: handle.name as string, path: handle.name as string };
      } catch (error) {
        if ((error as DOMException)?.name === 'AbortError') return null;
        throw new Error(
          'This browser could not open a folder. Try Chrome or Edge, or use the desktop app.',
        );
      }
    },

    async getVault(): Promise<VaultInfo | null> {
      const handle = await loadHandle();
      if (!handle) return null;
      if (!(await hasPermission(handle, false))) return null;
      return { name: handle.name as string, path: handle.name as string };
    },

    async hasStoredVault() {
      return Boolean(await loadHandle());
    },

    async reconnectVault() {
      const handle = await loadHandle();
      if (!handle) return null;
      if (!(await hasPermission(handle, true))) return null;
      return { name: handle.name as string, path: handle.name as string };
    },

    async forgetVault() {
      cachedHandle = null;
      await idbDelete(VAULT_KEY);
    },

    async listFiles() {
      const root = await requireVault();
      const files: FileEntry[] = [];
      await collectFiles(root, '', files);
      return files.sort((a, b) => b.modified - a.modified);
    },

    async readProject(path) {
      const root = await requireVault();
      const { file } = await resolveFileHandle(root, path);
      const handle = await file.getFile();
      if (handle.size > MAX_BYTES) throw new Error('This file is too large to open.');
      return handle.text();
    },

    async writeProject(path, contents) {
      const root = await requireVault();
      const { file, fileName } = await resolveFileHandle(root, path, true);
      const writable = await file.createWritable();
      await writable.write(contents);
      await writable.close();
      const saved = await file.getFile();
      const kind = KIND_BY_EXT[fileExtensionOf(fileName)];
      if (!kind) throw new Error('Unsupported file type.');
      return entryFrom(path, fileName, saved, kind);
    },

    async createProject(name, kind, contents) {
      const root = await requireVault();
      const ext = kind === 'deck' ? 'netdeck' : kind === 'block' ? 'netblock' : 'netdoc';
      const fileName = await uniqueName(root, sanitizeTitle(name), ext);
      const file = await root.getFileHandle(fileName, { create: true });
      const writable = await file.createWritable();
      await writable.write(contents);
      await writable.close();
      const saved = await file.getFile();
      return entryFrom(fileName, fileName, saved, kind);
    },

    async renameProject(path, newName) {
      const root = await requireVault();
      const segments = path.split('/').filter(Boolean);
      const oldName = segments.pop();
      if (!oldName) throw new Error('Invalid path.');
      const dir = await resolveDirectory(root, segments);
      const ext = fileExtensionOf(oldName);
      const fileName = await uniqueName(dir, sanitizeTitle(newName), ext);
      if (fileName === oldName) {
        const handle = await dir.getFileHandle(oldName);
        const file = await handle.getFile();
        return entryFrom(path, oldName, file, KIND_BY_EXT[ext] ?? 'doc');
      }
      const oldHandle = await dir.getFileHandle(oldName);
      const contents = await (await oldHandle.getFile()).text();
      const nextHandle = await dir.getFileHandle(fileName, { create: true });
      const writable = await nextHandle.createWritable();
      await writable.write(contents);
      await writable.close();
      await dir.removeEntry(oldName);
      const saved = await nextHandle.getFile();
      const nextPath = [...segments, fileName].join('/');
      return entryFrom(nextPath, fileName, saved, KIND_BY_EXT[ext] ?? 'doc');
    },

    async deleteProject(path) {
      const root = await requireVault();
      const { dir, file, fileName } = await resolveFileHandle(root, path);
      const contents = await (await file.getFile()).text();
      const marker = await resolveDirectory(root, ['.netral', 'trash'], true);
      const trashed = await marker.getFileHandle(`${Date.now()}-${fileName}`, { create: true });
      const writable = await trashed.createWritable();
      await writable.write(contents);
      await writable.close();
      await dir.removeEntry(fileName);
    },

    async pickProjectFile() {
      const file = await pickFile('.netdeck,.netblock,.netdoc');
      if (!file) return null;
      return { name: file.name, path: null, contents: await file.text() };
    },

    async pickImage() {
      const file = await pickFile('image/*');
      if (!file) return null;
      if (file.size > MAX_BYTES) throw new Error('This image is too large (32 MB max).');
      return { name: file.name, dataUrl: await fileToDataUrl(file) };
    },

    async readDroppedFile(file: File): Promise<DroppedItem> {
      const ext = fileExtensionOf(file.name);
      if (KIND_BY_EXT[ext]) {
        return {
          kind: 'project',
          file: { name: file.name, path: null, contents: await file.text() },
        };
      }
      if (file.type.startsWith('image/') || IMAGE_EXTS.includes(ext)) {
        if (file.size > MAX_BYTES) throw new Error('This image is too large (32 MB max).');
        return { kind: 'image', name: file.name, dataUrl: await fileToDataUrl(file) };
      }
      return { kind: 'unsupported', name: file.name };
    },

    async saveExport(defaultName, contents) {
      downloadBlob(defaultName, contents, 'text/html');
      return { path: null, downloaded: true };
    },

    async exportBundle(bundle) {
      const entries = bundle.files.map((file) => ({
        path: file.path,
        data:
          file.encoding === 'base64'
            ? base64ToBytes(file.contents)
            : new TextEncoder().encode(file.contents),
      }));
      downloadBytes(`${bundle.name}.zip`, createZip(entries), 'application/zip');
      return { path: null, downloaded: true };
    },

    async openExternal(url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    },

    async openPath() {
      throw new Error('Opening a local file is only available in the desktop app.');
    },

    async revealPath() {
      throw new Error('Revealing a folder is only available in the desktop app.');
    },

    async getSettings() {
      return readSettings();
    },

    async setAppearance(value) {
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify({ appearance: value }));
      } catch {
        // ignore
      }
    },
  };
}

function createDemoHost(): Host {
  const entries = new Map<string, { contents: string; modified: number }>();
  const seed = (name: string, kind: ProjectKind, templateId: string) => {
    const doc = templateById(templateId)?.build(name) ?? createDocument(kind, name);
    const ext = kind === 'deck' ? 'netdeck' : kind === 'block' ? 'netblock' : 'netdoc';
    entries.set(`${name}.${ext}`, {
      contents: serializeDocument(doc),
      modified: Date.now() - entries.size * 60000,
    });
  };
  seed('Welcome to Netral', 'doc', 'doc-notes');
  seed('A tiny deck', 'deck', 'deck-pitch');
  seed('A small website', 'block', 'block-landing');

  const list = (): FileEntry[] =>
    [...entries.entries()]
      .map(([fileName, value]) => {
        const ext = fileExtensionOf(fileName);
        return {
          path: fileName,
          relPath: fileName,
          name: baseName(fileName),
          fileName,
          kind: KIND_BY_EXT[ext] ?? 'doc',
          modified: value.modified,
          created: value.modified,
          size: value.contents.length,
        } satisfies FileEntry;
      })
      .sort((a, b) => b.modified - a.modified);

  const find = (path: string) => {
    const entry = entries.get(path);
    if (!entry) throw new Error('File not found.');
    return entry;
  };

  return {
    id: 'web',
    isDesktop: false,
    demo: true,

    async chooseVault() {
      return { name: 'Demo vault', path: 'In memory' };
    },
    async getVault() {
      return { name: 'Demo vault', path: 'In memory' };
    },
    async hasStoredVault() {
      return true;
    },
    async reconnectVault() {
      return { name: 'Demo vault', path: 'In memory' };
    },
    async forgetVault() {
      // nothing to forget
    },
    async listFiles() {
      return list();
    },
    async readProject(path) {
      return find(path).contents;
    },
    async writeProject(path, contents) {
      const entry = find(path);
      entries.set(path, { contents, modified: Date.now() });
      const fileName = path.split('/').pop() ?? path;
      return {
        path,
        relPath: path,
        name: baseName(fileName),
        fileName,
        kind: KIND_BY_EXT[fileExtensionOf(fileName)] ?? 'doc',
        modified: entries.get(path)!.modified,
        created: entry.modified,
        size: contents.length,
      };
    },
    async createProject(name, kind, contents) {
      const ext = kind === 'deck' ? 'netdeck' : kind === 'block' ? 'netblock' : 'netdoc';
      let stem = sanitizeTitle(name);
      let fileName = `${stem}.${ext}`;
      let index = 2;
      while (entries.has(fileName)) {
        fileName = `${stem} ${index}.${ext}`;
        index += 1;
      }
      entries.set(fileName, { contents, modified: Date.now() });
      const now = Date.now();
      return {
        path: fileName,
        relPath: fileName,
        name: baseName(fileName),
        fileName,
        kind,
        modified: now,
        created: now,
        size: contents.length,
      };
    },
    async renameProject(path, newName) {
      const entry = find(path);
      const ext = fileExtensionOf(path);
      const dir = path.includes('/') ? path.slice(0, path.lastIndexOf('/') + 1) : '';
      let stem = sanitizeTitle(newName);
      let fileName = `${stem}.${ext}`;
      let index = 2;
      while (entries.has(`${dir}${fileName}`)) {
        fileName = `${stem} ${index}.${ext}`;
        index += 1;
      }
      entries.delete(path);
      const nextPath = `${dir}${fileName}`;
      entries.set(nextPath, { ...entry, modified: Date.now() });
      return {
        path: nextPath,
        relPath: nextPath,
        name: baseName(fileName),
        fileName,
        kind: KIND_BY_EXT[ext] ?? 'doc',
        modified: Date.now(),
        created: entry.modified,
        size: entry.contents.length,
      };
    },
    async deleteProject(path) {
      entries.delete(path);
    },
    async pickProjectFile() {
      const file = await pickFile('.netdeck,.netblock,.netdoc');
      if (!file) return null;
      return { name: file.name, path: null, contents: await file.text() };
    },
    async pickImage() {
      const file = await pickFile('image/*');
      if (!file) return null;
      return { name: file.name, dataUrl: await fileToDataUrl(file) };
    },
    async readDroppedFile(file: File): Promise<DroppedItem> {
      const ext = fileExtensionOf(file.name);
      if (KIND_BY_EXT[ext]) {
        return {
          kind: 'project',
          file: { name: file.name, path: null, contents: await file.text() },
        };
      }
      if (file.type.startsWith('image/') || IMAGE_EXTS.includes(ext)) {
        return { kind: 'image', name: file.name, dataUrl: await fileToDataUrl(file) };
      }
      return { kind: 'unsupported', name: file.name };
    },
    async saveExport(defaultName, contents) {
      downloadBlob(defaultName, contents, 'text/html');
      return { path: null, downloaded: true };
    },
    async exportBundle(bundle) {
      const entries = bundle.files.map((file) => ({
        path: file.path,
        data:
          file.encoding === 'base64'
            ? base64ToBytes(file.contents)
            : new TextEncoder().encode(file.contents),
      }));
      downloadBytes(`${bundle.name}.zip`, createZip(entries), 'application/zip');
      return { path: null, downloaded: true };
    },
    async openExternal(url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    },
    async openPath() {
      throw new Error('Opening a local file is only available in the desktop app.');
    },
    async revealPath() {
      throw new Error('Revealing a folder is only available in the desktop app.');
    },
    async getSettings() {
      return readSettings();
    },
    async setAppearance(value) {
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify({ appearance: value }));
      } catch {
        // ignore
      }
    },
  };
}

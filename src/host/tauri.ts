import { invoke } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { open as openDialog, save as saveDialog } from '@tauri-apps/plugin-dialog';
import { openUrl, revealItemInDir } from '@tauri-apps/plugin-opener';
import type { ProjectKind } from '../model/types';
import { fileExtensionOf } from '../lib/utils';
import type {
  AppSettings,
  ExternalFile,
  FileEntry,
  Host,
  VaultInfo,
} from './types';

async function call<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(command, args);
  } catch (error) {
    if (typeof error === 'string') throw new Error(error);
    if (error && typeof error === 'object' && 'message' in error) {
      throw new Error(String((error as { message: unknown }).message));
    }
    throw new Error('Something went wrong while talking to the vault.');
  }
}

const PROJECT_FILTER = {
  name: 'Netral project',
  extensions: ['netdeck', 'netblock', 'netdoc'],
};

const IMAGE_FILTER = {
  name: 'Image',
  extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif'],
};

const KIND_BY_EXT: Record<string, ProjectKind> = {
  netdeck: 'deck',
  netblock: 'block',
  netdoc: 'doc',
};

export function createTauriHost(): Host {
  return {
    id: 'tauri',
    isDesktop: true,
    demo: false,

    async chooseVault() {
      const picked = await openDialog({
        directory: true,
        multiple: false,
        title: 'Choose a folder for your Netral vault',
      });
      if (!picked || Array.isArray(picked)) return null;
      return call<VaultInfo>('set_vault', { path: picked });
    },

    async getVault() {
      return call<VaultInfo | null>('get_vault');
    },

    async hasStoredVault() {
      return false;
    },

    async reconnectVault() {
      return call<VaultInfo | null>('get_vault');
    },

    async forgetVault() {
      await call<void>('forget_vault');
    },

    async listFiles() {
      return call<FileEntry[]>('list_files');
    },

    async readProject(path) {
      return call<string>('read_project', { path });
    },

    async writeProject(path, contents) {
      return call<FileEntry>('write_project', { path, contents });
    },

    async createProject(name, kind, contents) {
      return call<FileEntry>('create_project', { name, kind, contents });
    },

    async renameProject(path, newName) {
      return call<FileEntry>('rename_project', { path, newName });
    },

    async deleteProject(path) {
      await call<void>('delete_project', { path });
    },

    async pickProjectFile(): Promise<ExternalFile | null> {
      const picked = await openDialog({
        multiple: false,
        title: 'Open a Netral project',
        filters: [PROJECT_FILTER],
      });
      if (!picked || Array.isArray(picked)) return null;
      return call<ExternalFile>('read_external_text', { path: picked });
    },

    async pickImage() {
      const picked = await openDialog({
        multiple: false,
        title: 'Choose an image',
        filters: [IMAGE_FILTER],
      });
      if (!picked || Array.isArray(picked)) return null;
      const dataUrl = await call<string>('read_image_data_url', { path: picked });
      const name = picked.split(/[\\/]/).pop() ?? 'image';
      return { name, dataUrl };
    },

    async readDroppedFile() {
      throw new Error('Dropped files are read through the desktop drop channel.');
    },

    async saveExport(defaultName, contents, extension, filterName) {
      const target = await saveDialog({
        title: 'Export from Netral',
        defaultPath: defaultName,
        filters: [{ name: filterName, extensions: [extension] }],
      });
      if (!target) return null;
      await call<void>('write_export', { path: target, contents });
      return { path: target, downloaded: false };
    },

    async exportBundle(bundle) {
      const picked = await openDialog({
        directory: true,
        multiple: false,
        title: 'Choose where to save the exported site',
      });
      if (!picked || Array.isArray(picked)) return null;
      const path = await call<string>('write_export_bundle', {
        parent: picked,
        name: bundle.name,
        files: bundle.files,
      });
      return { path, downloaded: false };
    },

    async openExternal(url) {
      await openUrl(url);
    },

    async openPath(path) {
      await call<void>('open_path', { path });
    },

    async revealPath(path) {
      await revealItemInDir(path);
    },

    async getSettings() {
      const raw = await call<{ appearance?: string }>('get_settings');
      const appearance =
        raw.appearance === 'dark' || raw.appearance === 'system' ? raw.appearance : 'light';
      return { appearance } satisfies AppSettings;
    },

    async setAppearance(value) {
      await call<void>('set_appearance', { value });
    },
  };
}

/** Convert a dropped path into something the app can act on. */
export async function readTauriDroppedPath(path: string) {
  const ext = fileExtensionOf(path);
  if (KIND_BY_EXT[ext]) {
    const file = await call<ExternalFile>('read_external_text', { path });
    return { kind: 'project' as const, file };
  }
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif'].includes(ext)) {
    const dataUrl = await call<string>('read_image_data_url', { path });
    return {
      kind: 'image' as const,
      name: path.split(/[\\/]/).pop() ?? 'image',
      dataUrl,
    };
  }
  return { kind: 'unsupported' as const, name: path.split(/[\\/]/).pop() ?? path };
}

export async function onTauriCloseRequest(handler: () => Promise<void>): Promise<() => void> {
  const win = getCurrentWindow();
  let closing = false;
  return win.onCloseRequested(async (event) => {
    if (closing) return;
    event.preventDefault();
    closing = true;
    try {
      await handler();
    } finally {
      await win.destroy();
    }
  });
}

export const windowControls = {
  minimize: () => getCurrentWindow().minimize(),
  toggleMaximize: () => getCurrentWindow().toggleMaximize(),
  close: () => getCurrentWindow().close(),
  isMaximized: () => getCurrentWindow().isMaximized(),
  onResized: (callback: () => void) => getCurrentWindow().onResized(callback),
  startResize:
    (direction: 'North' | 'South' | 'East' | 'West' | 'NorthEast' | 'NorthWest' | 'SouthEast' | 'SouthWest') =>
    () =>
      getCurrentWindow().startResizeDragging(direction),
};

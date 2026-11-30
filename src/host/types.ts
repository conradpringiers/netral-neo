import type { ProjectKind } from '../model/types';
import type { ExportBundle } from '../exporter/types';

export interface VaultInfo {
  name: string;
  path: string;
}

export interface FileEntry {
  path: string;
  relPath: string;
  name: string;
  fileName: string;
  kind: ProjectKind;
  modified: number;
  created: number;
  size: number;
}

export interface ExternalFile {
  name: string;
  path: string | null;
  contents: string;
}

export type DroppedItem =
  | { kind: 'project'; file: ExternalFile }
  | { kind: 'image'; name: string; dataUrl: string }
  | { kind: 'unsupported'; name: string };

export interface ExportOutcome {
  path: string | null;
  downloaded: boolean;
}

export interface AppSettings {
  appearance: 'light' | 'dark' | 'system';
}

export interface Host {
  id: 'tauri' | 'web';
  isDesktop: boolean;
  demo: boolean;
  chooseVault(): Promise<VaultInfo | null>;
  getVault(): Promise<VaultInfo | null>;
  hasStoredVault(): Promise<boolean>;
  reconnectVault(): Promise<VaultInfo | null>;
  forgetVault(): Promise<void>;
  listFiles(): Promise<FileEntry[]>;
  readProject(path: string): Promise<string>;
  writeProject(path: string, contents: string): Promise<FileEntry>;
  createProject(name: string, kind: ProjectKind, contents: string): Promise<FileEntry>;
  renameProject(path: string, newName: string): Promise<FileEntry>;
  deleteProject(path: string): Promise<void>;
  pickProjectFile(): Promise<ExternalFile | null>;
  pickImage(): Promise<{ name: string; dataUrl: string } | null>;
  readDroppedFile(file: File): Promise<DroppedItem>;
  saveExport(
    defaultName: string,
    contents: string,
    extension: string,
    filterName: string,
  ): Promise<ExportOutcome | null>;
  exportBundle(bundle: ExportBundle): Promise<ExportOutcome | null>;
  openExternal(url: string): Promise<void>;
  openPath(path: string): Promise<void>;
  revealPath(path: string): Promise<void>;
  getSettings(): Promise<AppSettings>;
  setAppearance(value: AppSettings['appearance']): Promise<void>;
}

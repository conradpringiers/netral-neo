import type { Host } from './types';
import { createTauriHost } from './tauri';
import { createBrowserHost } from './web';

const isTauri =
  typeof window !== 'undefined' &&
  ('__TAURI_INTERNALS__' in window || '__TAURI__' in window);

export const host: Host = isTauri ? createTauriHost() : createBrowserHost();

export * from './types';
export { readTauriDroppedPath, onTauriCloseRequest, windowControls } from './tauri';

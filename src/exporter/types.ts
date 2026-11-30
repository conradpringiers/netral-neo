export interface ExportFile {
  /** Relative path inside the exported folder, using forward slashes. */
  path: string;
  /** UTF-8 text, or base64 when encoding is "base64". */
  contents: string;
  encoding: 'utf8' | 'base64';
}

export interface ExportBundle {
  /** Base name for the folder or zip. */
  name: string;
  files: ExportFile[];
}

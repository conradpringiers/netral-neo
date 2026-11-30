export function uid(prefix = ''): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}${Date.now().toString(36).slice(-4)}${rand}`;
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

const ENTITIES: Record<string, string> = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
};

export function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;|&amp;|&lt;|&gt;|&quot;|&#39;/g, (m) => ENTITIES[m] ?? m)
    .replace(/\s+/g, ' ')
    .trim();
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Client-side mirror of the Rust vault filename sanitizer. */
export function sanitizeTitle(input: string): string {
  const plain = stripHtml(input).replace(/[\u0000-\u001f]/g, '');
  const replaced = plain.replace(/[<>:"/\\|?*]/g, '-');
  const collapsed = replaced.replace(/\s+/g, ' ').trim();
  const trimmed = collapsed.replace(/^[.\s-]+|[.\s-]+$/g, '');
  const limited = Array.from(trimmed).slice(0, 80).join('');
  return limited.trim() || 'Untitled';
}

export function isBlankHtml(html: string): boolean {
  return stripHtml(html).length === 0;
}

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

export function relativeTime(timestamp: number, now = Date.now()): string {
  const diff = Math.max(0, now - timestamp);
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return rtf.format(-minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (hours < 24) return rtf.format(-hours, 'hour');
  const days = Math.round(hours / 24);
  if (days < 7) return rtf.format(-days, 'day');
  const date = new Date(timestamp);
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  return date.toLocaleDateString('en', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

export function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleString('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function wordCount(html: string): number {
  const text = stripHtml(html);
  if (!text) return 0;
  return text.split(/\s+/).filter(Boolean).length;
}

export function isMac(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);
}

export function modKey(): string {
  return isMac() ? '⌘' : 'Ctrl';
}

export function focusField(fieldId: string, position: 'start' | 'end' = 'end'): void {
  const escaped =
    typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(fieldId) : fieldId.replace(/"/g, '\\"');
  const element = document.querySelector<HTMLElement>(`[data-field-id="${escaped}"]`);
  if (!element) return;
  element.focus({ preventScroll: false });
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.selectNodeContents(element);
  range.collapse(position === 'start');
  selection.removeAllRanges();
  selection.addRange(range);
}

export function focusFieldSoon(fieldId: string, position: 'start' | 'end' = 'end'): void {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => focusField(fieldId, position));
  });
}

export function scrollIntoViewSoft(elementId: string): void {
  const element = document.getElementById(elementId);
  if (!element) return;
  element.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

export function downloadBlob(filename: string, contents: string | Uint8Array, mime: string): void {
  const blob = new Blob([contents as BlobPart], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadBytes(filename: string, bytes: Uint8Array, mime: string): void {
  downloadBlob(filename, bytes, mime);
}

export function fileExtensionOf(name: string): string {
  const index = name.lastIndexOf('.');
  return index === -1 ? '' : name.slice(index + 1).toLowerCase();
}

export function baseName(name: string): string {
  const index = name.lastIndexOf('.');
  return index === -1 ? name : name.slice(0, index);
}

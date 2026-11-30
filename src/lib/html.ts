import DOMPurify, { type Config } from 'dompurify';

const CONFIG: Config = {
  ALLOWED_TAGS: ['b', 'strong', 'i', 'em', 'u', 's', 'strike', 'code', 'mark', 'a', 'br', 'span'],
  ALLOWED_ATTR: ['href', 'target', 'rel', 'style'],
  ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|tel:|#)/i,
  FORBID_TAGS: ['style', 'script', 'iframe', 'object', 'embed', 'form', 'input'],
  RETURN_TRUSTED_TYPE: false,
};

const cache = new Map<string, string>();
const CACHE_LIMIT = 400;

/** Sanitize rich text before it touches the DOM. Cached because renders are frequent. */
export function sanitizeHtml(html: string): string {
  if (!html) return '';
  const cached = cache.get(html);
  if (cached !== undefined) return cached;
  let clean = DOMPurify.sanitize(html, CONFIG) as string;
  clean = clean
    .replace(/<a (?![^>]*rel=)/gi, '<a rel="noopener noreferrer" ')
    .replace(/<a (?![^>]*target=)/gi, '<a target="_blank" ');
  if (cache.size >= CACHE_LIMIT) {
    const first = cache.keys().next().value;
    if (first !== undefined) cache.delete(first);
  }
  cache.set(html, clean);
  return clean;
}

export function plainToHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>');
}

/** Strip formatting down to the tags Netral understands. Used on paste. */
export function sanitizePastedHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['b', 'strong', 'i', 'em', 'u', 's', 'code', 'mark', 'br', 'p', 'div', 'span'],
    ALLOWED_ATTR: ['style'],
  }) as string;
}

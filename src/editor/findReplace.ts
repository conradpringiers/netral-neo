import type { NetralDoc } from '../model/types';

const TEXT_KEYS = new Set([
  'text',
  'title',
  'subtitle',
  'eyebrow',
  'label',
  'value',
  'author',
  'brand',
  'tagline',
  'action',
  'buttonLabel',
  'primaryLabel',
  'secondaryLabel',
  'question',
  'answer',
  'quote',
  'name',
  'role',
  'blurb',
  'price',
  'period',
  'note',
  'language',
  'code',
  'marker',
  'email',
  'leftTitle',
  'rightTitle',
  'caption',
  'alt',
]);

const TEXT_ARRAY_KEYS = new Set(['header', 'cells']);

type StringHandler = (html: string) => string;

function walk(value: unknown, handler: StringHandler): void {
  if (Array.isArray(value)) {
    for (const entry of value) walk(entry, handler);
    return;
  }
  if (!value || typeof value !== 'object') return;
  const record = value as Record<string, unknown>;
  for (const [key, entry] of Object.entries(record)) {
    if (typeof entry === 'string') {
      if (TEXT_KEYS.has(key)) {
        const next = handler(entry);
        if (next !== entry) record[key] = next;
      }
    } else if (Array.isArray(entry) && TEXT_ARRAY_KEYS.has(key)) {
      const next = entry.map((cell) => (typeof cell === 'string' ? handler(cell) : cell));
      const changed = next.some((cell, index) => cell !== entry[index]);
      if (changed) record[key] = next;
    } else {
      walk(entry, handler);
    }
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildRegExp(query: string, caseSensitive: boolean): RegExp {
  return new RegExp(escapeRegExp(query), caseSensitive ? 'g' : 'gi');
}

/** Replaces only inside text nodes, so tags and attributes are never touched. */
function transformHtml(
  html: string,
  regex: RegExp,
  replacement: string | null,
): { html: string; count: number } {
  const parsed = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  const walker = parsed.createTreeWalker(parsed.body, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);

  let count = 0;
  for (const node of nodes) {
    const source = node.nodeValue ?? '';
    const matches = source.match(regex);
    if (!matches || matches.length === 0) continue;
    count += matches.length;
    if (replacement !== null) {
      node.nodeValue = source.replace(regex, () => replacement);
    }
  }

  return { html: replacement === null ? html : parsed.body.innerHTML, count };
}

export function countMatches(doc: NetralDoc, query: string, caseSensitive: boolean): number {
  const trimmed = query;
  if (!trimmed) return 0;
  const regex = buildRegExp(trimmed, caseSensitive);
  let total = 0;
  walk({ blocks: doc.blocks, slides: doc.slides }, (html) => {
    total += transformHtml(html, regex, null).count;
    return html;
  });
  return total;
}

export function replaceInDocument(
  doc: NetralDoc,
  query: string,
  replacement: string,
  caseSensitive: boolean,
): { doc: NetralDoc; count: number } {
  if (!query) return { doc, count: 0 };
  const regex = buildRegExp(query, caseSensitive);
  const next = structuredClone(doc);
  let count = 0;
  walk({ blocks: next.blocks, slides: next.slides }, (html) => {
    const result = transformHtml(html, regex, replacement);
    count += result.count;
    return result.html;
  });
  return { doc: next, count };
}

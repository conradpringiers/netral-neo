import { uid } from '../lib/utils';
import type { Block } from '../model/types';

export interface BlockMarkdown {
  type: 'heading1' | 'heading2' | 'heading3' | 'bullets' | 'numbers' | 'todo' | 'quote';
  rest: string;
  checked?: boolean;
}

/**
 * Detects Notion-style block shortcuts typed at the very start of a paragraph.
 * Only plain leading text is considered, so formatted content is never rewritten.
 */
export function detectBlockMarkdown(html: string): BlockMarkdown | null {
  if (!html) return null;
  let match = /^(#{1,3})(?:\s|&nbsp;)([\s\S]*)$/.exec(html);
  if (match) {
    const level = Math.min(3, match[1].length) as 1 | 2 | 3;
    return { type: `heading${level}` as BlockMarkdown['type'], rest: match[2] };
  }
  match = /^([-*+])(?:\s|&nbsp;)([\s\S]*)$/.exec(html);
  if (match) return { type: 'bullets', rest: match[2] };
  match = /^(\d+)\.(?:\s|&nbsp;)([\s\S]*)$/.exec(html);
  if (match) return { type: 'numbers', rest: match[2] };
  match = /^(?:&gt;|>)(?:\s|&nbsp;)([\s\S]*)$/.exec(html);
  if (match) return { type: 'quote', rest: match[1] };
  match = /^\[([ xX]?)\](?:\s|&nbsp;)([\s\S]*)$/.exec(html);
  if (match) {
    return {
      type: 'todo',
      rest: match[2],
      checked: match[1].toLowerCase() === 'x',
    };
  }
  return null;
}

export function applyBlockMarkdown(block: Block, markdown: BlockMarkdown): Block {
  switch (markdown.type) {
    case 'heading1':
    case 'heading2':
    case 'heading3':
      return {
        ...block,
        type: 'heading',
        level: Number(markdown.type.slice(-1)) as 1 | 2 | 3,
        text: markdown.rest,
      } as Block;
    case 'bullets':
    case 'numbers':
      return {
        ...block,
        type: markdown.type,
        items: [{ id: uid('i'), text: markdown.rest }],
      } as Block;
    case 'todo':
      return {
        ...block,
        type: 'todo',
        items: [{ id: uid('i'), text: markdown.rest, checked: markdown.checked ?? false }],
      } as Block;
    case 'quote':
      return { ...block, type: 'quote', text: markdown.rest, author: '' } as Block;
    default:
      return block;
  }
}

const INLINE_PATTERNS: Array<{ pattern: RegExp; tag: 'strong' | 'em' | 's' | 'code' }> = [
  { pattern: /(\*\*|__)(?!\s)(.+?)(?<!\s)\1$/, tag: 'strong' },
  { pattern: /~~(?!\s)(.+?)(?<!\s)~~$/, tag: 's' },
  { pattern: /`([^`]+)`$/, tag: 'code' },
  { pattern: /(?<!\*)\*(?!\s)([^*\n]+?)(?<!\s)\*(?!\*)$/, tag: 'em' },
  { pattern: /(?<!_)_(?!\s)([^_\n]+?)(?<!\s)_(?!_)$/, tag: 'em' },
];

/**
 * Turns a just-finished inline pattern (`**bold**`, `~~strike~~`, `` `code` ``…)
 * into real markup. Operates on the text node before the caret and keeps the
 * caret after the new element. Returns true when the DOM changed.
 */
export function applyInlineMarkdown(element: HTMLElement): boolean {
  const selection = window.getSelection();
  if (!selection || !selection.isCollapsed || selection.rangeCount === 0) return false;
  const range = selection.getRangeAt(0);
  if (range.startContainer.nodeType !== Node.TEXT_NODE) return false;
  const textNode = range.startContainer as Text;
  if (range.startOffset !== textNode.length) return false;
  const parent = textNode.parentElement;
  if (!parent || !element.contains(parent)) return false;
  if (parent.closest('strong, em, s, code, a')) return false;

  const before = textNode.textContent?.slice(0, range.startOffset) ?? '';
  if (!before) return false;

  for (const { pattern, tag } of INLINE_PATTERNS) {
    const match = pattern.exec(before);
    if (!match) continue;
    const inner = match[match.length - 1];
    if (!inner || !inner.trim()) continue;

    const start = match.index;
    const end = start + match[0].length;
    const wrapper = document.createElement(tag);
    wrapper.textContent = inner;

    const target = document.createRange();
    target.setStart(textNode, start);
    target.setEnd(textNode, end);
    target.deleteContents();
    target.insertNode(wrapper);

    const after = document.createRange();
    after.setStartAfter(wrapper);
    after.collapse(true);
    selection.removeAllRanges();
    selection.addRange(after);
    return true;
  }
  return false;
}

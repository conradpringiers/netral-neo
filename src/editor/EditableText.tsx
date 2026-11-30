import { createElement, useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { escapeHtml, isBlankHtml } from '../lib/utils';
import { sanitizeHtml } from '../lib/html';
import { applyInlineMarkdown } from './markdown';

export interface EditableTextProps {
  html: string;
  onChange: (html: string) => void;
  fieldId: string;
  as?: keyof React.JSX.IntrinsicElements;
  className?: string;
  placeholder?: string;
  singleLine?: boolean;
  plain?: boolean;
  multiline?: boolean;
  role?: 'primary' | 'secondary';
  ariaLabel?: string;
  onEnter?: () => void;
  onBackspaceEmpty?: () => void;
  onSlash?: (rect: DOMRect) => void;
  onArrow?: (direction: 'up' | 'down') => void;
  onEscape?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
}

function caretRect(element: HTMLElement): DOMRect {
  const selection = window.getSelection();
  if (selection && selection.rangeCount > 0 && selection.isCollapsed) {
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    if (rect.width > 0 || rect.height > 0) return rect;
  }
  return element.getBoundingClientRect();
}

function caretAtEdge(element: HTMLElement, edge: 'top' | 'bottom'): boolean {
  const selection = window.getSelection();
  if (!selection || !selection.isCollapsed || selection.rangeCount === 0) return false;
  const range = selection.getRangeAt(0);
  const rect = range.getBoundingClientRect();
  if (!rect || (rect.width === 0 && rect.height === 0)) return false;
  const box = element.getBoundingClientRect();
  const style = window.getComputedStyle(element);
  const padTop = parseFloat(style.paddingTop) || 0;
  const padBottom = parseFloat(style.paddingBottom) || 0;
  if (edge === 'top') return rect.top - (box.top + padTop) < 6;
  return box.bottom - padBottom - rect.bottom < 6;
}

function placeCaretAtEnd(element: HTMLElement) {
  const range = document.createRange();
  range.selectNodeContents(element);
  range.collapse(false);
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}

export function EditableText({
  html,
  onChange,
  fieldId,
  as = 'div',
  className,
  placeholder,
  singleLine = false,
  plain = false,
  multiline = false,
  ariaLabel,
  onEnter,
  onBackspaceEmpty,
  onSlash,
  onArrow,
  onEscape,
  onFocus,
  onBlur,
}: EditableTextProps) {
  const ref = useRef<HTMLElement>(null);
  const lastEmitted = useRef<string | null>(null);

  const syncEmpty = () => {
    const element = ref.current;
    if (!element) return;
    element.dataset.empty = (element.textContent ?? '').length === 0 ? 'true' : 'false';
  };

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (lastEmitted.current !== null && html === lastEmitted.current) {
      lastEmitted.current = null;
      syncEmpty();
      return;
    }

    const clean = sanitizeHtml(html);
    if (element.innerHTML !== clean) {
      const hadFocus = document.activeElement === element;
      element.innerHTML = clean;
      if (hadFocus) placeCaretAtEnd(element);
    }
    syncEmpty();
  }, [html]);

  const emit = () => {
    const element = ref.current;
    if (!element) return;
    const value = element.innerHTML;
    lastEmitted.current = value;
    syncEmpty();
    onChange(value);
  };

  const handleInput = (event: React.FormEvent<HTMLElement>) => {
    const element = ref.current;
    if (!element) return;
    const native = event.nativeEvent as InputEvent;
    if (!singleLine && !plain && !native.isComposing) {
      applyInlineMarkdown(element);
    }
    emit();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const element = ref.current;
    if (!element || event.nativeEvent.isComposing) return;

    if (event.key === '/' && onSlash && !singleLine) {
      if (isBlankHtml(element.innerHTML)) {
        event.preventDefault();
        onSlash(caretRect(element));
        return;
      }
    }

    if (event.key === 'Enter') {
      if (multiline) {
        event.preventDefault();
        document.execCommand('insertLineBreak');
        emit();
        return;
      }
      if (event.shiftKey && !singleLine) {
        event.preventDefault();
        document.execCommand('insertLineBreak');
        emit();
        return;
      }
      event.preventDefault();
      if (onEnter) onEnter();
      else element.blur();
      return;
    }

    if (event.key === 'Tab' && plain && !event.shiftKey) {
      event.preventDefault();
      document.execCommand('insertText', false, '  ');
      emit();
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      if (onEscape) onEscape();
      else element.blur();
      return;
    }

    if (event.key === 'Backspace' && onBackspaceEmpty) {
      const selection = window.getSelection();
      if (selection?.isCollapsed && isBlankHtml(element.innerHTML)) {
        event.preventDefault();
        onBackspaceEmpty();
        return;
      }
    }

    if (event.key === 'ArrowUp' && onArrow && !singleLine && caretAtEdge(element, 'top')) {
      event.preventDefault();
      onArrow('up');
      return;
    }
    if (event.key === 'ArrowDown' && onArrow && !singleLine && caretAtEdge(element, 'bottom')) {
      event.preventDefault();
      onArrow('down');
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLElement>) => {
    event.preventDefault();
    const text = event.clipboardData.getData('text/plain');
    if (!text) return;
    if (singleLine) {
      document.execCommand('insertText', false, text.replace(/\s*\n+\s*/g, ' '));
    } else {
      document.execCommand('insertHTML', false, text.split(/\r?\n/).map(escapeHtml).join('<br>'));
    }
    emit();
  };

  const handleDrop = (event: React.DragEvent<HTMLElement>) => {
    // Image drops are handled globally; keep HTML out of the document.
    event.preventDefault();
  };

  const handleBlur = () => {
    const element = ref.current;
    if (!element) return;
    const clean = sanitizeHtml(element.innerHTML);
    if (clean !== element.innerHTML) {
      element.innerHTML = clean;
      emit();
    }
    syncEmpty();
    onBlur?.();
  };

  return createElement(as, {
    ref,
    'data-field-id': fieldId,
    'data-netral-field': 'true',
    'data-placeholder': placeholder,
    'data-empty': 'true',
    className: [className, singleLine ? 'nr-singleline' : ''].filter(Boolean).join(' ') || undefined,
    contentEditable: true,
    suppressContentEditableWarning: true,
    spellCheck: true,
    role: 'textbox',
    'aria-multiline': !singleLine,
    'aria-label': ariaLabel ?? placeholder ?? 'Text',
    onInput: handleInput,
    onKeyDown: handleKeyDown,
    onPaste: handlePaste,
    onDrop: handleDrop,
    onBlur: handleBlur,
    onFocus,
  });
}

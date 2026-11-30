import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bold,
  Highlighter,
  Italic,
  Link,
  RemoveFormatting,
  Strikethrough,
  Underline,
} from 'lucide-react';
import { cx } from '../lib/utils';

interface Target {
  rect: DOMRect;
  editable: HTMLElement;
  href: string | null;
}

export function SelectionToolbar() {
  const [target, setTarget] = useState<Target | null>(null);
  const [linkMode, setLinkMode] = useState(false);
  const [linkValue, setLinkValue] = useState('https://');
  const frame = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const update = useCallback(() => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      setTarget(null);
      setLinkMode(false);
      return;
    }
    const node = selection.anchorNode;
    const element = node instanceof Element ? node : node?.parentElement;
    const editable = element?.closest<HTMLElement>('[contenteditable="true"][data-netral-field]');
    if (!editable) {
      setTarget(null);
      return;
    }
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    if (!rect.width && !rect.height) {
      setTarget(null);
      return;
    }
    const anchor = element?.closest('a');
    setTarget({
      rect,
      editable,
      href: anchor?.getAttribute('href') ?? null,
    });
  }, []);

  useEffect(() => {
    const schedule = () => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(update);
    };
    document.addEventListener('selectionchange', schedule);
    window.addEventListener('scroll', schedule, true);
    return () => {
      cancelAnimationFrame(frame.current);
      document.removeEventListener('selectionchange', schedule);
      window.removeEventListener('scroll', schedule, true);
    };
  }, [update]);

  useEffect(() => {
    if (linkMode) inputRef.current?.focus();
  }, [linkMode]);

  const exec = (command: string, value?: string) => {
    if (!target) return;
    document.execCommand('styleWithCSS', false, 'true');
    document.execCommand(command, false, value);
    target.editable.dispatchEvent(new Event('input', { bubbles: true }));
    update();
  };

  const highlight = () => {
    if (!target) return;
    const color =
      getComputedStyle(target.editable).getPropertyValue('--nr-highlight').trim() || '#ffe8a3';
    exec('hiliteColor', color);
  };

  const applyLink = () => {
    if (!target) return;
    const value = linkValue.trim();
    if (!value || value === 'https://') {
      setLinkMode(false);
      return;
    }
    exec('createLink', value);
    setLinkMode(false);
    setLinkValue('https://');
  };

  if (!target) {
    return null;
  }

  const style = {
    left: Math.min(Math.max(target.rect.left + target.rect.width / 2, 150), window.innerWidth - 150),
    top: Math.max(8, target.rect.top - 10),
  };

  return createPortal(
    <div
      className={cx('selection-toolbar', linkMode && 'is-link')}
      style={style}
      onMouseDown={(event) => event.preventDefault()}
    >
      {linkMode ? (
        <form
          className="selection-link"
          onSubmit={(event) => {
            event.preventDefault();
            applyLink();
          }}
        >
          <input
            ref={inputRef}
            value={linkValue}
            onChange={(event) => setLinkValue(event.target.value)}
            placeholder="Paste a link…"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                setLinkMode(false);
              }
            }}
          />
          <button type="submit" className="btn btn-sm btn-primary">
            Add
          </button>
        </form>
      ) : (
        <>
          <button type="button" title="Bold" onClick={() => exec('bold')}>
            <Bold size={14} />
          </button>
          <button type="button" title="Italic" onClick={() => exec('italic')}>
            <Italic size={14} />
          </button>
          <button type="button" title="Underline" onClick={() => exec('underline')}>
            <Underline size={14} />
          </button>
          <button type="button" title="Strikethrough" onClick={() => exec('strikeThrough')}>
            <Strikethrough size={14} />
          </button>
          <span className="selection-sep" />
          <button type="button" title="Highlight" onClick={highlight}>
            <Highlighter size={14} />
          </button>
          <button
            type="button"
            title={target.href ? 'Edit link' : 'Add link'}
            className={target.href ? 'is-on' : undefined}
            onClick={() => {
              setLinkValue(target.href ?? 'https://');
              setLinkMode(true);
            }}
          >
            <Link size={14} />
          </button>
          <button
            type="button"
            title="Clear formatting"
            onClick={() => {
              exec('removeFormat');
              exec('unlink');
            }}
          >
            <RemoveFormatting size={14} />
          </button>
        </>
      )}
    </div>,
    document.body,
  );
}

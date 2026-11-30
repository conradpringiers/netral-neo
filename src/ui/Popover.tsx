import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { clamp, cx } from '../lib/utils';

type Anchor = HTMLElement | DOMRect | null;

export function Popover({
  open,
  anchor,
  onClose,
  children,
  align = 'start',
  side = 'bottom',
  width,
  className,
  avoidFlip = false,
}: {
  open: boolean;
  anchor: Anchor;
  onClose: () => void;
  children: ReactNode;
  align?: 'start' | 'center' | 'end';
  side?: 'bottom' | 'top';
  width?: number;
  className?: string;
  avoidFlip?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
  const [maxHeight, setMaxHeight] = useState<number | null>(null);

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null);
      setMaxHeight(null);
      return;
    }
    const place = () => {
      const element = ref.current;
      if (!element) return;
      const rect = anchor instanceof HTMLElement ? anchor.getBoundingClientRect() : anchor;
      if (!rect) return;
      const w = element.offsetWidth || width || 240;
      const h = element.offsetHeight || 220;
      let left =
        align === 'center'
          ? rect.left + rect.width / 2 - w / 2
          : align === 'end'
            ? rect.right - w
            : rect.left;
      left = clamp(left, 8, window.innerWidth - w - 8);

      const offset = 6;
      const margin = 8;
      const spaceBelow = window.innerHeight - rect.bottom - offset - margin;
      const spaceAbove = rect.top - offset - margin;
      let top = side === 'bottom' ? rect.bottom + offset : rect.top - h - offset;
      let cap: number | null = null;

      if (side === 'bottom' && top + h > window.innerHeight - margin) {
        if (avoidFlip && (spaceBelow >= 180 || spaceBelow >= spaceAbove)) {
          top = rect.bottom + offset;
          cap = Math.max(150, spaceBelow);
        } else {
          top = Math.max(margin, rect.top - h - offset);
        }
      }
      if (top < margin) top = margin;
      setPosition({ left, top });
      setMaxHeight(cap);
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, anchor, align, side, width, avoidFlip]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (ref.current?.contains(target)) return;
      if (anchor instanceof HTMLElement && anchor.contains(target)) return;
      onClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, anchor]);

  if (!open) return null;

  return createPortal(
    <div
      ref={ref}
      className={cx('popover', className)}
      style={
        {
          left: position?.left ?? -9999,
          top: position?.top ?? -9999,
          width,
          '--popover-max': maxHeight ? `${maxHeight}px` : undefined,
        } as CSSProperties
      }
    >
      {children}
    </div>,
    document.body,
  );
}

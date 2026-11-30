import { useLayoutEffect, useMemo, useRef, type ElementType, type ReactNode } from 'react';
import { sanitizeHtml } from '../lib/html';

export function Rich({
  html,
  as,
  className,
}: {
  html: string;
  as?: ElementType;
  className?: string;
}) {
  const Tag = (as ?? 'div') as ElementType;
  const clean = useMemo(() => sanitizeHtml(html), [html]);
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: clean }} />;
}

/**
 * Shrinks its content's font size until it fits the available height.
 * Used for slide bodies so a slide never spills outside its 16:9 frame.
 */
export function AutoFit({
  children,
  className,
  max = 28,
  min = 13,
}: {
  children: ReactNode;
  className?: string;
  max?: number;
  min?: number;
}) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const box = outer.current;
    const content = inner.current;
    if (!box || !content) return;

    let frame = 0;
    const fit = () => {
      let size = max;
      content.style.fontSize = `${size}px`;
      let guard = 0;
      while (content.scrollHeight > box.clientHeight + 1 && size > min && guard < 60) {
        size -= 1;
        content.style.fontSize = `${size}px`;
        guard += 1;
      }
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };

    fit();
    const resize = new ResizeObserver(schedule);
    resize.observe(box);
    const mutation = new MutationObserver(schedule);
    mutation.observe(content, { childList: true, subtree: true, characterData: true });
    if (document.fonts?.ready) {
      document.fonts.ready.then(schedule).catch(() => undefined);
    }
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutation.disconnect();
    };
  }, [max, min]);

  return (
    <div ref={outer} className={className}>
      <div ref={inner} className="nr-fit-inner" style={{ fontSize: max }}>
        {children}
      </div>
    </div>
  );
}

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Puts a 1280×720 slide inside any box and scales it without reflowing it.
 * Used for thumbnails, the deck canvas, presentation mode and print pages.
 */
export function ScaledSlide({
  children,
  fit = 'width',
  className,
  innerClassName,
}: {
  children: ReactNode;
  fit?: 'width' | 'contain';
  className?: string;
  innerClassName?: string;
}) {
  const outer = useRef<HTMLDivElement>(null);
  const [metrics, setMetrics] = useState({ scale: 0, left: 0, top: 0, height: 0 });

  useLayoutEffect(() => {
    const element = outer.current;
    if (!element) return;

    const update = () => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      if (!width) return;
      const scale =
        fit === 'contain' && height > 0
          ? Math.min(width / 1280, height / 720)
          : width / 1280;
      const left = fit === 'contain' ? (width - 1280 * scale) / 2 : 0;
      const top = fit === 'contain' && height > 0 ? (height - 720 * scale) / 2 : 0;
      setMetrics({ scale, left, top, height: 720 * scale });
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [fit]);

  return (
    <div
      ref={outer}
      className={className}
      style={{
        position: 'relative',
        height: fit === 'width' ? (metrics.height || undefined) : '100%',
        overflow: 'hidden',
      }}
    >
      <div
        className={innerClassName}
        style={{
          position: 'absolute',
          left: metrics.left,
          top: metrics.top,
          width: 1280,
          height: 720,
          transform: `scale(${metrics.scale})`,
          transformOrigin: 'top left',
          flex: 'none',
          visibility: metrics.scale ? 'visible' : 'hidden',
        }}
      >
        {children}
      </div>
    </div>
  );
}

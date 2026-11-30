import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft,
  ChevronRight,
  EyeOff,
  LayoutGrid,
  Maximize,
  Minimize,
  X,
} from 'lucide-react';
import type { NetralDoc } from '../model/types';
import { DeckSlide } from '../renderer/DocumentSurface';
import { cx } from '../lib/utils';
import { ScaledSlide } from './ScaledSlide';

export function Present({
  doc,
  startIndex,
  onClose,
}: {
  doc: NetralDoc;
  startIndex: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(startIndex);
  const [uiVisible, setUiVisible] = useState(true);
  const [overview, setOverview] = useState(false);
  const [black, setBlack] = useState(false);
  const [fullscreen, setFullscreen] = useState(Boolean(typeof document !== 'undefined' && document.fullscreenElement));
  const idleTimer = useRef<number | undefined>(undefined);
  const total = doc.slides.length;

  const go = (next: number) => {
    setIndex(Math.max(0, Math.min(total - 1, next)));
  };

  const wake = () => {
    setUiVisible(true);
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setUiVisible(false), 2800);
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => undefined);
    } else {
      void document.documentElement.requestFullscreen?.().catch(() => undefined);
    }
  };

  useEffect(() => {
    const onFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => document.removeEventListener('fullscreenchange', onFullscreen);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      wake();
      if (event.key === 'Escape') {
        event.preventDefault();
        if (overview) setOverview(false);
        else if (black) setBlack(false);
        else onClose();
        return;
      }
      if (event.key.toLowerCase() === 'b') {
        event.preventDefault();
        setBlack((current) => !current);
        return;
      }
      if (event.key.toLowerCase() === 'g') {
        event.preventDefault();
        setOverview((current) => !current);
        return;
      }
      if (event.key.toLowerCase() === 'f') {
        event.preventDefault();
        toggleFullscreen();
        return;
      }
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(event.key)) {
        event.preventDefault();
        if (black) {
          setBlack(false);
          return;
        }
        setIndex((current) => Math.min(total - 1, current + 1));
      } else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(event.key)) {
        event.preventDefault();
        setIndex((current) => Math.max(0, current - 1));
      } else if (event.key === 'Home') {
        setIndex(0);
      } else if (event.key === 'End') {
        setIndex(total - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    wake();
    document.documentElement.requestFullscreen?.().catch(() => undefined);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(idleTimer.current);
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => undefined);
      }
    };
  }, [onClose, total, overview, black]);

  const slide = doc.slides[index];

  return createPortal(
    <div className={cx('present', black && 'is-black')} onMouseMove={wake}>
      <div className="present-stage">
        {slide ? (
          <ScaledSlide fit="contain">
            <DeckSlide
              slide={slide}
              index={index}
              total={total}
              themeId={doc.theme}
            />
          </ScaledSlide>
        ) : null}
      </div>

      {black ? (
        <button
          type="button"
          className="present-black"
          aria-label="Resume presentation"
          onClick={() => {
            setBlack(false);
            wake();
          }}
        />
      ) : null}

      {!black ? (
        <>
          <div className="present-hit present-hit-left" onClick={() => go(index - 1)} aria-hidden="true" />
          <div className="present-hit present-hit-right" onClick={() => go(index + 1)} aria-hidden="true" />
        </>
      ) : null}

      <div className="present-progress">
        <span style={{ width: `${total ? ((index + 1) / total) * 100 : 0}%` }} />
      </div>

      <div
        className={cx('present-ui', uiVisible && !black && 'is-visible')}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="present-btn"
          onClick={() => go(index - 1)}
          aria-label="Previous slide"
          title="Previous (←)"
        >
          <ChevronLeft size={18} />
        </button>
        <span className="present-count">
          {index + 1} <span>/ {total}</span>
        </span>
        <button
          type="button"
          className="present-btn"
          onClick={() => go(index + 1)}
          aria-label="Next slide"
          title="Next (→)"
        >
          <ChevronRight size={18} />
        </button>
        <span className="present-sep" />
        <button
          type="button"
          className={cx('present-btn', overview && 'is-on')}
          onClick={() => setOverview((current) => !current)}
          aria-label="Slide overview"
          title="Overview (G)"
        >
          <LayoutGrid size={17} />
        </button>
        <button
          type="button"
          className={cx('present-btn', black && 'is-on')}
          onClick={() => setBlack((current) => !current)}
          aria-label="Black screen"
          title="Black screen (B)"
        >
          <EyeOff size={17} />
        </button>
        <button
          type="button"
          className="present-btn"
          onClick={toggleFullscreen}
          aria-label="Toggle fullscreen"
          title="Fullscreen (F)"
        >
          {fullscreen ? <Minimize size={17} /> : <Maximize size={17} />}
        </button>
        <span className="present-sep" />
        <button type="button" className="present-btn" onClick={onClose} aria-label="Exit presentation" title="Exit (Esc)">
          <X size={17} />
        </button>
      </div>

      {overview ? (
        <div className="present-overview" onClick={(event) => event.stopPropagation()}>
          <div className="present-overview-head">
            <span>All slides</span>
            <span className="present-overview-count">{total}</span>
            <div className="toolbar-spacer" />
            <button
              type="button"
              className="present-btn"
              onClick={() => setOverview(false)}
              aria-label="Close overview"
            >
              <X size={16} />
            </button>
          </div>
          <div className="present-overview-grid">
            {doc.slides.map((entry, slideIndex) => (
              <button
                type="button"
                key={entry.id}
                className={cx('present-thumb', slideIndex === index && 'is-active')}
                onClick={() => {
                  setIndex(slideIndex);
                  setOverview(false);
                }}
              >
                <span className="present-thumb-frame">
                  <ScaledSlide fit="width">
                    <DeckSlide
                      slide={entry}
                      index={slideIndex}
                      total={total}
                      themeId={doc.theme}
                    />
                  </ScaledSlide>
                </span>
                <span className="present-thumb-number">{slideIndex + 1}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>,
    document.body,
  );
}

import { Image as ImageIcon, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { memo, useRef, useState } from 'react';
import { cx, focusFieldSoon } from '../lib/utils';
import { host } from '../host';
import { slideLabel } from '../model/factory';
import { moveItem } from '../model/parse';
import type { NetralDoc, Slide } from '../model/types';
import { DeckSlide } from '../renderer/DocumentSurface';
import { useAppStore } from '../state/store';
import { EditableText } from './EditableText';
import { BlockEditor } from './BlockEditor';
import { EditorFrame } from './EditorFrame';
import { firstFieldOfBlocks } from './fields';
import { Present } from './Present';
import { ScaledSlide } from './ScaledSlide';
import { StartChooser } from './StartChooser';
import { Popover } from '../ui/Popover';

const SlideThumb = memo(function SlideThumb({
  slide,
  index,
  total,
  themeId,
}: {
  slide: Slide;
  index: number;
  total: number;
  themeId: string;
}) {
  return (
    <ScaledSlide fit="width" className="rail-thumb-frame">
      <DeckSlide slide={slide} index={index} total={total} themeId={themeId} />
    </ScaledSlide>
  );
});

export function DeckEditor() {
  const session = useAppStore((state) => state.session);
  const activeId = useAppStore((state) => state.activeSlideId);
  const [presenting, setPresenting] = useState(false);
  const [bgAnchor, setBgAnchor] = useState<HTMLElement | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const dragId = useRef<string | null>(null);

  if (!session || session.kind !== 'deck') return null;

  const doc = session.doc;
  const slides = doc.slides;
  const active = slides.find((slide) => slide.id === activeId) ?? slides[0];
  const index = Math.max(0, slides.findIndex((slide) => slide.id === active?.id));
  const store = useAppStore.getState();
  const background = active?.background ?? null;

  const chooseBackground = async () => {
    if (!active) return;
    try {
      const image = await host.pickImage();
      if (!image) return;
      store.patchSlide(active.id, {
        background: {
          image: { src: image.dataUrl, alt: image.name },
          overlay: background?.overlay ?? 0.62,
        },
      });
    } catch (error) {
      store.showToast(
        error instanceof Error ? error.message : 'Could not add that image.',
        'error',
      );
    }
  };

  const setOverlay = (value: number) => {
    if (!active || !background) return;
    store.patchSlide(active.id, {
      background: { ...background, overlay: Math.min(0.95, Math.max(0, value)) },
    });
  };

  const updateBlocks = (blocks: NetralDoc['blocks']) => {
    if (!active) return;
    store.updateDoc(
      (draft) => {
        const slide = draft.slides.find((entry) => entry.id === active.id);
        if (slide) slide.blocks = blocks;
      },
      { coalesce: `deck:${active.id}` },
    );
  };

  const reorder = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    store.updateDoc((draft) => {
      const from = draft.slides.findIndex((slide) => slide.id === fromId);
      const to = draft.slides.findIndex((slide) => slide.id === toId);
      if (from === -1 || to === -1) return;
      draft.slides = moveItem(draft.slides, from, to);
    });
  };

  const rail = (
    <>
      <div className="rail-head">
        <span className="rail-title">Slides</span>
        <span className="rail-count">{slides.length}</span>
      </div>
      <div className="rail-scroll deck-rail">
        {slides.map((slide, slideIndex) => (
          <div
            key={slide.id}
            className={cx(
              'deck-rail-item',
              slide.id === active?.id && 'is-active',
              dropTarget === slide.id && 'is-drop',
            )}
            draggable
            onDragStart={(event) => {
              dragId.current = slide.id;
              event.dataTransfer.effectAllowed = 'move';
              try {
                event.dataTransfer.setData('text/plain', slide.id);
              } catch {
                // ignore
              }
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setDropTarget(slide.id);
            }}
            onDragLeave={() => setDropTarget((current) => (current === slide.id ? null : current))}
            onDrop={(event) => {
              event.preventDefault();
              if (dragId.current) reorder(dragId.current, slide.id);
              dragId.current = null;
              setDropTarget(null);
            }}
            onDragEnd={() => {
              dragId.current = null;
              setDropTarget(null);
            }}
          >
            <button
              type="button"
              className="deck-rail-button"
              onClick={() => store.setActiveSlide(slide.id)}
              title={slideLabel(slide)}
            >
              <span className="rail-thumb-wrap">
                <SlideThumb
                  slide={slide}
                  index={slideIndex}
                  total={slides.length}
                  themeId={doc.theme}
                />
                <span className="rail-thumb-number">{slideIndex + 1}</span>
              </span>
              <span className="rail-thumb-title">{slideLabel(slide)}</span>
            </button>
            {slides.length > 1 ? (
              <button
                type="button"
                className="deck-rail-delete"
                title="Delete slide"
                aria-label={`Delete slide ${slideIndex + 1}`}
                onClick={(event) => {
                  event.stopPropagation();
                  store.deleteSlide(slide.id);
                }}
              >
                <X size={11} strokeWidth={3} />
              </button>
            ) : null}
          </div>
        ))}
        <button type="button" className="rail-add" onClick={() => store.insertSlide(active?.id)}>
          <Plus size={14} /> Add slide
        </button>
      </div>
    </>
  );

  return (
    <EditorFrame rail={rail} onPresent={() => setPresenting(true)}>
      {session.startState === 'chooser' ? (
        <StartChooser kind="deck" />
      ) : (
        <div className="deck-workbench">
          <div className="deck-stage">
            {active ? (
              <ScaledSlide fit="contain" className="deck-canvas">
                <DeckSlide
                  slide={active}
                  index={index}
                  total={slides.length}
                  themeId={doc.theme}
                  editing
                  title={
                    <EditableText
                      html={active.title}
                      onChange={(value) => store.patchSlide(active.id, { title: value })}
                      fieldId={`slide:${active.id}`}
                      as="h1"
                      className="nr-slide-title"
                      placeholder="Slide title"
                      singleLine
                      ariaLabel="Slide title"
                      onEnter={() => {
                        const field = firstFieldOfBlocks(active.blocks);
                        if (field) focusFieldSoon(field);
                      }}
                    />
                  }
                >
                  <BlockEditor
                    blocks={active.blocks}
                    onChange={updateBlocks}
                    palette="content"
                  />
                </DeckSlide>
              </ScaledSlide>
            ) : null}
          </div>
          <div className="deck-controls">
            <span className="deck-position">
              Slide {index + 1} of {slides.length}
            </span>
            <div className="segmented">
              {(['cover', 'content', 'section'] as const).map((layout) => (
                <button
                  key={layout}
                  type="button"
                  className={cx(active?.layout === layout && 'is-active')}
                  onClick={() => active && store.patchSlide(active.id, { layout })}
                >
                  {layout === 'cover' ? 'Cover' : layout === 'content' ? 'Content' : 'Statement'}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={cx('btn btn-sm deck-bg-button', background && 'is-active')}
              disabled={!active}
              onClick={(event) => setBgAnchor(event.currentTarget)}
            >
              <ImageIcon size={13} />
              Background
            </button>
            <div className="toolbar-spacer" />
            <button
              type="button"
              className="btn btn-sm"
              disabled={!active}
              onClick={() => active && store.duplicateSlide(active.id)}
            >
              Duplicate
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={!active || slides.length <= 1}
              onClick={() => active && store.deleteSlide(active.id)}
            >
              Delete
            </button>
          </div>
        </div>
      )}

      {presenting ? (
        <Present doc={doc} startIndex={index} onClose={() => setPresenting(false)} />
      ) : null}

      <Popover
        open={Boolean(bgAnchor)}
        anchor={bgAnchor}
        onClose={() => setBgAnchor(null)}
        align="center"
        width={288}
      >
        <div className="deck-bg-menu">
          <div className="deck-bg-head">
            <ImageIcon size={14} />
            <span>Slide background</span>
          </div>
          {background ? (
            <>
              <img className="deck-bg-thumb" src={background.image.src} alt="" />
              <label className="deck-bg-slider">
                <span>Overlay</span>
                <input
                  type="range"
                  min={0}
                  max={0.95}
                  step={0.01}
                  value={background.overlay}
                  onChange={(event) => setOverlay(Number(event.target.value))}
                />
                <span className="deck-bg-value">{Math.round(background.overlay * 100)}%</span>
              </label>
              <div className="deck-bg-actions">
                <button type="button" className="btn btn-sm" onClick={() => void chooseBackground()}>
                  <RefreshCw size={12} /> Replace
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    if (!active) return;
                    store.patchSlide(active.id, { background: null });
                  }}
                >
                  <Trash2 size={12} /> Remove
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-sm btn-primary deck-bg-add"
              onClick={() => void chooseBackground()}
            >
              <ImageIcon size={13} /> Choose an image
            </button>
          )}
          <p className="deck-bg-hint">
            The overlay darkens or lightens the image so text stays readable.
          </p>
        </div>
      </Popover>
    </EditorFrame>
  );
}

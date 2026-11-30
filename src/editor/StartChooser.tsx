import { ArrowLeft, ChevronRight, FilePlus, FileText, Globe2, LayoutTemplate, Presentation } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { cx, focusFieldSoon } from '../lib/utils';
import { KIND_META } from '../model/meta';
import { themeById } from '../model/themes';
import { templatesFor, type Template } from '../model/templates';
import type { ProjectKind } from '../model/types';
import { DeckSlide, DocumentSurface } from '../renderer/DocumentSurface';
import { useAppStore } from '../state/store';
import { firstFieldOfDocument } from './fields';
import { ScaledSlide } from './ScaledSlide';

const KIND_ICON = {
  deck: Presentation,
  block: Globe2,
  doc: FileText,
} as const;

const COPY: Record<ProjectKind, { title: string; sub: string }> = {
  deck: {
    title: 'Start a new deck',
    sub: 'Begin with an empty slide, or borrow a structure.',
  },
  block: {
    title: 'Start a new block',
    sub: 'Begin with an empty page, or borrow a structure.',
  },
  doc: {
    title: 'Start a new doc',
    sub: 'Begin with an empty page, or borrow a structure.',
  },
};

function focusFirstField() {
  requestAnimationFrame(() => {
    const state = useAppStore.getState();
    const session = state.session;
    if (!session) return;
    const field = firstFieldOfDocument(session.doc, state.activeSlideId);
    if (field) focusFieldSoon(field);
  });
}

function ScaledFrame({
  width,
  height,
  children,
}: {
  width: number;
  height: number;
  children: ReactNode;
}) {
  const outer = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useLayoutEffect(() => {
    const element = outer.current;
    if (!element) return;
    const update = () => {
      const next = element.clientWidth / width;
      if (next > 0) setScale(next);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [width]);

  return (
    <div
      ref={outer}
      className="tpl-shot"
      style={{ aspectRatio: `${width} / ${height}`, background: 'var(--nr-bg)' }}
      aria-hidden="true"
    >
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width,
          height,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          visibility: scale ? 'visible' : 'hidden',
        }}
      >
        {children}
      </div>
    </div>
  );
}

function Preview({ template, title }: { template: Template; title: string }) {
  const doc = useMemo(() => template.build(title), [template, title]);

  if (template.kind === 'deck') {
    const slide = doc.slides[0];
    if (!slide) return <div className="tpl-shot" aria-hidden="true" />;
    return (
      <div aria-hidden="true">
        <ScaledSlide fit="width" className="tpl-shot tpl-shot-deck">
          <DeckSlide
            slide={slide}
            index={0}
            total={doc.slides.length}
            themeId={doc.theme}
          />
        </ScaledSlide>
      </div>
    );
  }

  const ratio = template.kind === 'block' ? { width: 1180, height: 900 } : { width: 840, height: 660 };
  return (
    <ScaledFrame width={ratio.width} height={ratio.height}>
      <DocumentSurface doc={doc} />
    </ScaledFrame>
  );
}

export function StartChooser({ kind }: { kind: ProjectKind }) {
  const [mode, setMode] = useState<'start' | 'templates'>('start');
  const session = useAppStore((state) => state.session);
  const templates = useMemo(() => templatesFor(kind), [kind]);
  const meta = KIND_META[kind];
  const Icon = KIND_ICON[kind];
  const copy = COPY[kind];
  const title = session?.doc.title ?? '';

  if (!session) return null;

  const beginBlank = () => {
    useAppStore.getState().startBlank();
    focusFirstField();
  };

  const beginTemplate = (template: Template) => {
    useAppStore.getState().applyTemplate(template.id);
    focusFirstField();
  };

  return (
    <div className="start">
      <div className={cx('start-inner', mode === 'templates' && 'is-wide')}>
        {mode === 'start' ? (
          <>
            <div className="start-head">
              <span
                className="start-kind"
                style={{ background: meta.soft, color: meta.color }}
              >
                <Icon size={19} strokeWidth={1.9} />
              </span>
              <h1>{copy.title}</h1>
              <p>{copy.sub}</p>
            </div>

            <div className="start-options">
              <button type="button" className="start-card" onClick={beginBlank}>
                <span className="start-card-icon">
                  <FilePlus size={19} strokeWidth={1.8} />
                </span>
                <span className="start-card-title">Start blank</span>
                <span className="start-card-text">
                  Just a title and a clean page. Nothing else.
                </span>
                <span className="start-card-arrow">
                  <ChevronRight size={15} />
                </span>
              </button>

              <button
                type="button"
                className="start-card is-accent"
                onClick={() => setMode('templates')}
              >
                <span className="start-card-icon">
                  <LayoutTemplate size={19} strokeWidth={1.8} />
                </span>
                <span className="start-card-title">Use a template</span>
                <span className="start-card-text">
                  {templates.length} ready-made layouts, theme included.
                </span>
                <span className="start-card-arrow">
                  <ChevronRight size={15} />
                </span>
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="start-head is-gallery">
              <button type="button" className="start-back" onClick={() => setMode('start')}>
                <ArrowLeft size={14} /> Back
              </button>
              <h1>Templates</h1>
              <p>Pick a starting point. You can change everything after.</p>
            </div>

            <div className="tpl-grid">
              {templates.map((template) => {
                const theme = themeById(template.theme);
                return (
                  <button
                    type="button"
                    key={template.id}
                    className="tpl-card"
                    onClick={() => beginTemplate(template)}
                  >
                    <span className="tpl-shot-wrap">
                      <Preview template={template} title={title} />
                    </span>
                    <span className="tpl-card-foot">
                      <span className="tpl-card-text">
                        <span className="tpl-card-name">
                          {template.name}
                          <span
                            className="tpl-card-theme"
                            style={{ background: theme.colors.bg, borderColor: theme.colors.line }}
                          >
                            <i style={{ background: theme.colors.accent }} />
                          </span>
                        </span>
                        <span className="tpl-card-blurb">{template.blurb}</span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

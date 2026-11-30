import type { ReactNode } from 'react';
import { themeById, themeVars } from '../model/themes';
import type { NetralDoc, Slide } from '../model/types';
import { BlocksView } from './blocks';
import { AutoFit, Rich } from './primitives';

export function DeckSlide({
  slide,
  index,
  total,
  themeId,
  title,
  children,
  editing,
}: {
  slide: Slide;
  index: number;
  total: number;
  themeId: string;
  title?: ReactNode;
  children?: ReactNode;
  editing?: boolean;
}) {
  const theme = themeById(themeId);
  const background = slide.background;
  const backgroundUrl = background
    ? `url("${background.image.src.replace(/"/g, '%22')}")`
    : undefined;

  return (
    <div className="nr nr-deck" style={themeVars(theme)} data-theme={theme.id}>
      <div className={`nr-slide layout-${slide.layout}${background ? ' has-background' : ''}${editing ? ' is-editing' : ''}`}>
        {background ? (
          <>
            <div
              className="nr-slide-bg"
              style={{ backgroundImage: backgroundUrl }}
              aria-hidden="true"
            />
            <div
              className="nr-slide-scrim"
              style={{ background: theme.dark ? '#000000' : '#ffffff', opacity: background.overlay }}
              aria-hidden="true"
            />
          </>
        ) : null}
        <div className="nr-slide-main">
          <div className="nr-slide-accent" aria-hidden="true" />
          {title ?? <Rich html={slide.title} as="h1" className="nr-slide-title" />}
          <AutoFit className="nr-slide-body" max={27} min={editing ? 15 : 11}>
            {children ?? <BlocksView blocks={slide.blocks} />}
          </AutoFit>
        </div>
        <div className="nr-slide-footer">
          <span className="nr-slide-brand">Netral</span>
          <span className="nr-slide-number">
            {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </span>
        </div>
      </div>
    </div>
  );
}

export function DocumentShell({
  doc,
  title,
  children,
}: {
  doc: NetralDoc;
  title?: ReactNode;
  children?: ReactNode;
}) {
  const theme = themeById(doc.theme);
  return (
    <div className="nr nr-doc" style={themeVars(theme)} data-theme={theme.id}>
      <article className="nr-doc-page">
        {title ?? <h1 className="nr-doc-title">{doc.title}</h1>}
        {children ?? <BlocksView blocks={doc.blocks} />}
      </article>
    </div>
  );
}

export function SiteShell({ doc, children }: { doc: NetralDoc; children?: ReactNode }) {
  const theme = themeById(doc.theme);
  return (
    <div className="nr nr-site" style={themeVars(theme)} data-theme={theme.id}>
      {children ?? <BlocksView blocks={doc.blocks} />}
    </div>
  );
}

export function DocumentSurface({ doc }: { doc: NetralDoc }) {
  if (doc.kind === 'block') return <SiteShell doc={doc} />;
  return <DocumentShell doc={doc} />;
}

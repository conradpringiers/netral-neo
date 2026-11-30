import { cx, focusFieldSoon, scrollIntoViewSoft, stripHtml } from '../lib/utils';
import { countWords } from '../model/meta';
import type { NetralDoc } from '../model/types';
import { DocumentShell } from '../renderer/DocumentSurface';
import { useAppStore } from '../state/store';
import { BlockEditor } from './BlockEditor';
import { EditableText } from './EditableText';
import { EditorFrame } from './EditorFrame';
import { firstFieldOfBlocks } from './fields';
import { StartChooser } from './StartChooser';

function DocRail({ doc }: { doc: NetralDoc }) {
  const headings = doc.blocks.filter((block) => block.type === 'heading');
  return (
    <>
      <div className="rail-head">
        <span className="rail-title">Outline</span>
        <span className="rail-count">{headings.length}</span>
      </div>
      <div className="rail-scroll">
        {headings.length ? (
          headings.map((heading) => (
            <button
              key={heading.id}
              type="button"
              className={cx('outline-link', `level-${heading.level}`)}
              onClick={() => scrollIntoViewSoft(`block-${heading.id}`)}
            >
              {stripHtml(heading.text) || 'Untitled heading'}
            </button>
          ))
        ) : (
          <p className="rail-empty">Headings you add will appear here.</p>
        )}
      </div>
      <div className="rail-foot">
        <span>{countWords(doc)} words</span>
      </div>
    </>
  );
}

export function DocEditor() {
  const session = useAppStore((state) => state.session);
  if (!session) return null;

  const doc = session.doc;
  const store = useAppStore.getState();

  const updateBlocks = (blocks: NetralDoc['blocks']) => {
    store.updateDoc(
      (draft) => {
        draft.blocks = blocks;
      },
      { coalesce: 'doc-body' },
    );
  };

  const title = (
    <EditableText
      html={doc.title}
      onChange={(value) => store.setTitle(stripHtml(value))}
      onBlur={() => {
        const current = useAppStore.getState().session?.doc.title ?? '';
        void store.commitTitle(current);
      }}
      onEnter={() => {
        const field = firstFieldOfBlocks(doc.blocks);
        if (field) focusFieldSoon(field);
      }}
      fieldId="doc:title"
      as="h1"
      className="nr-doc-title"
      placeholder="Untitled document"
      singleLine
      ariaLabel="Document title"
    />
  );

  return (
    <EditorFrame rail={<DocRail doc={doc} />}>
      {session.startState === 'chooser' ? (
        <StartChooser kind="doc" />
      ) : (
        <div className="doc-stage">
          <div className="doc-card">
            <DocumentShell doc={doc} title={title}>
              <BlockEditor blocks={doc.blocks} onChange={updateBlocks} palette="content" />
            </DocumentShell>
          </div>
        </div>
      )}
    </EditorFrame>
  );
}

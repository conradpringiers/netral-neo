import { ArrowRight, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { cx } from '../lib/utils';
import type { NetralDoc } from '../model/types';
import { useAppStore } from '../state/store';
import { countMatches, replaceInDocument } from './findReplace';

export function FindReplace({ doc, onClose }: { doc: NetralDoc; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [replacement, setReplacement] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const count = useMemo(
    () => countMatches(doc, query, caseSensitive),
    [doc, query, caseSensitive],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const run = () => {
    if (!query || !count) return;
    const result = replaceInDocument(doc, query, replacement, caseSensitive);
    if (!result.count) return;
    useAppStore.getState().updateDoc((draft) => {
      draft.title = result.doc.title;
      draft.blocks = result.doc.blocks;
      draft.slides = result.doc.slides;
    });
    useAppStore
      .getState()
      .showToast(`Replaced ${result.count} ${result.count === 1 ? 'match' : 'matches'}`);
  };

  return (
    <div className="findbar" role="dialog" aria-label="Find and replace">
      <div className="findbar-head">
        <span>Find and replace</span>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
          <X size={14} />
        </button>
      </div>

      <label className="findbar-field">
        <Search size={13} />
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              run();
            }
          }}
          placeholder="Find in this doc"
          aria-label="Find"
          spellCheck={false}
        />
      </label>

      <label className="findbar-field">
        <ArrowRight size={13} />
        <input
          value={replacement}
          onChange={(event) => setReplacement(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              run();
            }
          }}
          placeholder="Replace with"
          aria-label="Replace with"
          spellCheck={false}
        />
      </label>

      <div className="findbar-foot">
        <button
          type="button"
          className={cx('findbar-case', caseSensitive && 'is-active')}
          onClick={() => setCaseSensitive((current) => !current)}
          title="Match case"
          aria-pressed={caseSensitive}
        >
          Aa
        </button>
        <span className="findbar-count">
          {query ? `${count} ${count === 1 ? 'match' : 'matches'}` : 'Type to search'}
        </span>
        <div className="toolbar-spacer" />
        <button
          type="button"
          className="btn btn-sm btn-primary"
          disabled={!count}
          onClick={run}
        >
          Replace all
        </button>
      </div>
    </div>
  );
}

import { ArrowLeft, Calculator, RotateCcw, Sigma, X } from 'lucide-react';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import { clamp } from '../lib/utils';
import { useAppStore } from '../state/store';
import { MAX_LINE_LENGTH } from './engine';
import { CalcTools } from './CalcTools';
import { interpretLines, MAX_LINES, type LineResult } from './interpret';
import { PlotPlane } from './PlotPlane';

const EXAMPLES = ['1 + 1', 'f(x) = sin(x)', 'x^2 + y^2 = 25', 'sqrt(2)'];
const MIN_WORK_WIDTH = 300;
const MIN_PLANE_WIDTH = 260;
const SPLITTER_WIDTH = 7;
const DEFAULT_RATIO = 0.56;
const RATIO_KEY = 'netral:calc:ratio';

function readStoredRatio(): number {
  try {
    const raw = window.localStorage.getItem(RATIO_KEY);
    if (!raw) return DEFAULT_RATIO;
    const value = Number(raw);
    return Number.isFinite(value) ? clamp(value, 0.2, 0.85) : DEFAULT_RATIO;
  } catch {
    return DEFAULT_RATIO;
  }
}

function ResultCell({ result }: { result: LineResult }) {
  if (result.kind === 'empty' || result.kind === 'comment') {
    return <span className="calc-result" />;
  }

  if (result.kind === 'error') {
    return (
      <span className="calc-result is-error" title={result.text}>
        <span className="calc-result-text">{result.text}</span>
      </span>
    );
  }

  if (result.kind === 'function' || result.kind === 'plot') {
    return (
      <span className="calc-result is-plot" title="Shown on the plane">
        <i className="calc-dot" style={{ background: `var(--calc-c${(result.colorIndex % 6) + 1})` }} />
        <span className="calc-result-text">{result.text}</span>
      </span>
    );
  }

  return (
    <button
      type="button"
      className="calc-result is-value"
      title="Click to copy"
      onClick={() => {
        const clipboard = navigator.clipboard;
        if (!clipboard) return;
        clipboard
          .writeText(String(result.value))
          .then(() => useAppStore.getState().showToast('Copied'))
          .catch(() => undefined);
      }}
    >
      <span className="calc-result-text">{result.text}</span>
    </button>
  );
}

export function CalcScreen() {
  const [lines, setLines] = useState<string[]>(['']);
  const [ratio, setRatio] = useState(readStoredRatio);
  const [resizing, setResizing] = useState(false);
  const [toolsAnchor, setToolsAnchor] = useState<HTMLElement | null>(null);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const bodyRef = useRef<HTMLDivElement>(null);
  const store = useAppStore.getState();
  const { results, plots } = useMemo(() => interpretLines(lines), [lines]);

  const clampRatio = (value: number, width: number) => {
    if (width <= 0) return value;
    const min = MIN_WORK_WIDTH / width;
    const max = 1 - (MIN_PLANE_WIDTH + SPLITTER_WIDTH) / width;
    if (max <= min) return DEFAULT_RATIO;
    return clamp(value, min, max);
  };

  const resizeTo = (clientX: number) => {
    const body = bodyRef.current;
    if (!body) return;
    const rect = body.getBoundingClientRect();
    if (!rect.width) return;
    setRatio(clampRatio((clientX - rect.left - SPLITTER_WIDTH / 2) / rect.width, rect.width));
  };

  const stepRatio = (delta: number) => {
    const width = bodyRef.current?.getBoundingClientRect().width ?? 0;
    setRatio((current) => clampRatio(current + delta, width));
  };

  useEffect(() => {
    if (!resizing) return;
    const previousCursor = document.body.style.cursor;
    const previousSelect = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    return () => {
      document.body.style.cursor = previousCursor;
      document.body.style.userSelect = previousSelect;
    };
  }, [resizing]);

  useLayoutEffect(() => {
    const width = bodyRef.current?.getBoundingClientRect().width ?? 0;
    if (width) setRatio((current) => clampRatio(current, width));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onResize = () => {
      const width = bodyRef.current?.getBoundingClientRect().width ?? 0;
      if (width) setRatio((current) => clampRatio(current, width));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (resizing) return;
    try {
      window.localStorage.setItem(RATIO_KEY, String(ratio));
    } catch {
      // Preferences are optional.
    }
  }, [ratio, resizing]);

  const focusLine = (index: number, caret?: number) => {
    requestAnimationFrame(() => {
      const input = inputs.current[index];
      if (!input) return;
      input.focus();
      const position = caret ?? input.value.length;
      try {
        input.setSelectionRange(position, position);
      } catch {
        // The input may have been unmounted.
      }
    });
  };

  const setLine = (index: number, value: string) => {
    if (value.length > MAX_LINE_LENGTH) return;
    setLines((prev) => prev.map((line, position) => (position === index ? value : line)));
  };

  const insertLine = (index: number) => {
    setLines((prev) => {
      if (prev.length >= MAX_LINES) return prev;
      const next = prev.slice();
      next.splice(index + 1, 0, '');
      return next;
    });
    focusLine(index + 1, 0);
  };

  const removeLine = (index: number) => {
    setLines((prev) => {
      if (prev.length <= 1) return [''];
      const next = prev.slice();
      next.splice(index, 1);
      return next;
    });
    focusLine(Math.max(0, index - 1));
  };

  const clear = () => {
    setLines(['']);
    focusLine(0, 0);
  };

  const addExample = (expression: string) => {
    const empty = lines.findIndex((line) => !line.trim());
    if (empty !== -1) {
      setLines((prev) => prev.map((line, index) => (index === empty ? expression : line)));
      focusLine(empty);
      return;
    }
    if (lines.length >= MAX_LINES) return;
    setLines([...lines, expression]);
    focusLine(lines.length);
  };

  const handleKey = (event: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      insertLine(index);
      return;
    }
    if (event.key === 'ArrowUp' && index > 0) {
      event.preventDefault();
      focusLine(index - 1, event.currentTarget.selectionStart ?? 0);
      return;
    }
    if (event.key === 'ArrowDown' && index < lines.length - 1) {
      event.preventDefault();
      focusLine(index + 1, event.currentTarget.selectionStart ?? 0);
      return;
    }
    if (event.key === 'Backspace' && !event.currentTarget.value && lines.length > 1) {
      event.preventDefault();
      removeLine(index);
      return;
    }
    if (event.key === 'Escape') {
      event.currentTarget.blur();
    }
  };

  useEffect(() => {
    focusLine(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="editor is-calc">
      <div className="ed-toolbar">
        <button
          type="button"
          className="icon-btn ed-back"
          title="Back to home"
          onClick={() => store.closeCalc()}
        >
          <ArrowLeft size={17} />
        </button>

        <div className="ed-title-wrap">
          <span className="ed-title-static">Calc</span>
          <span className="kind-badge" style={{ color: 'var(--kind-calc)' }}>
            <Calculator size={12} strokeWidth={2} />
            Scratchpad
          </span>
        </div>

        <div className="toolbar-spacer" />

        <button
          type="button"
          className="btn btn-sm"
          onClick={(event) => setToolsAnchor(event.currentTarget)}
          disabled={lines.length === 1 && lines[0] === ''}
          title="Numeric tools"
        >
          <Sigma size={13} /> Tools
        </button>

        <button
          type="button"
          className="btn btn-sm"
          onClick={clear}
          disabled={lines.length === 1 && lines[0] === ''}
        >
          <RotateCcw size={13} /> Clear
        </button>
      </div>

      <div
        ref={bodyRef}
        className="calc-body"
        data-resizing={resizing ? 'true' : undefined}
        style={{ '--calc-ratio': `${(ratio * 100).toFixed(3)}%` } as CSSProperties}
      >
        <div className="calc-work">
          <div className="calc-rows">
            {lines.map((line, index) => (
              <div className="calc-row" key={index}>
                <span className="calc-gutter">
                  <span className="calc-num">{index + 1}</span>
                  <button
                    type="button"
                    className="calc-remove"
                    title="Delete line"
                    aria-label={`Delete line ${index + 1}`}
                    tabIndex={-1}
                    onClick={() => removeLine(index)}
                  >
                    <X size={11} />
                  </button>
                </span>
                <input
                  ref={(node) => {
                    inputs.current[index] = node;
                  }}
                  className="calc-input"
                  value={line}
                  onChange={(event) => setLine(index, event.target.value)}
                  onKeyDown={(event) => handleKey(event, index)}
                  placeholder={index === 0 ? 'Type a calculation, or f(x) = x^2' : ''}
                  aria-label={`Line ${index + 1}`}
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                />
                <ResultCell result={results[index] ?? { kind: 'empty' }} />
              </div>
            ))}
          </div>

          <div className="calc-hint">
            <span className="calc-hint-label">Try</span>
            {EXAMPLES.map((expression) => (
              <button
                key={expression}
                type="button"
                className="calc-example"
                onClick={() => addExample(expression)}
              >
                {expression}
              </button>
            ))}
            <span className="calc-hint-spacer" />
            <span className="calc-hint-note">Enter for a new line</span>
          </div>
        </div>

        <div
          className="calc-splitter"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize the expressions and plane"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(ratio * 100)}
          tabIndex={0}
          title="Drag to resize · double-click to reset"
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            setResizing(true);
            resizeTo(event.clientX);
          }}
          onPointerMove={(event) => {
            if (resizing) resizeTo(event.clientX);
          }}
          onPointerUp={() => setResizing(false)}
          onPointerCancel={() => setResizing(false)}
          onLostPointerCapture={() => setResizing(false)}
          onDoubleClick={() => setRatio(DEFAULT_RATIO)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft') {
              event.preventDefault();
              stepRatio(-0.02);
            } else if (event.key === 'ArrowRight') {
              event.preventDefault();
              stepRatio(0.02);
            }
          }}
        />

        <PlotPlane plots={plots} />
      </div>

      <CalcTools plots={plots} anchor={toolsAnchor} onClose={() => setToolsAnchor(null)} />
    </div>
  );
}

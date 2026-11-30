import { useState } from 'react';
import { Popover } from '../ui/Popover';
import { compilePlot, formatNumber } from './engine';
import type { PlotSpec } from './interpret';
import { derivativeAt, findRoots, integrate } from './numeric';

type Tab = 'derivative' | 'integral' | 'roots';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'derivative', label: 'Derivative' },
  { id: 'integral', label: 'Integral' },
  { id: 'roots', label: 'Roots' },
];

export function CalcTools({
  plots,
  anchor,
  onClose,
}: {
  plots: PlotSpec[];
  anchor: HTMLElement | null;
  onClose: () => void;
}) {
  const functional = plots
    .map((spec, index) => ({ spec, index }))
    .filter((entry) => entry.spec.mode === 'function');
  const [tab, setTab] = useState<Tab>('derivative');
  const [selectedId, setSelectedId] = useState('');
  const [point, setPoint] = useState('0');
  const [from, setFrom] = useState('0');
  const [to, setTo] = useState('1');
  const [result, setResult] = useState<string | null>(null);

  const selected = functional.find((entry) => entry.spec.id === selectedId) ?? functional[0] ?? null;
  const activeId = selected?.spec.id ?? '';

  const run = () => {
    if (!selected) return;
    let sample: ((value: number) => number) | null = null;
    try {
      sample = compilePlot(selected.spec.node, selected.spec.env, selected.spec.param ?? 'x');
    } catch {
      setResult('Could not read that function.');
      return;
    }

    if (tab === 'derivative') {
      const value = derivativeAt(sample, Number(point));
      setResult(`f′(${point.trim() || '0'}) = ${formatNumber(value)}`);
      return;
    }

    if (tab === 'integral') {
      const value = integrate(sample, Number(from), Number(to));
      setResult(`∫ from ${from.trim() || '0'} to ${to.trim() || '0'} = ${formatNumber(value)}`);
      return;
    }

    const roots = findRoots(sample, Number(from), Number(to));
    setResult(
      roots.length ? `x = ${roots.map((root) => formatNumber(root)).join(', ')}` : 'No roots in this range.',
    );
  };

  const reset = () => setResult(null);

  return (
    <Popover open={Boolean(anchor)} anchor={anchor} onClose={onClose} align="end" width={332}>
      <div className="calc-tools">
        <div className="calc-tools-tabs" role="tablist" aria-label="Numeric tools">
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              aria-selected={tab === entry.id}
              className={tab === entry.id ? 'is-active' : ''}
              onClick={() => {
                setTab(entry.id);
                reset();
              }}
            >
              {entry.label}
            </button>
          ))}
        </div>

        {!functional.length ? (
          <p className="calc-tools-empty">
            Add a function like <code>f(x) = x^2</code> first. Numeric tools work on plotted functions
            of <code>x</code>.
          </p>
        ) : (
          <>
            <label className="calc-tools-field">
              <span>Function</span>
              <select
                value={activeId}
                onChange={(event) => {
                  setSelectedId(event.target.value);
                  reset();
                }}
              >
                {functional.map((entry) => (
                  <option value={entry.spec.id} key={entry.spec.id}>
                    {entry.spec.label}
                  </option>
                ))}
              </select>
            </label>

            {tab === 'derivative' ? (
              <div className="calc-tools-grid is-one">
                <label>
                  <span>At x</span>
                  <input
                    value={point}
                    inputMode="decimal"
                    onChange={(event) => {
                      setPoint(event.target.value);
                      reset();
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') run();
                    }}
                    aria-label="Point"
                  />
                </label>
              </div>
            ) : (
              <div className="calc-tools-grid">
                <label>
                  <span>From</span>
                  <input
                    value={from}
                    inputMode="decimal"
                    onChange={(event) => {
                      setFrom(event.target.value);
                      reset();
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') run();
                    }}
                    aria-label="From"
                  />
                </label>
                <label>
                  <span>To</span>
                  <input
                    value={to}
                    inputMode="decimal"
                    onChange={(event) => {
                      setTo(event.target.value);
                      reset();
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') run();
                    }}
                    aria-label="To"
                  />
                </label>
              </div>
            )}

            <button type="button" className="btn btn-sm btn-primary calc-tools-run" onClick={run}>
              {tab === 'roots' ? 'Find roots' : 'Compute'}
            </button>

            {result ? <div className="calc-tools-result">{result}</div> : null}
          </>
        )}
      </div>
    </Popover>
  );
}

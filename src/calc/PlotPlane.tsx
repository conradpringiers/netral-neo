import { Crosshair, RotateCcw, Rows3, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { clamp, cx } from '../lib/utils';
import { compilePlot, evaluate, formatNumber } from './engine';
import type { PlotSpec } from './interpret';

const PALETTE = [
  'var(--calc-c1)',
  'var(--calc-c2)',
  'var(--calc-c3)',
  'var(--calc-c4)',
  'var(--calc-c5)',
  'var(--calc-c6)',
];

const MIN_ZOOM = 0.02;
const MAX_ZOOM = 500;
const IMPLICIT_CELL = 7;

function niceStep(raw: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return 1;
  const power = Math.pow(10, Math.floor(Math.log10(raw)));
  const normalized = raw / power;
  const factor = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return factor * power;
}

function ticks(min: number, max: number, step: number): number[] {
  if (!Number.isFinite(step) || step <= 0) return [];
  const start = Math.ceil(min / step);
  const end = Math.floor(max / step);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return [];
  if (end - start > 400) return [];
  const out: number[] = [];
  for (let index = start; index <= end; index += 1) out.push(index * step);
  return out;
}

function tickLabel(value: number, step: number): string {
  const magnitude = Math.abs(value);
  if (magnitude < step / 1000) return '0';
  if (magnitude >= 1e6 || magnitude < 1e-4) {
    return value.toExponential(0).replace('e+', 'e');
  }
  const decimals = Math.max(0, Math.min(6, Math.ceil(-Math.log10(step)) + 1));
  return String(Number(value.toFixed(decimals)));
}

function implicitPath(
  spec: PlotSpec,
  view: { cx: number; cy: number },
  size: { w: number; h: number },
  unit: number,
): string {
  if (!size.w || !size.h || !unit) return '';
  const cols = Math.max(24, Math.min(200, Math.ceil(size.w / IMPLICIT_CELL)));
  const rows = Math.max(24, Math.min(160, Math.ceil(size.h / IMPLICIT_CELL)));
  const xMin = view.cx - size.w / 2 / unit;
  const xMax = view.cx + size.w / 2 / unit;
  const yMax = view.cy + size.h / 2 / unit;
  const yMin = view.cy - size.h / 2 / unit;

  const values: number[][] = [];
  const locals: Record<string, number> = { x: 0, y: 0 };
  for (let row = 0; row <= rows; row += 1) {
    locals.y = yMax - (row / rows) * (yMax - yMin);
    const line: number[] = [];
    for (let col = 0; col <= cols; col += 1) {
      locals.x = xMin + (col / cols) * (xMax - xMin);
      try {
        line.push(evaluate(spec.node, spec.env, locals));
      } catch {
        line.push(Number.NaN);
      }
    }
    values.push(line);
  }

  const px = (col: number) => (col / cols) * size.w;
  const py = (row: number) => (row / rows) * size.h;
  let path = '';

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const a = values[row][col];
      const b = values[row][col + 1];
      const c = values[row + 1][col];
      const d = values[row + 1][col + 1];
      if (
        !Number.isFinite(a) ||
        !Number.isFinite(b) ||
        !Number.isFinite(c) ||
        !Number.isFinite(d)
      ) {
        continue;
      }

      const points: Array<[number, number]> = [];
      const edge = (
        left: number,
        right: number,
        x1: number,
        y1: number,
        x2: number,
        y2: number,
      ) => {
        if (!((left < 0 && right > 0) || (left > 0 && right < 0))) return;
        const t = left / (left - right);
        points.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]);
      };

      edge(a, b, px(col), py(row), px(col + 1), py(row));
      edge(b, d, px(col + 1), py(row), px(col + 1), py(row + 1));
      edge(c, d, px(col), py(row + 1), px(col + 1), py(row + 1));
      edge(a, c, px(col), py(row), px(col), py(row + 1));

      if (points.length === 2) {
        path += `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}L${points[1][0].toFixed(
          1,
        )} ${points[1][1].toFixed(1)}`;
      } else if (points.length >= 4) {
        path += `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}L${points[1][0].toFixed(
          1,
        )} ${points[1][1].toFixed(1)}`;
        path += `M${points[2][0].toFixed(1)} ${points[2][1].toFixed(1)}L${points[3][0].toFixed(
          1,
        )} ${points[3][1].toFixed(1)}`;
      }
    }
  }

  return path;
}

export function PlotPlane({ plots }: { plots: PlotSpec[] }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState({ cx: 0, cy: 0, zoom: 1 });
  const [dragging, setDragging] = useState(false);
  const [traceEnabled, setTraceEnabled] = useState(true);
  const [valuesOpen, setValuesOpen] = useState(false);
  const [hover, setHover] = useState<{ x: number; y: number; px: number; py: number } | null>(null);
  const dragRef = useRef<{ px: number; py: number; cx: number; cy: number } | null>(null);
  const clipId = useRef(`calc-clip-${Math.random().toString(36).slice(2, 9)}`).current;

  useLayoutEffect(() => {
    const element = boxRef.current;
    if (!element) return;
    const update = () => setSize({ w: element.clientWidth, h: element.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const unit = size.h ? (size.h / 16) * view.zoom : 0;
  const xMin = unit ? view.cx - size.w / 2 / unit : -10;
  const xMax = unit ? view.cx + size.w / 2 / unit : 10;
  const yMin = unit ? view.cy - size.h / 2 / unit : -10;
  const yMax = unit ? view.cy + size.h / 2 / unit : 10;

  const originX = unit ? size.w / 2 - view.cx * unit : 0;
  const originY = unit ? size.h / 2 + view.cy * unit : 0;

  const stepX = niceStep((xMax - xMin) / Math.max(2, Math.round(size.w / 84)));
  const stepY = niceStep((yMax - yMin) / Math.max(2, Math.round(size.h / 72)));

  const xTicks = useMemo(() => ticks(xMin, xMax, stepX), [xMin, xMax, stepX]);
  const yTicks = useMemo(() => ticks(yMin, yMax, stepY), [yMin, yMax, stepY]);

  const functional = useMemo(
    () =>
      plots
        .map((spec, index) => ({ spec, index }))
        .filter((entry) => entry.spec.mode === 'function'),
    [plots],
  );

  const curves = useMemo(() => {
    if (!size.w || !size.h || !unit) return [];
    return plots.map((spec, index) => {
      const color = PALETTE[index % PALETTE.length];

      if (spec.mode === 'implicit') {
        return {
          id: spec.id,
          label: spec.label,
          color,
          path: implicitPath(spec, view, size, unit),
        };
      }

      let sample: (value: number) => number;
      try {
        sample = compilePlot(spec.node, spec.env, spec.param ?? 'x');
      } catch {
        return { id: spec.id, label: spec.label, color, path: '' };
      }

      const count = Math.min(1600, Math.max(320, Math.round(size.w * 1.6)));
      const jumpLimit = size.h * 6;
      const offscreen = size.h * 8;
      let path = '';
      let started = false;
      let previousY = Number.NaN;

      for (let step = 0; step <= count; step += 1) {
        const x = xMin + ((xMax - xMin) * step) / count;
        let y = Number.NaN;
        try {
          y = sample(x);
        } catch {
          y = Number.NaN;
        }
        const py = size.h / 2 - (y - view.cy) * unit;
        const px = size.w / 2 + (x - view.cx) * unit;

        if (!Number.isFinite(y) || !Number.isFinite(py) || Math.abs(py) > offscreen) {
          started = false;
          previousY = Number.NaN;
          continue;
        }

        const jumped = started && Number.isFinite(previousY) && Math.abs(py - previousY) > jumpLimit;
        path += `${!started || jumped ? 'M' : 'L'}${px.toFixed(2)} ${py.toFixed(2)}`;
        started = true;
        previousY = py;
      }

      return { id: spec.id, label: spec.label, color, path };
    });
  }, [plots, size, unit, view, xMin, xMax]);

  const trace = useMemo(() => {
    if (!traceEnabled || !hover || !unit || !size.h) return null;
    let best:
      | {
          x: number;
          y: number;
          py: number;
          distance: number;
          index: number;
          label: string;
        }
      | null = null;

    for (const entry of functional) {
      let sample: (value: number) => number;
      try {
        sample = compilePlot(entry.spec.node, entry.spec.env, entry.spec.param ?? 'x');
      } catch {
        continue;
      }
      let y = Number.NaN;
      try {
        y = sample(hover.x);
      } catch {
        y = Number.NaN;
      }
      if (!Number.isFinite(y)) continue;
      const py = size.h / 2 - (y - view.cy) * unit;
      const distance = Math.abs(py - hover.py);
      if (!best || distance < best.distance) {
        best = { x: hover.x, y, py, distance, index: entry.index, label: entry.spec.label };
      }
    }

    if (best && best.distance <= 28) {
      return {
        x: best.x,
        y: best.y,
        px: hover.px,
        py: best.py,
        index: best.index,
        label: best.label,
        snapped: true,
        distance: best.distance,
      };
    }
    return {
      x: hover.x,
      y: hover.y,
      px: hover.px,
      py: hover.py,
      index: -1,
      label: '',
      snapped: false,
      distance: 0,
    };
  }, [hover, traceEnabled, functional, unit, size.h, view.cy]);

  const valueTable = useMemo(() => {
    if (!valuesOpen || !unit) return null;
    const tableStep = niceStep((xMax - xMin) / 9);
    let xs = ticks(xMin, xMax, tableStep);
    if (xs.length < 6) xs = ticks(xMin, xMax, tableStep / 2);
    if (xs.length > 13) xs = ticks(xMin, xMax, tableStep * 2);
    if (xs.length < 3 || xs.length > 14) {
      xs = Array.from(
        { length: 9 },
        (_, index) => xMin + ((xMax - xMin) * index) / 8,
      );
    }
    const columns = functional.map((entry) => {
      let sample: ((value: number) => number) | null = null;
      try {
        sample = compilePlot(entry.spec.node, entry.spec.env, entry.spec.param ?? 'x');
      } catch {
        sample = null;
      }
      return {
        id: entry.spec.id,
        label: entry.spec.label,
        color: PALETTE[entry.index % PALETTE.length],
        values: xs.map((x) => {
          if (!sample) return '—';
          try {
            const y = sample(x);
            return Number.isFinite(y) ? formatNumber(y) : '—';
          } catch {
            return '—';
          }
        }),
      };
    });
    return { xs, columns };
  }, [valuesOpen, functional, unit, xMin, xMax]);

  useEffect(() => {
    const element = boxRef.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;
      const factor = Math.exp(-event.deltaY * 0.0015);
      setView((current) => {
        const currentUnit = size.h ? (size.h / 16) * current.zoom : 1;
        const worldX = current.cx + (px - size.w / 2) / currentUnit;
        const worldY = current.cy - (py - size.h / 2) / currentUnit;
        const zoom = clamp(current.zoom * factor, MIN_ZOOM, MAX_ZOOM);
        const nextUnit = size.h ? (size.h / 16) * zoom : 1;
        return {
          zoom,
          cx: worldX - (px - size.w / 2) / nextUnit,
          cy: worldY + (py - size.h / 2) / nextUnit,
        };
      });
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [size.w, size.h]);

  const zoomBy = (factor: number) => {
    setView((current) => ({
      ...current,
      zoom: clamp(current.zoom * factor, MIN_ZOOM, MAX_ZOOM),
    }));
  };

  const reset = () => {
    setView({ cx: 0, cy: 0, zoom: 1 });
    setHover(null);
  };

  const trackPointer = (element: SVGSVGElement, clientX: number, clientY: number) => {
    if (!unit) return;
    const rect = element.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    setHover({
      x: view.cx + (px - size.w / 2) / unit,
      y: view.cy - (py - size.h / 2) / unit,
      px,
      py,
    });
  };

  const xLabelY = clamp(originY + 16, 14, Math.max(14, size.h - 5));
  const yLabelX = clamp(originX - 7, 20, Math.max(20, size.w - 4));

  return (
    <section className="calc-plane">
      <div className="calc-plane-head">
        <span className="calc-plane-title">Plane</span>
        <span className="calc-plane-count">
          {plots.length === 1 ? '1 curve' : `${plots.length} curves`}
        </span>
        <div className="toolbar-spacer" />
        <button
          type="button"
          className={cx('icon-btn', traceEnabled && 'is-on')}
          onClick={() => setTraceEnabled((current) => !current)}
          title="Trace curves"
          aria-label="Trace curves"
          aria-pressed={traceEnabled}
        >
          <Crosshair size={15} />
        </button>
        <button
          type="button"
          className={cx('icon-btn', valuesOpen && 'is-on')}
          onClick={() => setValuesOpen((current) => !current)}
          title="Table of values"
          aria-label="Table of values"
          aria-pressed={valuesOpen}
        >
          <Rows3 size={15} />
        </button>
        <span className="calc-plane-sep" />
        <button
          type="button"
          className="icon-btn"
          onClick={() => zoomBy(1 / 1.4)}
          title="Zoom out"
          aria-label="Zoom out"
        >
          <ZoomOut size={15} />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => zoomBy(1.4)}
          title="Zoom in"
          aria-label="Zoom in"
        >
          <ZoomIn size={15} />
        </button>
        <button type="button" className="icon-btn" onClick={reset} title="Reset view" aria-label="Reset view">
          <RotateCcw size={14} />
        </button>
      </div>

      <div ref={boxRef} className="calc-plot-box">
        {size.w > 0 && size.h > 0 ? (
          <svg
            className={cx('calc-plot-svg', dragging && 'is-dragging')}
            width={size.w}
            height={size.h}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              dragRef.current = { px: event.clientX, py: event.clientY, cx: view.cx, cy: view.cy };
              setDragging(true);
              setHover(null);
            }}
            onPointerMove={(event) => {
              const drag = dragRef.current;
              if (!drag) {
                trackPointer(event.currentTarget, event.clientX, event.clientY);
                return;
              }
              if (!unit) return;
              setView((current) => ({
                ...current,
                cx: drag.cx - (event.clientX - drag.px) / unit,
                cy: drag.cy + (event.clientY - drag.py) / unit,
              }));
            }}
            onPointerLeave={() => {
              if (!dragRef.current) setHover(null);
            }}
            onPointerUp={() => {
              dragRef.current = null;
              setDragging(false);
            }}
            onPointerCancel={() => {
              dragRef.current = null;
              setDragging(false);
            }}
            onLostPointerCapture={() => {
              dragRef.current = null;
              setDragging(false);
            }}
            onDoubleClick={reset}
          >
            <defs>
              <clipPath id={clipId}>
                <rect x={0} y={0} width={size.w} height={size.h} />
              </clipPath>
            </defs>

            <g className="calc-grid">
              {xTicks.map((value) => {
                const px = size.w / 2 + (value - view.cx) * unit;
                return <line key={`gx-${value}`} x1={px} y1={0} x2={px} y2={size.h} />;
              })}
              {yTicks.map((value) => {
                const py = size.h / 2 - (value - view.cy) * unit;
                return <line key={`gy-${value}`} x1={0} y1={py} x2={size.w} y2={py} />;
              })}
            </g>

            {originY >= 0 && originY <= size.h ? (
              <line className="calc-axis" x1={0} y1={originY} x2={size.w} y2={originY} />
            ) : null}
            {originX >= 0 && originX <= size.w ? (
              <line className="calc-axis" x1={originX} y1={0} x2={originX} y2={size.h} />
            ) : null}

            <g clipPath={`url(#${clipId})`}>
              {curves.map((curve) =>
                curve.path ? (
                  <path
                    key={curve.id}
                    d={curve.path}
                    fill="none"
                    stroke={curve.color}
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ) : null,
              )}
            </g>

            <g className="calc-ticks">
              {xTicks.map((value) => {
                if (Math.abs(value) < stepX * 1e-6) return null;
                const px = size.w / 2 + (value - view.cx) * unit;
                return (
                  <text key={`tx-${value}`} x={px} y={xLabelY} textAnchor="middle">
                    {tickLabel(value, stepX)}
                  </text>
                );
              })}
              {yTicks.map((value) => {
                if (Math.abs(value) < stepY * 1e-6) return null;
                const py = size.h / 2 - (value - view.cy) * unit;
                return (
                  <text key={`ty-${value}`} x={yLabelX} y={py + 4} textAnchor="end">
                    {tickLabel(value, stepY)}
                  </text>
                );
              })}
              {originX >= 0 && originX <= size.w && originY >= 0 && originY <= size.h ? (
                <text x={originX - 7} y={originY + 16} textAnchor="end">
                  0
                </text>
              ) : null}
            </g>

            {traceEnabled && trace?.snapped ? (
              <>
                <line
                  className="calc-trace-guide"
                  x1={trace.px}
                  x2={trace.px}
                  y1={0}
                  y2={size.h}
                />
                <circle
                  cx={trace.px}
                  cy={trace.py}
                  r={4.5}
                  fill={PALETTE[trace.index % PALETTE.length]}
                  stroke="var(--surface)"
                  strokeWidth={1.5}
                />
              </>
            ) : null}
          </svg>
        ) : null}

        {traceEnabled && trace ? (
          <div className={cx('calc-trace', trace.snapped && 'is-snapped')}>
            {trace.snapped ? (
              <i style={{ background: PALETTE[trace.index % PALETTE.length] }} />
            ) : null}
            <span>x {formatNumber(trace.x)}</span>
            <span>y {formatNumber(trace.y)}</span>
          </div>
        ) : null}

        {plots.length === 0 ? (
          <div className="calc-plane-empty">
            <div>
              <p className="calc-plane-empty-title">Nothing to plot yet</p>
              <p className="calc-plane-empty-text">
                Write a function like <code>f(x) = x^2</code> and it appears here.
              </p>
            </div>
          </div>
        ) : null}
      </div>

      {valuesOpen ? (
        <div className="calc-values">
          {valueTable && valueTable.columns.length ? (
            <table>
              <thead>
                <tr>
                  <th scope="col">x</th>
                  {valueTable.columns.map((column) => (
                    <th scope="col" key={column.id}>
                      <i style={{ background: column.color }} />
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {valueTable.xs.map((x, index) => (
                  <tr key={index}>
                    <th scope="row">{formatNumber(x)}</th>
                    {valueTable.columns.map((column) => (
                      <td key={column.id}>{column.values[index]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="calc-values-empty">
              Add a function like <code>f(x) = x^2</code> to see values.
            </p>
          )}
        </div>
      ) : plots.length ? (
        <div className="calc-legend">
          {curves.map((curve) => (
            <span className="calc-legend-item" key={curve.id}>
              <i style={{ background: curve.color }} />
              <span>{curve.label}</span>
            </span>
          ))}
        </div>
      ) : null}
    </section>
  );
}

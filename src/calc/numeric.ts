export function derivativeAt(fn: (x: number) => number, x: number): number {
  if (!Number.isFinite(x)) return Number.NaN;
  const h = Math.max(1e-6, Math.abs(x) * 1e-6);
  const before = fn(x - h);
  const after = fn(x + h);
  if (Number.isFinite(before) && Number.isFinite(after)) return (after - before) / (2 * h);

  const center = fn(x);
  if (Number.isFinite(center) && Number.isFinite(after)) return (after - center) / h;
  if (Number.isFinite(center) && Number.isFinite(before)) return (center - before) / h;
  return Number.NaN;
}

export function integrate(fn: (x: number) => number, from: number, to: number, steps = 800): number {
  if (!Number.isFinite(from) || !Number.isFinite(to)) return Number.NaN;
  if (from === to) return 0;
  const sign = from < to ? 1 : -1;
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  const count = steps % 2 === 0 ? steps : steps + 1;
  const h = (high - low) / count;

  let sum = fn(low) + fn(high);
  let smooth = Number.isFinite(sum);
  if (smooth) {
    for (let index = 1; index < count; index += 1) {
      const value = fn(low + index * h);
      if (!Number.isFinite(value)) {
        smooth = false;
        break;
      }
      sum += value * (index % 2 === 0 ? 2 : 4);
    }
  }
  if (smooth) return sign * (h / 3) * sum;

  let midpoint = 0;
  for (let index = 0; index < count; index += 1) {
    const value = fn(low + (index + 0.5) * h);
    if (Number.isFinite(value)) midpoint += value;
  }
  return sign * midpoint * h;
}

export function findRoots(
  fn: (x: number) => number,
  from: number,
  to: number,
  samples = 400,
): number[] {
  if (!Number.isFinite(from) || !Number.isFinite(to)) return [];
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  if (low === high) return [];

  const roots: number[] = [];
  const add = (value: number) => {
    if (!Number.isFinite(value)) return;
    if (roots.some((root) => Math.abs(root - value) < 1e-6)) return;
    if (roots.length < 20) roots.push(value);
  };

  const step = (high - low) / samples;
  let previousX = low;
  let previousY = fn(low);
  if (Number.isFinite(previousY) && Math.abs(previousY) < 1e-12) add(low);

  for (let index = 1; index <= samples; index += 1) {
    const x = low + index * step;
    const y = fn(x);
    if (!Number.isFinite(y) || !Number.isFinite(previousY)) {
      previousX = x;
      previousY = y;
      continue;
    }
    if (Math.abs(y) < 1e-12) {
      add(x);
    } else if (previousY * y < 0) {
      let left = previousX;
      let right = x;
      let leftValue = previousY;
      for (let iteration = 0; iteration < 60; iteration += 1) {
        const middle = (left + right) / 2;
        const middleValue = fn(middle);
        if (!Number.isFinite(middleValue)) break;
        if (leftValue * middleValue <= 0) right = middle;
        else {
          left = middle;
          leftValue = middleValue;
        }
      }
      add((left + right) / 2);
    }
    previousX = x;
    previousY = y;
  }

  return roots.sort((a, b) => a - b);
}

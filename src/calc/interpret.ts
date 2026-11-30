import {
  CalcError,
  emptyEnv,
  evaluate,
  formatNumber,
  isConstant,
  parseExpression,
  snapshotEnv,
  variableNames,
  type Env,
  type Node,
} from './engine';

export interface PlotSpec {
  id: string;
  label: string;
  mode: 'function' | 'implicit';
  node: Node;
  env: Env;
  param?: string;
}

export type LineResult =
  | { kind: 'empty' }
  | { kind: 'comment' }
  | { kind: 'value'; text: string; value: number }
  | { kind: 'definition'; text: string; value: number; name: string }
  | { kind: 'function'; text: string; colorIndex: number }
  | { kind: 'plot'; text: string; colorIndex: number }
  | { kind: 'error'; text: string };

export interface Interpretation {
  results: LineResult[];
  plots: PlotSpec[];
}

export const MAX_LINES = 200;

function hasVar(env: Env, name: string): boolean {
  return Object.prototype.hasOwnProperty.call(env.vars, name);
}

function unknowns(node: Node, env: Env): string[] {
  return [...variableNames(node)].filter((name) => !hasVar(env, name) && !isConstant(name));
}

const FUNCTION_DEFINITION = /^([A-Za-z_][A-Za-z0-9_]*)\s*\(\s*([A-Za-z_][A-Za-z0-9_]*)\s*\)\s*=(?!=)(.*)$/;
const ASSIGNMENT = /^([A-Za-z_][A-Za-z0-9_]*)\s*=(?!=)(.*)$/;

function splitEquation(line: string): [string, string] | null {
  let depth = 0;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '(') depth += 1;
    else if (char === ')') depth = Math.max(0, depth - 1);
    else if (char === '=' && depth === 0) {
      if (line[index - 1] === '=' || line[index + 1] === '=') continue;
      return [line.slice(0, index), line.slice(index + 1)];
    }
  }
  return null;
}

export function interpretLines(lines: string[]): Interpretation {
  const env = emptyEnv();
  const results: LineResult[] = [];
  const plots: PlotSpec[] = [];

  lines.forEach((raw, index) => {
    const line = raw.trim();

    if (!line) {
      results.push({ kind: 'empty' });
      return;
    }

    if (line.startsWith('#')) {
      results.push({ kind: 'comment' });
      return;
    }

    try {
      const definition = line.match(FUNCTION_DEFINITION);
      if (definition) {
        const name = definition[1];
        const param = definition[2];
        const bodyText = definition[3].trim();
        if (!bodyText) throw new CalcError('Add an expression after “=”.');
        const body = parseExpression(bodyText);
        const func = { params: [param], body };

        // Probe once so an unknown name is reported at the definition, not later.
        evaluate(body, { vars: env.vars, funcs: { ...env.funcs, [name]: func } }, { [param]: 0 });

        env.funcs[name] = func;
        const colorIndex = plots.length;
        plots.push({
          id: `plot-${index}`,
          label: `${name}(${param}) = ${bodyText}`,
          mode: 'function',
          node: body,
          env: snapshotEnv(env),
          param,
        });
        results.push({ kind: 'function', text: `${name}(${param})`, colorIndex });
        return;
      }

      const assignment = line.match(ASSIGNMENT);
      if (assignment) {
        const name = assignment[1];
        const bodyText = assignment[2].trim();
        if (!bodyText) throw new CalcError('Add an expression after “=”.');
        const node = parseExpression(bodyText);
        const missing = unknowns(node, env);

        if (missing.includes('x')) {
          const others = missing.filter((entry) => entry !== 'x');
          if (others.length) throw new CalcError(`“${others[0]}” is not defined.`);
          evaluate(node, env, { x: 0 });
          const colorIndex = plots.length;
          plots.push({
            id: `plot-${index}`,
            label: `${name} = ${bodyText}`,
            mode: 'function',
            node,
            env: snapshotEnv(env),
            param: 'x',
          });
          results.push({ kind: 'plot', text: 'plot', colorIndex });
          return;
        }

        if (missing.length) throw new CalcError(`“${missing[0]}” is not defined.`);
        const value = evaluate(node, env);
        env.vars[name] = value;
        results.push({
          kind: 'definition',
          text: `${name} = ${formatNumber(value)}`,
          value,
          name,
        });
        return;
      }

      const equation = splitEquation(line);
      if (equation) {
        const [leftText, rightText] = equation;
        if (!leftText.trim() || !rightText.trim()) {
          throw new CalcError('Complete both sides of the equation.');
        }
        const left = parseExpression(leftText);
        const right = parseExpression(rightText);
        const names = new Set([...variableNames(left), ...variableNames(right)]);
        const missing = [...names].filter(
          (name) => !hasVar(env, name) && !isConstant(name) && name !== 'x' && name !== 'y',
        );
        if (missing.length) throw new CalcError(`“${missing[0]}” is not defined.`);
        if (!names.has('x') && !names.has('y')) {
          throw new CalcError('Add x or y to graph an equation.');
        }
        const node: Node = { kind: 'binary', op: '-', left, right };
        evaluate(node, env, { x: 0, y: 0 });
        const colorIndex = plots.length;
        plots.push({
          id: `plot-${index}`,
          label: `${leftText.trim()} = ${rightText.trim()}`,
          mode: 'implicit',
          node,
          env: snapshotEnv(env),
        });
        results.push({ kind: 'plot', text: 'curve', colorIndex });
        return;
      }

      const node = parseExpression(line);
      const missing = unknowns(node, env);

      if (missing.includes('x')) {
        const others = missing.filter((entry) => entry !== 'x');
        if (others.length) throw new CalcError(`“${others[0]}” is not defined.`);
        evaluate(node, env, { x: 0 });
        const colorIndex = plots.length;
        plots.push({
          id: `plot-${index}`,
          label: `y = ${line}`,
          mode: 'function',
          node,
          env: snapshotEnv(env),
          param: 'x',
        });
        results.push({ kind: 'plot', text: 'plot', colorIndex });
        return;
      }

      if (missing.length) throw new CalcError(`“${missing[0]}” is not defined.`);
      const value = evaluate(node, env);
      results.push({ kind: 'value', text: `= ${formatNumber(value)}`, value });
    } catch (error) {
      results.push({
        kind: 'error',
        text: error instanceof CalcError ? error.message : 'Could not read this line.',
      });
    }
  });

  return { results, plots };
}

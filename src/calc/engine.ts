export class CalcError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CalcError';
  }
}

export type BinaryOp = '+' | '-' | '*' | '/' | '%' | '^';

export type Node =
  | { kind: 'num'; value: number }
  | { kind: 'var'; name: string }
  | { kind: 'unary'; op: '-' | '+'; arg: Node }
  | { kind: 'binary'; op: BinaryOp; left: Node; right: Node }
  | { kind: 'call'; name: string; args: Node[] };

export interface FuncDef {
  params: string[];
  body: Node;
}

export interface Env {
  vars: Record<string, number>;
  funcs: Record<string, FuncDef>;
}

export function emptyEnv(): Env {
  return { vars: {}, funcs: {} };
}

export function snapshotEnv(env: Env): Env {
  return { vars: { ...env.vars }, funcs: { ...env.funcs } };
}

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  π: Math.PI,
  tau: Math.PI * 2,
  τ: Math.PI * 2,
  e: Math.E,
};

export function isConstant(name: string): boolean {
  return Object.prototype.hasOwnProperty.call(CONSTANTS, name.toLowerCase());
}

interface Builtin {
  min: number;
  max: number;
  run: (args: number[]) => number;
}

function unary(fn: (value: number) => number): Builtin {
  return { min: 1, max: 1, run: ([value]) => fn(value) };
}

const BUILTINS: Record<string, Builtin> = {
  sqrt: unary(Math.sqrt),
  cbrt: unary(Math.cbrt),
  abs: unary(Math.abs),
  sign: unary(Math.sign),
  floor: unary(Math.floor),
  ceil: unary(Math.ceil),
  round: unary(Math.round),
  trunc: unary(Math.trunc),
  exp: unary(Math.exp),
  ln: unary(Math.log),
  log: unary(Math.log10),
  log2: unary(Math.log2),
  sin: unary(Math.sin),
  cos: unary(Math.cos),
  tan: unary(Math.tan),
  asin: unary(Math.asin),
  acos: unary(Math.acos),
  atan: unary(Math.atan),
  sinh: unary(Math.sinh),
  cosh: unary(Math.cosh),
  tanh: unary(Math.tanh),
  asinh: unary(Math.asinh),
  acosh: unary(Math.acosh),
  atanh: unary(Math.atanh),
  min: { min: 1, max: Number.POSITIVE_INFINITY, run: (args) => Math.min(...args) },
  max: { min: 1, max: Number.POSITIVE_INFINITY, run: (args) => Math.max(...args) },
  pow: { min: 2, max: 2, run: ([base, power]) => Math.pow(base, power) },
  mod: { min: 2, max: 2, run: ([a, b]) => a % b },
  atan2: { min: 2, max: 2, run: ([y, x]) => Math.atan2(y, x) },
};

type Token =
  | { type: 'num'; value: number }
  | { type: 'name'; value: string }
  | { type: 'op'; value: string };

const NORMALIZE: Record<string, string> = {
  '−': '-',
  '–': '-',
  '×': '*',
  '·': '*',
  '÷': '/',
};

const OPERATORS = new Set(['+', '-', '*', '/', '%', '^', '(', ')', ',']);

const PRECEDENCE: Record<string, number> = {
  '+': 1,
  '-': 1,
  '*': 2,
  '/': 2,
  '%': 2,
  '^': 4,
};

const UNARY_PRECEDENCE = 3;

export const MAX_LINE_LENGTH = 500;

export function tokenize(raw: string): Token[] {
  let input = '';
  for (const char of raw) input += NORMALIZE[char] ?? char;

  const tokens: Token[] = [];
  let index = 0;

  while (index < input.length) {
    const char = input[index];

    if (char === ' ' || char === '\t') {
      index += 1;
      continue;
    }

    if (OPERATORS.has(char)) {
      tokens.push({ type: 'op', value: char });
      index += 1;
      continue;
    }

    if ((char >= '0' && char <= '9') || char === '.') {
      let end = index;
      while (end < input.length && ((input[end] >= '0' && input[end] <= '9') || input[end] === '.')) {
        end += 1;
      }
      if (input[end] === 'e' || input[end] === 'E') {
        let cursor = end + 1;
        if (input[cursor] === '+' || input[cursor] === '-') cursor += 1;
        if (input[cursor] >= '0' && input[cursor] <= '9') {
          cursor += 1;
          while (cursor < input.length && input[cursor] >= '0' && input[cursor] <= '9') cursor += 1;
          end = cursor;
        }
      }
      const text = input.slice(index, end);
      const value = Number(text);
      if (text === '.' || !Number.isFinite(value)) {
        throw new CalcError(`“${text}” is not a number.`);
      }
      tokens.push({ type: 'num', value });
      index = end;
      continue;
    }

    if (/[A-Za-z_]/.test(char) || char === 'π' || char === 'τ') {
      let end = index + 1;
      while (
        end < input.length &&
        (/[A-Za-z0-9_]/.test(input[end]) || input[end] === 'π' || input[end] === 'τ')
      ) {
        end += 1;
      }
      tokens.push({ type: 'name', value: input.slice(index, end) });
      index = end;
      continue;
    }

    throw new CalcError(`Unexpected “${char}”.`);
  }

  return tokens;
}

class Parser {
  private index = 0;

  constructor(private readonly tokens: Token[]) {}

  parse(): Node {
    const node = this.parseExpression(0);
    const token = this.tokens[this.index];
    if (token) throw new CalcError(`Unexpected “${token.value}”.`);
    return node;
  }

  private peek(): Token | undefined {
    return this.tokens[this.index];
  }

  private parseExpression(minPrecedence: number): Node {
    let left = this.parseUnary();

    for (;;) {
      const token = this.peek();
      if (!token) break;

      let op: string | null = null;
      let implicit = false;

      if (token.type === 'op' && PRECEDENCE[token.value] !== undefined) {
        op = token.value;
      } else if (
        token.type === 'num' ||
        token.type === 'name' ||
        (token.type === 'op' && token.value === '(')
      ) {
        op = '*';
        implicit = true;
      } else {
        break;
      }

      const precedence = PRECEDENCE[op];
      if (precedence < minPrecedence) break;

      if (op === '^') {
        this.index += 1;
        const right = this.parseExpression(precedence);
        left = { kind: 'binary', op: '^', left, right };
        continue;
      }

      if (!implicit) this.index += 1;
      const right = this.parseExpression(precedence + 1);
      left = { kind: 'binary', op: op as BinaryOp, left, right };
    }

    return left;
  }

  private parseUnary(): Node {
    const token = this.peek();
    if (token && token.type === 'op' && (token.value === '-' || token.value === '+')) {
      this.index += 1;
      const arg = this.parseExpression(UNARY_PRECEDENCE);
      return token.value === '-' ? { kind: 'unary', op: '-', arg } : arg;
    }
    return this.parsePrimary();
  }

  private parsePrimary(): Node {
    const token = this.peek();
    if (!token) throw new CalcError('The expression is incomplete.');

    if (token.type === 'num') {
      this.index += 1;
      return { kind: 'num', value: token.value };
    }

    if (token.type === 'name') {
      this.index += 1;
      const next = this.peek();
      if (next && next.type === 'op' && next.value === '(') {
        this.index += 1;
        const args: Node[] = [];
        const closing = this.peek();
        if (!(closing && closing.type === 'op' && closing.value === ')')) {
          for (;;) {
            args.push(this.parseExpression(0));
            const separator = this.peek();
            if (separator && separator.type === 'op' && separator.value === ',') {
              this.index += 1;
              continue;
            }
            break;
          }
        }
        const close = this.peek();
        if (!(close && close.type === 'op' && close.value === ')')) {
          throw new CalcError('Missing “)”.');
        }
        this.index += 1;
        return { kind: 'call', name: token.value, args };
      }
      return { kind: 'var', name: token.value };
    }

    if (token.type === 'op' && token.value === '(') {
      this.index += 1;
      const inner = this.parseExpression(0);
      const close = this.peek();
      if (!(close && close.type === 'op' && close.value === ')')) {
        throw new CalcError('Missing “)”.');
      }
      this.index += 1;
      return inner;
    }

    throw new CalcError(`Unexpected “${token.value}”.`);
  }
}

export function parseExpression(raw: string): Node {
  if (!raw.trim()) throw new CalcError('Add an expression.');
  if (raw.length > MAX_LINE_LENGTH) throw new CalcError('That expression is too long.');
  const tokens = tokenize(raw);
  if (tokens.length > 400) throw new CalcError('That expression is too complex.');
  return new Parser(tokens).parse();
}

export function variableNames(node: Node, out = new Set<string>()): Set<string> {
  switch (node.kind) {
    case 'var':
      out.add(node.name);
      break;
    case 'unary':
      variableNames(node.arg, out);
      break;
    case 'binary':
      variableNames(node.left, out);
      variableNames(node.right, out);
      break;
    case 'call':
      for (const arg of node.args) variableNames(arg, out);
      break;
    default:
      break;
  }
  return out;
}

function lookup(env: Env, locals: Record<string, number> | undefined, name: string): number {
  if (locals && Object.prototype.hasOwnProperty.call(locals, name)) {
    return locals[name];
  }
  if (Object.prototype.hasOwnProperty.call(env.vars, name)) {
    return env.vars[name];
  }
  const constant = CONSTANTS[name.toLowerCase()];
  if (constant !== undefined) return constant;
  throw new CalcError(`“${name}” is not defined.`);
}

function evaluateNode(
  node: Node,
  env: Env,
  locals: Record<string, number> | undefined,
  depth: number,
): number {
  if (depth > 64) throw new CalcError('Too much recursion.');

  switch (node.kind) {
    case 'num':
      return node.value;
    case 'var':
      return lookup(env, locals, node.name);
    case 'unary': {
      const value = evaluateNode(node.arg, env, locals, depth + 1);
      return node.op === '-' ? -value : value;
    }
    case 'binary': {
      const left = evaluateNode(node.left, env, locals, depth + 1);
      const right = evaluateNode(node.right, env, locals, depth + 1);
      switch (node.op) {
        case '+':
          return left + right;
        case '-':
          return left - right;
        case '*':
          return left * right;
        case '/':
          return left / right;
        case '%':
          return left % right;
        case '^':
          return Math.pow(left, right);
      }
      throw new CalcError('Unknown operator.');
    }
    case 'call': {
      const definition = env.funcs[node.name];
      if (definition) {
        if (definition.params.length !== node.args.length) {
          throw new CalcError(
            `“${node.name}” takes ${definition.params.length} ${
              definition.params.length === 1 ? 'argument' : 'arguments'
            }.`,
          );
        }
        const frame: Record<string, number> = locals ? { ...locals } : {};
        definition.params.forEach((param, index) => {
          frame[param] = evaluateNode(node.args[index], env, locals, depth + 1);
        });
        return evaluateNode(definition.body, env, frame, depth + 1);
      }

      const builtin = BUILTINS[node.name.toLowerCase()];
      if (!builtin) throw new CalcError(`“${node.name}” is not a function.`);
      if (node.args.length < builtin.min || node.args.length > builtin.max) {
        throw new CalcError(`“${node.name}” is used with the wrong number of arguments.`);
      }
      const args = node.args.map((arg) => evaluateNode(arg, env, locals, depth + 1));
      return builtin.run(args);
    }
    default:
      throw new CalcError('Unknown expression.');
  }
}

export function evaluate(node: Node, env: Env, locals?: Record<string, number>): number {
  return evaluateNode(node, env, locals, 0);
}

/** Builds a reusable sampler so plotting does not allocate at every sample. */
export function compilePlot(node: Node, env: Env, param: string): (value: number) => number {
  const locals: Record<string, number> = {};
  return (value: number) => {
    locals[param] = value;
    return evaluateNode(node, env, locals, 0);
  };
}

export function formatNumber(value: number): string {
  if (Number.isNaN(value)) return 'not a number';
  if (!Number.isFinite(value)) return value > 0 ? '∞' : '−∞';
  if (Object.is(value, -0)) return '0';

  const magnitude = Math.abs(value);
  if (magnitude !== 0 && (magnitude >= 1e12 || magnitude < 1e-6)) {
    return value.toExponential(6).replace(/\.?0+e/, 'e');
  }

  const rounded = Number(value.toPrecision(12));
  return String(rounded);
}

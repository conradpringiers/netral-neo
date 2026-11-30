import type { ProjectKind } from './types';

/** Site-only block types: their presence means the document is a Block, not a Doc. */
const SITE_ONLY_TYPES = new Set([
  'navbar',
  'hero',
  'features',
  'section',
  'cta',
  'footer',
  'pricing',
  'faq',
  'testimonials',
  'logos',
  'contact',
]);

/** Blocks that can appear at the top level of a site are not enough on their own
 *  (image, quote, stats and divider are valid in docs too). */

type RecordValue = Record<string, unknown>;

function isRecord(value: unknown): value is RecordValue {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function stripCodeFences(raw: string): string {
  const text = raw.trim();
  const fenced = text.match(/```[a-zA-Z0-9_-]*\s*\n?([\s\S]*?)```/);
  return (fenced ? fenced[1] : text).trim();
}

function parseJsonLoose(raw: string): unknown {
  const text = stripCodeFences(raw);
  try {
    return JSON.parse(text);
  } catch {
    // Be forgiving about an AI wrapping the JSON in prose: take the outermost object.
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(text.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function detectKind(value: unknown): ProjectKind | null {
  if (!isRecord(value)) return null;
  const explicit = value.kind;
  if (explicit === 'deck' || explicit === 'block' || explicit === 'doc') return explicit;
  if (Array.isArray(value.slides)) return 'deck';
  if (Array.isArray(value.blocks)) {
    const hasSiteSection = value.blocks.some(
      (block) =>
        isRecord(block) &&
        typeof block.type === 'string' &&
        SITE_ONLY_TYPES.has(block.type),
    );
    return hasSiteSection ? 'block' : 'doc';
  }
  if ('slides' in value) return 'deck';
  return null;
}

export type PreparedPaste =
  | { ok: true; contents: string; kind: ProjectKind; title: string }
  | { ok: false; error: string };

/**
 * Normalises whatever an external AI produced into a Netral JSON document.
 * It accepts the native JSON, with or without a code fence, and infers `kind`
 * when it is missing so the user can paste with as little friction as possible.
 */
export function preparePastedDocument(raw: string): PreparedPaste {
  if (!raw.trim()) return { ok: false, error: 'Paste a document first.' };

  let parsed = parseJsonLoose(raw);
  if (parsed === null) {
    return {
      ok: false,
      error:
        'That is not valid JSON. Paste the JSON of a .netdeck, .netblock or .netdoc document — see syntax.md for the format.',
    };
  }

  // A bare array of blocks is a common AI answer: wrap it in the envelope.
  if (Array.isArray(parsed)) {
    parsed = { format: 'netral', version: 1, blocks: parsed };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'The pasted document must be a JSON object.' };
  }

  const kind = detectKind(parsed);
  if (!kind) {
    return {
      ok: false,
      error:
        'Netral could not detect the document type. Add "kind": "deck", "block" or "doc" (or a "slides" / "blocks" array).',
    };
  }

  const title =
    typeof parsed.title === 'string' && parsed.title.trim()
      ? parsed.title
      : kind === 'deck'
        ? 'Pasted deck'
        : kind === 'block'
          ? 'Pasted block'
          : 'Pasted doc';

  const normalized = { ...parsed, format: 'netral', version: 1, kind, title };
  return { ok: true, contents: JSON.stringify(normalized, null, 2), kind, title };
}

# Netral document syntax

This is the complete format accepted by **Paste with AI** (the ✨ button on the
home screen). A document is a single JSON object. Netral can open it directly,
detects whether it is a deck, a block or a doc, and keeps it outside the vault
until you choose **Add to vault**.

The same JSON is what a `.netdeck`, `.netblock` or `.netdoc` file contains, so
anything described here can also be dropped onto the home screen.

- [The envelope](#the-envelope)
- [Rich text and inline HTML](#rich-text-and-inline-html)
- [Images](#images)
- [Themes](#themes)
- [Decks](#decks)
- [Docs and blocks](#docs-and-blocks)
- [Block catalogue](#block-catalogue)
- [Complete examples](#complete-examples)
- [Prompt for an external AI](#prompt-for-an-external-ai)
- [What Netral is forgiving about](#what-netral-is-forgiving-about)

---

## The envelope

```json
{
  "format": "netral",
  "version": 1,
  "kind": "doc",
  "title": "A quiet plan",
  "theme": "modern",
  "slides": [],
  "blocks": []
}
```

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `format` | `"netral"` | recommended | Added automatically on paste if missing. |
| `version` | `1` | recommended | Added automatically on paste if missing. |
| `kind` | `"deck" \| "block" \| "doc"` | yes\* | \*Inferred if missing: a `slides` array means `deck`; otherwise site-only block types mean `block`; otherwise `doc`. |
| `title` | string | yes | Shown in the home list and used as the file name. |
| `theme` | string | no | One of the theme ids below. Defaults to `modern`. |
| `id` | string | no | Generated if missing. |
| `createdAt` | ISO date string | no | Generated if missing. |
| `updatedAt` | ISO date string | no | Generated if missing. |
| `slides` | array | decks only | Slides, in order. Ignored for docs/blocks. |
| `blocks` | array | docs/blocks only | Blocks, in order. Ignored for decks. |

Every slide, block, column and list row also has an optional `id`. Ids must be
unique; duplicates are replaced automatically. You can omit them entirely.

## Rich text and inline HTML

Fields that render text (titles, paragraphs, quotes, feature text, etc.) accept a
small subset of inline HTML. Everything else is stripped when the document is
opened or exported.

| Allowed | Result |
| --- | --- |
| `<strong>` or `<b>` | bold |
| `<em>` or `<i>` | italic |
| `<u>` | underline |
| `<s>` or `<strike>` | strikethrough |
| `<code>` | inline code |
| `<mark>` | highlight |
| `<a href="…">` | link (`http:`, `https:`, `mailto:`, `tel:` or `#anchor`) |
| `<br>` | line break |
| `<span style="…">` | limited inline styling |

> Use entities for literal characters: `&amp;`, `&lt;`, `&gt;`, `&quot;`.
> In JSON, escape `"` as `\"` and newlines as `\n`.
>
> Prefer inline HTML over Markdown. A literal `**bold**` stays as text.

## Images

An image is:

```json
{ "src": "https://example.com/photo.jpg", "alt": "Optional description", "caption": "Optional caption" }
```

`src` can be:

| Source | Stored in the document? | Notes |
| --- | --- | --- |
| `https://…` or `http://…` | **No** | The image stays on its server and is fetched when the page is displayed or exported. Keep the URL stable. |
| `data:image/…;base64,…` | Yes | Uploaded files. Exports move these into `assets/img/` as real files. |

An online image is just a URL — nothing is copied. That keeps documents small and is perfect for AI-written documents. Hotlink protection, CORS proxies and disappearing files are the host's responsibility: if the server blocks the request, the image will be broken.

For AI-generated documents, prefer **online `https://` URLs** (or omit `image` fields entirely). Use `data:` only when you have actual image bytes.

`src` must be an `http(s)://`, `data:image/…`, or `blob:` URL. Anything else is dropped. Empty image blocks are skipped.

Example with an online image:

```json
{
  "type": "image",
  "image": {
    "src": "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1600",
    "alt": "A quiet mountain road",
    "caption": "Photo: Unsplash"
  }
}
```

## Themes

| Id | Name | Character |
| --- | --- | --- |
| `modern` | Modern | Clean Bricolage, soft surfaces |
| `minimal` | Minimal | Inter, nothing extra |
| `editorial` | Editorial | Warm paper, Fraunces + Newsreader |
| `tide` | Tide | Flat, modern sans, hero-only dots |
| `noir` | Noir | Black, brass, tight sans |
| `midnight` | Midnight | Dark, Space Grotesk, fixed grid |
| `terminal` | Terminal | TUI, mono, scanlines, green borders |
| `bloom` | Bloom | Playful bento, Bricolage, pastel cards |
| `swiss` | Swiss | Uppercase, rules, signal red |

Older ids are migrated automatically: `latte → editorial`, `ocean → tide`,
`aurora → tide`, `sunset → bloom`.

---

## Decks

A deck is an ordered list of slides. Each slide is a small document with its own
title and blocks.

```json
{
  "kind": "deck",
  "title": "Quarterly review",
  "theme": "editorial",
  "slides": [
    {
      "title": "Quarterly review",
      "layout": "cover",
      "blocks": [
        { "type": "text", "text": "Where we are, and where we are going." }
      ]
    },
    {
      "title": "What we shipped",
      "layout": "content",
      "blocks": [
        { "type": "bullets", "items": [
          { "text": "New editor foundations" },
          { "text": "Faster exports" }
        ]}
      ]
    }
  ]
}
```

### Slide fields

| Field | Type | Notes |
| --- | --- | --- |
| `title` | string | The slide title. |
| `layout` | `"cover" \| "content" \| "section"` | Default `content`. `cover` centres the title; `section` is a statement slide. |
| `blocks` | array | Any content block below. |
| `background` | object \| omitted | `{ "image": {…}, "overlay": 0.62 }`. `overlay` is `0`–`1`; dark themes darken, light themes lighten. |

A deck with no slides gets one blank cover slide. Content is auto-fitted inside
the 16:9 frame in presentation and export.

---

## Docs and blocks

A **doc** is a long-form page; a **block** is a one-page website. They share the
same `blocks` array. The difference is content and intent:

- A doc typically uses `heading`, `text`, lists, tables, quotes, images,
  callouts, columns, charts…
- A block typically uses site sections: `navbar`, `hero`, `features`, `section`,
  `pricing`, `faq`, `testimonials`, `logos`, `contact`, `cta`, `footer`, plus
  content blocks used at the top level or inside a `section`.

```json
{
  "kind": "block",
  "title": "Northwind",
  "theme": "tide",
  "blocks": [
    { "type": "navbar", "brand": "Northwind", "links": [
      { "label": "Product", "href": "#product" },
      { "label": "Pricing", "href": "#pricing" }
    ], "action": "Get started" },
    { "type": "hero", "eyebrow": "Now available", "title": "Make something people remember.",
      "subtitle": "A calm place to shape your next idea.",
      "primaryLabel": "Get started", "secondaryLabel": "Learn more", "image": null },
    { "type": "footer", "brand": "Northwind", "tagline": "Made with Netral.",
      "links": [{ "label": "Contact", "href": "#contact" }] }
  ]
}
```

---

## Block catalogue

### Content blocks

#### `text`

```json
{ "type": "text", "text": "A paragraph with a <strong>bold</strong> word.", "align": "center" }
```

`align` is optional; only `"center"` changes anything.

#### `heading`

```json
{ "type": "heading", "level": 2, "text": "A section heading" }
```

`level` is `1`, `2` or `3`. Default `1`. Optional `align`.

#### `bullets`, `numbers`, `todo`

```json
{ "type": "bullets", "items": [{ "text": "First" }, { "text": "Second" }] }
{ "type": "numbers", "items": [{ "text": "Step one" }, { "text": "Step two" }] }
{ "type": "todo", "items": [
  { "text": "Draft", "checked": true },
  { "text": "Review" }
]}
```

Each item is `{ "text": string, "checked"?: boolean }`. `checked` is only used by
`todo`.

#### `quote`

```json
{ "type": "quote", "text": "Simplicity is hard work.", "author": "Someone" }
```

#### `divider`

```json
{ "type": "divider" }
```

#### `image`

```json
{ "type": "image", "image": { "src": "https://example.com/photo.jpg", "alt": "A view", "caption": "Optional" } }
```

#### `callout`

```json
{ "type": "callout", "text": "Remember to save.", "icon": "💡", "tone": "accent" }
```

`tone` is `"neutral"` (default) or `"accent"`. `icon` is short text/emoji.

#### `stats`

```json
{ "type": "stats", "items": [
  { "value": "3×", "label": "Faster" },
  { "value": "100%", "label": "Local" }
]}
```

#### `columns`

```json
{ "type": "columns", "columns": [
  { "blocks": [{ "type": "text", "text": "Left" }] },
  { "blocks": [{ "type": "text", "text": "Right" }] }
]}
```

Columns can contain any blocks and can be nested up to 4 levels.

#### `table`

```json
{ "type": "table",
  "header": ["Name", "Role"],
  "rows": [
    { "cells": ["Ada", "Math"] },
    { "cells": ["Grace", "Code"] }
  ]
}
```

`rows[].cells` are padded/truncated to the header length.

#### `chart`

```json
{ "type": "chart", "variant": "bar", "title": "Revenue",
  "items": [
    { "label": "Q1", "value": 24 },
    { "label": "Q2", "value": 38 }
  ]
}
```

`variant` is `"bar"`, `"line"` or `"donut"`. Values may be numbers or numeric
strings.

#### `timeline`

```json
{ "type": "timeline", "items": [
  { "marker": "2023", "title": "The beginning", "text": "First version." },
  { "marker": "2025", "title": "What is next", "text": "A bigger product." }
]}
```

#### `cards`

```json
{ "type": "cards", "columns": 3, "items": [
  { "icon": "✦", "title": "Simple", "text": "Everything is a block." },
  { "icon": "◈", "title": "Fast", "text": "No setup." }
]}
```

`columns` is `2` or `3`.

#### `code`

```json
{ "type": "code", "language": "ts", "code": "const answer = 42;" }
```

Rendered as-is, without syntax highlighting.

#### `people`

```json
{ "type": "people", "items": [
  { "name": "Ada Lovelace", "role": "Research" },
  { "name": "Grace Hopper", "role": "Engineering" }
]}
```

#### `progress`

```json
{ "type": "progress", "items": [
  { "label": "Design", "value": 82 },
  { "label": "Writing", "value": 45 }
]}
```

#### `gallery`

```json
{ "type": "gallery", "columns": 2, "items": [
  { "image": { "src": "https://example.com/one.jpg" } },
  { "image": { "src": "https://example.com/two.jpg" } }
]}
```

`columns` is `2` or `3`. Items without a valid image appear as empty slots.

#### `comparison`

```json
{ "type": "comparison",
  "leftTitle": "Before",
  "rightTitle": "After",
  "left": [{ "text": "Manual" }, { "text": "Slow" }],
  "right": [{ "text": "Automatic" }, { "text": "Fast" }]
}
```

#### `kpi` (legacy)

```json
{ "type": "kpi", "value": "3×", "label": "Faster", "note": "Optional context." }
```

Still supported when pasted, but no longer offered in the insert menu.

### Site sections

These are meant for `kind: "block"`, though they also render inside docs.

#### `navbar`

```json
{ "type": "navbar", "brand": "Northwind",
  "links": [
    { "label": "Product", "href": "#product" },
    { "label": "About", "href": "#about" }
  ],
  "action": "Get started"
}
```

#### `hero`

```json
{ "type": "hero",
  "eyebrow": "Now available",
  "title": "Make something people remember.",
  "subtitle": "A calm, focused place to shape your next idea.",
  "primaryLabel": "Get started",
  "secondaryLabel": "Learn more",
  "image": { "src": "https://example.com/hero.jpg", "alt": "Product view" }
}
```

`image` can be `null`, an online image object, or a data-URL image object.

#### `features`

```json
{ "type": "features", "title": "Built around what matters",
  "subtitle": "Three reasons this works.",
  "items": [
    { "icon": "✦", "title": "Simple by default", "text": "Everything is a block." },
    { "icon": "◈", "title": "Fast to shape", "text": "Drag, drop and type." }
  ]
}
```

#### `section`

```json
{ "type": "section", "tone": "muted", "blocks": [
  { "type": "heading", "level": 2, "text": "A section with room to breathe" },
  { "type": "text", "text": "Mix text, images, quotes and columns." }
]}
```

`tone` is `"plain"` (default), `"muted"` or `"accent"`. Inside a section you can
use any content block.

#### `cta`

```json
{ "type": "cta", "title": "Ready when you are.",
  "text": "Take the next step. It only takes a minute.",
  "buttonLabel": "Start now" }
```

#### `footer`

```json
{ "type": "footer", "brand": "Northwind", "tagline": "Made with Netral.",
  "links": [
    { "label": "Privacy", "href": "#" },
    { "label": "Contact", "href": "#" }
  ]
}
```

#### `pricing`

```json
{ "type": "pricing", "title": "Simple pricing",
  "subtitle": "Start free. Upgrade when it earns it.",
  "plans": [
    {
      "name": "Starter",
      "price": "$0",
      "period": "forever",
      "blurb": "For trying things out.",
      "features": [{ "text": "Unlimited docs" }, { "text": "Local files" }],
      "action": "Start free",
      "featured": false
    },
    {
      "name": "Studio",
      "price": "$12",
      "period": "per month",
      "blurb": "For people who ship.",
      "features": [{ "text": "Everything in Starter" }, { "text": "PDF export" }],
      "action": "Choose Studio",
      "featured": true
    }
  ]
}
```

`featured: true` highlights one plan.

#### `faq`

```json
{ "type": "faq", "title": "Questions, answered",
  "subtitle": "The short version.",
  "items": [
    { "question": "Where are my files stored?", "answer": "In the folder you chose." },
    { "question": "Do I need an account?", "answer": "No." }
  ]
}
```

#### `testimonials`

```json
{ "type": "testimonials", "title": "What people say",
  "subtitle": "A few words from people who use it every day.",
  "items": [
    { "quote": "It disappears and lets me think.", "name": "Maya Chen", "role": "Designer" }
  ]
}
```

#### `logos`

```json
{ "type": "logos", "title": "Trusted by teams at",
  "items": [{ "name": "Northwind" }, { "name": "Halo" }]
}
```

#### `contact`

```json
{ "type": "contact", "title": "Let’s talk.",
  "text": "Tell me what you are building. I read everything.",
  "email": "hello@example.com",
  "action": "Send an email" }
```

---

## Complete examples

### Minimal doc

```json
{
  "format": "netral",
  "version": 1,
  "kind": "doc",
  "title": "Meeting notes",
  "theme": "minimal",
  "blocks": [
    { "type": "heading", "level": 1, "text": "Meeting notes" },
    { "type": "text", "text": "A short record of what was said and what happens next." },
    { "type": "heading", "level": 2, "text": "Agenda" },
    { "type": "numbers", "items": [
      { "text": "Context" },
      { "text": "Decisions" },
      { "text": "Next steps" }
    ]},
    { "type": "callout", "icon": "✓", "tone": "accent", "text": "Owner: assign one before leaving." }
  ]
}
```

### Minimal block

```json
{
  "format": "netral",
  "version": 1,
  "kind": "block",
  "title": "Halo",
  "theme": "bloom",
  "blocks": [
    { "type": "navbar", "brand": "Halo",
      "links": [{ "label": "Features", "href": "#features" }],
      "action": "Try it" },
    { "type": "hero", "title": "Everything you need. Nothing you do not.",
      "subtitle": "A small, fast tool that gets out of your way.",
      "primaryLabel": "Start", "secondaryLabel": "See how it works" },
    { "type": "features", "title": "Built around what matters",
      "items": [
        { "icon": "✦", "title": "Simple", "text": "One calm workspace." },
        { "icon": "◈", "title": "Fast", "text": "No setup, no waiting." }
      ]},
    { "type": "pricing", "title": "Pricing", "plans": [
      { "name": "Free", "price": "$0", "period": "forever", "features": [{ "text": "Everything you need" }], "action": "Start", "featured": true }
    ]},
    { "type": "footer", "brand": "Halo", "links": [{ "label": "Contact", "href": "#" }] }
  ]
}
```

### Minimal deck

```json
{
  "format": "netral",
  "version": 1,
  "kind": "deck",
  "title": "A tiny deck",
  "theme": "editorial",
  "slides": [
    { "title": "A tiny deck", "layout": "cover",
      "blocks": [{ "type": "text", "text": "One clear idea, told well." }] },
    { "title": "The problem", "layout": "content",
      "blocks": [
        { "type": "bullets", "items": [{ "text": "Too many tools" }, { "text": "Too much setup" }] }
      ]}
  ]
}
```

---

## Prompt for an external AI

Copy this into the AI you are using. Replace the brief at the end.

```text
You are writing a Netral document. Output ONLY one valid JSON object — no
Markdown fence, no commentary.

Follow the schema in syntax.md:
- "kind" is "deck", "block" or "doc".
- "title" and "theme" are strings. Use one of: modern, minimal, editorial,
  tide, noir, midnight, terminal, bloom, swiss.
- Decks use "slides": [{ "title", "layout": "cover|content|section", "blocks": [] }].
- Docs and blocks use "blocks": [].
- Every block is an object with a "type" and the fields documented for it.
- Text fields accept only the inline HTML subset: strong, em, u, s, code,
  mark, a, br, span.
- Image "src" may be an online https:// URL (recommended: nothing is stored)
  or a data:image base64 URL. Use online URLs for real photos; omit images
  when you do not have one. Hotlinking may be blocked by some hosts.
- Do not invent block types or fields.

Write a <deck|block|doc> titled "<title>" in the "<theme>" theme.

Brief:
<what the document should say>
```

---

## What Netral is forgiving about

- **Code fences are fine.** ```` ```json … ``` ```` is stripped automatically.
- **Prose around the JSON is fine** if there is one outer `{ … }` object.
- **A bare array** is treated as `blocks` and wrapped in the envelope.
- **Missing `kind`** is inferred from `slides`, or from site-only block types.
- **Missing ids** are generated. Duplicate ids are replaced.
- **Missing `format` / `version` / dates** are filled in.
- **Unknown block types are skipped** rather than breaking the document.
- **Old theme names** are migrated automatically.
- **Online image URLs are kept as links.** They are not downloaded or inlined;
  the exported folder references the original URL. Uploaded (data URL) images
  are written to `assets/img/`.
- **Wrong field types fall back to defaults** (for example, an unknown chart
  `variant` becomes `bar`; an unknown `tone` becomes `plain`).

If the pasted text is not valid JSON, Netral shows the reason in the dialog
instead of opening a broken document.

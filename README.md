# Netral Neo

**A quiet, local-first suite for decks, blocks and docs — plus a calculator.**

[![Tauri 2](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)](https://v2.tauri.app)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Local first](https://img.shields.io/badge/local--first-no%20account-3b8f5a)](https://github.com/conradpringiers/netral-neo)
[![Version](https://img.shields.io/badge/version-1.0.2-2f6fed)](https://github.com/conradpringiers/netral-neo/releases)

Netral Neo is a complete rethink of [Netral](https://github.com/conradpringiers/Netral-Apps). There is no code editor and no syntax to learn — just blocks, drag and drop, and a folder you own. It is built as a desktop app with Tauri 2 and also runs in the browser.

![Netral home](assets/screens/home.png)

## Contents

- [The idea](#the-idea)
- [Written by AI](#written-by-ai)
- [Starting anything](#starting-anything)
- [Calc](#calc)
- [Themes](#themes)
- [Images](#images)
- [Exam mode](#exam-mode)
- [What is in this first version](#what-is-in-this-first-version)
- [Getting started](#getting-started)
- [The vault](#the-vault)
- [Architecture](#architecture)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Export & portability](#export--portability)
- [What is next](#what-is-next)

## The idea

One small, fast app with four tools that feel like one:

- **Deck** — a slide rail, a 16:9 canvas and a presentation mode.
- **Block** — a one-page website assembled from sections (navbar, hero, features, CTA, footer…).
- **Doc** — a calm, Notion-like page for long-form writing.
- **Calc** — a GeoGebra-like scratchpad that evaluates expressions and plots functions.

Everything is a block. Type `/` to insert one, drop an image on the page, drag blocks by their handle, and change the whole look with a theme. No panels, no inspectors, no code.

Nine new elements are available everywhere: **tables, charts, timelines, cards, code, people, progress bars, galleries and comparisons**. Tables are edited in place with a row/column menu, any block can be placed side by side with another, decks add slide backgrounds with a readable overlay, and a presentation mode with an overview grid and a black screen.

| Deck | Block |
| --- | --- |
| ![Deck editor](assets/screens/deck.png) | ![Block editor](assets/screens/block.png) |

![Doc editor](assets/screens/doc.png)

![New elements](assets/screens/doc-elements.png)

## Written by AI

Netral can open a document written elsewhere. Open **New → Paste with AI**, paste the JSON an external AI produced, and Netral **detects whether it is a deck, a block or a doc**, then opens it in the editor. Nothing is added to your vault until you choose **Add to vault**.

It accepts the native Netral format directly, with or without a Markdown code fence, and infers the kind when it is missing. A focused syntax reference — every field, every block type, every theme, inline HTML rules, **online image URLs**, complete examples and a ready-to-use AI prompt — lives in **[syntax.md](syntax.md)**.

![Paste with AI](assets/screens/ai-import.png)

## Starting anything

New decks, blocks and docs start with a choice instead of a sample. Begin completely blank — just a title and an empty page — or open the template gallery and pick one of three ready-made layouts per tool. A template opens in the editor like any other file, with its own theme and content, ready to change.

| Blank or template | Template gallery |
| --- | --- |
| ![Start chooser](assets/screens/start-chooser.png) | ![Template gallery](assets/screens/start-gallery.png) |

## Calc

A fast, GeoGebra-like scratchpad. Type one expression per line — results line up beside it and functions are drawn on a 2D plane.

```text
1 + 1          = 2
z = 3          z = 3
y = 1 + z      y = 4
f(x) = x^2+3   f(x)  · plotted
x^2+y^2 = 25   curve
```

- Arithmetic, powers, parentheses and implicit multiplication (`2x`, `2(x + 1)`, `2sin(x)`).
- Variables (`z = 3`), user functions (`f(x) = …`), functions of `x` (`sin(x)`, `y = x^2`) and **implicit equations** (`x^2 + y^2 = 25`).
- Built-ins: `sqrt`, `cbrt`, `abs`, `ln`, `log`, `exp`, trigonometry, `min`, `max`, `mod`, `pow`…
- **Trace mode**: hover the plane to read exact coordinates and snap to the nearest curve.
- **Table of values**: inspect every plotted function across the visible range.
- **Numeric tools**: derivative at a point, definite integrals and real roots, from the toolbar.
- Pan with a drag, zoom with the wheel, and reset from the plane header. Drag the divider to give either side more room (arrow keys work too, double-click resets it, and your split is remembered). Bad input shows an inline error and never breaks the page.
- Nothing is written to disk — Calc is a scratchpad, not a document.

![Calc](assets/screens/calc.png)

## Themes

A theme is more than a colour palette. It changes the type, the case of titles and labels, the shape of cards, the background texture and a few small details that give a document its voice. There are nine, and they are deliberately different.

**Modern** · **Minimal** · **Editorial** · **Tide** · **Noir** · **Midnight** · **Terminal** · **Bloom** · **Swiss**

- Editorial merges the old warm-paper looks into one confident serif identity.
- Tide replaces Ocean and Aurora with a flat, modern sans theme; its dotted field lives only in the hero and fades out from the centre.
- Noir is black tie: a tight sans display, brass hairlines and a quiet dark page.
- Midnight is an electric Space Grotesk theme on a subtle, fixed grid, with backed cards instead of floating ones.
- Terminal is a real TUI: mono type, fixed scanlines, bracketed buttons and square green-bordered cards.
- Bloom is a playful bento: bouncy Bricolage, pastel card colours and a soft gradient ground.
- Modern keeps its Bricolage voice but drops the heavy card shadows for a quieter, flatter surface.

![Themes](assets/screens/themes.png)

## Images

Every image field — image blocks, hero media, gallery slots and slide backgrounds — offers two sources:

- **Upload from computer** → the image is stored inside the document as a data URL, so the file stays self-contained.
- **Use an image URL** → the image is **not stored**. Netral keeps the `https://…` address and fetches it live, in the app and in exports. Documents stay small and AI-written documents can reference real photos without embedding bytes.

Online images are linked, not downloaded. If a host blocks hotlinking or the image disappears, the page shows a broken image. Exports keep the URL as-is; uploaded images are written to `assets/img/`.

![Image source](assets/screens/image-source.png)

## Exam mode

A focused writing mode for docs. It hides the window chrome, the toolbar and the rail, leaving only the page, a quiet word count and one way out.

![Exam mode](assets/screens/exam.png)

## What is in this first version

**Foundations**

- First-run onboarding: choose a folder for your Netral vault. Projects are plain files inside it — no database, no account, no cloud.
- Home screen with a chronological, searchable file list, kind filters and the icon of each tool.
- Drop a `.netdeck`, `.netblock` or `.netdoc` file anywhere to open it **without** adding it to your vault. Add it later in one click.
- Add an image by uploading it **or by pasting an online image URL**; online images are linked, never copied.
- New projects open with a blank/template chooser. The gallery builds the project with the chosen theme and content on the same file — nothing extra is stored.
- A built-in calculator lives in the same window, without creating a file.
- Custom window chrome: a rounded, transparent window on desktop with discreet controls and light/dark/system appearance.
- Every document autosaves. Saves are atomic (temp file + rename) and deletes go to `.netral/trash` instead of vanishing.
- A portable rendering engine that is completely independent from the editor and reused by the app, the HTML exports and the print/PDF view.
- **Exam mode** for docs, with a live word count in the menu and on screen.
- Markdown shortcuts that feel invisible: `#` headings, `-` lists, `1.` numbered lists, `>` quotes, `[]` to-dos, and `**bold**`, `*italic*`, `~~strike~~`, `` `code` `` inline.
- `Shift + Enter` for a soft line break inside the same block; `Enter` on a title moves straight into the content.
- `Enter` on an empty list item leaves the list and continues as normal text — no dead ends.
- Slash menu anchored below the caret, compact and keyboard-first.

**Deck**

- Keynote/PowerPoint-style slide rail with live thumbnails, drag reordering, duplication and cover/content/statement layouts.
- Delete a slide from the red cross in the corner of its thumbnail.
- **Slide backgrounds**: choose an image and tune an overlay that automatically darkens (dark themes) or lightens (light themes) it so text stays readable.
- Edit a slide as a mini-document: title, rich text, lists, quotes, images, stats, columns, callouts, charts, tables and the other new elements.
- **Place any block beside another** from its `⋯` menu, then keep adding blocks in either column.
- **Long slides stay editable**: when the content no longer fits, the slide body scrolls while editing so every block (and its add/drag/options controls) remains reachable.
- Automatic text fitting in presentation and export.
- **Presentation mode** with an auto-hiding control bar, slide overview grid (`G`), black screen (`B`), fullscreen (`F`), keyboard navigation and a progress bar.

**Block**

- Block sections: navbar, hero, features, text section, pricing, FAQ, testimonials, logos, contact, stats, image, quote, cards, timeline, chart, gallery, call-to-action, divider and footer.
- **Adding a section asks for its type**: the rail opens a grouped menu of structure and content blocks instead of dropping a generic placeholder.
- Every new element (cards, timelines, charts, galleries, comparisons) works inside site sections too, and top-level content blocks share the same gutter as full sections.
- Inline editing of every label, heading, feature and link, plus adding/removing cards, plans, questions and links.
- Desktop / tablet / phone preview using container queries (the same responsive rules apply to exports).
- **Preview mode** renders the exact static page used by the export — no editor chrome.
- Section reordering from the rail or the block handle, and three section backgrounds.
- Links, buttons and navigation share one scoped style system, so the static page has no stray underlines or washed-out hover colours.
- Motion is part of the render: buttons lift, cards settle, images breathe and navigation underlines grow, with `prefers-reduced-motion` respected.

**Doc**

- Block editor with headings, text, bulleted/numbered/to-do lists, quotes, dividers, images, callouts, stats, tables and 2/3 columns.
- **Tables are managed in place**: the `⋯` menu in any header adds or removes a column, and the one on each row adds or removes a row — no toolbar below the table.
- Outline rail with headings and a live word count.
- **Find and replace** across the whole document (`⌘/Ctrl + F`), with match count and match-case.
- Inline formatting toolbar (bold, italic, underline, strikethrough, highlight, links, clear formatting).

**Calc**

- A three-pane scratchpad: expressions, aligned results and a 2D cartesian plane, with a draggable divider between them.
- Variables, functions, implicit equations, implicit multiplication and safety guards around every expression.
- Trace mode, a table of values, and numeric derivative/integral/root tools.
- Drag to pan, wheel to zoom, double-click to reset; inline errors keep the editor alive.

**Everywhere**

- Gutter with add, drag and block options, kept fully beside the text.
- **Paste with AI**: drop in JSON from an external AI, detect the document kind and open it without touching the vault.
- Nine themes with distinct typography, case, shape, texture and detail — from Modern and Editorial to Terminal and Swiss.
- Undo/redo at the document level, autosave status, keyboard shortcuts.
- Exports:
  - **Print / PDF preview** with correct page sizes (landscape slides, one per page).
  - **A real website bundle**: `index.html`, `styles.css`, `app.js` (decks/docs) and an `assets/` folder for fonts and uploaded images. On desktop Netral writes a folder; in the browser it downloads a `.zip`.
  - Online images stay linked to their original URL, so a page can use live photos without bloating the export.

> Luate is intentionally not part of Neo yet.

## Getting started

Requirements: Node.js 20+, Rust (stable) and the [Tauri 2 prerequisites](https://v2.tauri.app/start/prerequisites/) for your platform. On Debian/Ubuntu that means `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `libsoup-3.0-dev`, `librsvg2-dev` and `build-essential`.

```bash
npm install

# Desktop app (recommended)
npm run tauri:dev

# Browser preview
npm run dev
```

In the browser, Chrome/Edge can connect a real folder through the File System Access API. Open `http://localhost:5173/?demo=1` (or use the **Try the browser demo** button) for an in-memory demo vault that works in any browser.

### Build

```bash
npm run build          # type-check + build the frontend
npm run tauri:build    # native installers (deb/AppImage, .app, .msi…)
```

## The vault

On first launch Netral asks for a folder. It creates a hidden `.netral/` directory there for its marker and its trash, and leaves everything else alone.

| Extension | Tool | Contents |
| --- | --- | --- |
| `.netdeck` | Deck | JSON document with slides and blocks |
| `.netblock` | Block | JSON document with site sections |
| `.netdoc` | Doc | JSON document with blocks |

Files are readable JSON and safe to version with Git. The file name is the visible title; renaming the title in the editor renames the file (collisions get a ` 2` suffix). The list is built from the filesystem, so hand-added files show up immediately. The complete format — every envelope field and block type — is documented in **[syntax.md](syntax.md)**.

A document looks like this:

```json
{
  "format": "netral",
  "version": 1,
  "kind": "deck",
  "title": "Quarterly review",
  "theme": "editorial",
  "slides": [
    {
      "id": "s1",
      "title": "Quarterly review",
      "layout": "cover",
      "blocks": [{ "id": "b1", "type": "text", "text": "Where we are, and where we are going." }]
    }
  ],
  "blocks": []
}
```

Legacy Netral 2.x `.net*` text files are detected and reported clearly rather than corrupted.

## Architecture

```text
src/
  app/          Window chrome, onboarding, home, screen routing
  calc/         Expression parser, evaluator and the 2D plot plane
  editor/       Block editor, slash menu, markdown, inline formatting, deck/doc/block editors
  renderer/     Pure rendering engine (no editor or Tauri imports)
  exporter/     Export bundles (server-rendered React, separate CSS/JS, assets)
  model/        Document types, factories, templates, parser/normalizer, themes
  host/         Vault abstraction: Tauri commands or browser File System Access
  state/        Zustand store (autosave, history, navigation, exam mode, toasts)
  styles/       Design tokens + app chrome + renderer CSS (renderer.css is inlined in exports)
  lib/          Small utilities and HTML sanitization

src-tauri/
  src/vault.rs  Vault scanning, atomic reads/writes, rename, trash, images, exports
  src/lib.rs    Tauri setup and command registration
```

Two decisions keep the app flexible:

1. **The renderer is isolated.** `src/renderer` knows nothing about editing, files or Tauri. It takes a document JSON and renders it to React. The editor supplies an adapter for editable fields; the exporter renders the same components with `react-dom/server`. That is also why a future web player or PDF service can reuse it.
2. **The filesystem is behind a host interface.** `src/host/types.ts` defines the vault contract. Tauri fulfils it with Rust commands (atomic saves, path guarding, trash); the browser fulfils it with the File System Access API or an in-memory demo.

Themes are plain data (`src/model/themes.ts`). All document styling is driven by `--nr-*` CSS variables set inline on the rendered root, so an exported file carries its theme with it.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `⌘/Ctrl + K` | Search the vault |
| `⌘/Ctrl + S` | Save now |
| `⌘/Ctrl + Z` · `⇧ + Z` | Undo / redo |
| `/` at the start of an empty block | Open the block menu |
| `↑` `↓` `↵` | Navigate and choose in the slash menu |
| `F5` or `⌘/Ctrl + ↵` | Present a deck |
| `←` `→` / `Esc` | Navigate / exit a presentation |
| `Shift + ↵` | Soft line break in the same block |
| `↵` on a doc, slide or project title | Move into the content |
| `↵` on an empty list item | Leave the list, continue as text |
| `⌘/Ctrl + F` | Find and replace in a doc |
| `G` / `B` / `F` in a presentation | Overview / black screen / fullscreen |
| `↵` / `↑` `↓` in Calc | New line / move between lines |

## Export & portability

- **Print / PDF** opens a print preview with a correctly sized page (`297×167 mm` landscape for slides, A4 for docs and blocks). The system print dialog can save a real PDF.
- **Website export** writes a clean bundle instead of one giant file:
  - `index.html` — the page or the slideshow player
  - `styles.css` — all theme, app and page CSS
  - `app.js` — the deck player or the doc print button (only when needed)
  - `assets/img/` — uploaded images, deduplicated by content
  - `assets/fonts/` — the exact font files used by the theme
  - `README.txt` — a short note about the bundle
- On desktop, the bundle is written to a new folder inside the folder you choose. In the browser, it downloads as a `.zip`.
- Online image URLs are kept in the HTML as links; they are not downloaded. Uploaded images are extracted as real files, so the bundle needs no network request for them.
- The same renderer powers the in-app preview, the site's Preview mode and the exported file, so what you see is what the file contains.

![Site preview](assets/screens/site-preview.png) ![Exported site](assets/screens/site-export.png)

## What is next

- Luate (exams/quizzes), rebuilt without the code editor.
- Image controls: resize, crop, focal point and alignment.
- Moving blocks between columns and between slides.
- A hosted player for decks/blocks, sharing links, and a PDF backend.
- “Save as template”, a personal block library, and a theme editor.
- Custom themes and a plugin surface for new blocks.

## Notes

- This is release **1.0.2**. The file format is versioned (`version: 1`) and normalized defensively on open, so older files keep working as the editor grows. Theme ids from older files are migrated automatically (Latte → Editorial, Ocean/Aurora → Tide, Sunset → Bloom).
- Netral is designed for desktop. The browser build is intentionally a companion: Chrome/Edge can write to a folder, while other browsers fall back to the in-memory demo.
- No account, telemetry or network dependency is required to edit. Exports embed fonts and uploaded images; only **online image URLs** require a connection, by design.
- Calc never creates or modifies a vault file; leaving it discards the scratchpad.
- The More menu is tool-aware: presentations can start from it, docs expose exam mode and word count, blocks show their section count.
- See [CHANGELOG.md](CHANGELOG.md) for the release history.

---

Built with React, TypeScript, Vite and Tauri 2. Icons by [Lucide](https://lucide.dev). Typefaces: Inter, Newsreader, Fraunces, Bricolage Grotesque, Space Grotesk and JetBrains Mono (SIL Open Font License).

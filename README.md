<p align="center">
  <img src="assets/icon-source.png" alt="Netral Neo" width="88" />
</p>

<h1 align="center">Netral Neo</h1>

<p align="center"><strong>Decks, websites and docs — built by dragging blocks, not writing code.</strong></p>

<p align="center">
  <a href="https://v2.tauri.app"><img src="https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white" alt="Tauri 2" /></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19" /></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white" alt="TypeScript" /></a>
  <img src="https://img.shields.io/badge/local--first-no%20account-3b8f5a" alt="Local first" />
  <img src="https://img.shields.io/badge/version-1.0.2-2f6fed" alt="Version 1.0.2" />
</p>

Netral Neo is a complete rethink of [Netral](https://github.com/conradpringiers/Netral-Apps). No code editor, no syntax to learn — just blocks, drag and drop, and a folder you own. It ships as a fast desktop app built with Tauri 2, and also runs in the browser.

![Netral Neo home screen](assets/screens/block.png)

## ✨ The idea

Four tools that feel like one. Everything is a block: type `/`, drop an image, drag things where you want them, pick a theme. No panels, no inspectors, no code.

| Most tools | Netral Neo |
| --- | --- |
| A code editor and a preview | Blocks you edit directly on the canvas |
| Files trapped in a cloud account | Plain JSON files in your own vault folder |
| One default template | Nine genuinely different themes, one click |
| Locked-in exports | Real HTML bundles and print-perfect PDFs |

No account, no telemetry, no cloud. Your projects live in a folder you choose, so they work with Git, Drive or a USB stick.

## 🧰 The suite

| Deck | Block | Doc |
| --- | --- | --- |
| <img src="assets/screens/deck.png" alt="Deck editor" width="320" /> | <img src="assets/screens/block.png" alt="Block editor" width="320" /> | <img src="assets/screens/doc.png" alt="Doc editor" width="320" /> |

**Deck — presentations.** A Keynote-style slide rail with live thumbnails, drag reordering, duplication and cover/content/statement layouts. Edit each slide like a mini-document, set an image background with an automatic readability overlay, place blocks side by side, and present with an auto-hiding bar, overview grid (`G`), black screen (`B`), fullscreen (`F`) and a progress bar.

**Block — one-page websites.** Sections for navbar, hero, features, pricing, FAQ, testimonials, logos, contact, stats, image, quote, cards, timeline, chart, gallery, call-to-action and footer. Adding a section asks what kind you want. Preview desktop, tablet and phone with container queries — the preview is exactly what the export contains. Buttons lift, cards settle and navigation underlines grow, with `prefers-reduced-motion` respected.

**Doc — long-form writing.** A calm Notion-like page with headings, lists, to-dos, quotes, callouts, images, columns and tables edited in place. An outline rail, live word count, find and replace (`⌘/Ctrl + F`), an inline formatting toolbar and a distraction-free **Exam mode**.

**Calc — a GeoGebra-style scratchpad.** Three panes: expressions, aligned results and a 2D cartesian plane, with a draggable divider. Variables, functions, implicit equations, trace mode, a table of values, numeric derivative/integral/root tools and safe error handling. Nothing is written to disk — close it and it's gone.

Deck, Block and Doc share one block library: **tables, charts, timelines, cards, code, people, progress bars, galleries, comparisons**, stats, columns and more. Any block can sit beside another.

![Blocks in a document](assets/screens/doc-elements.png)

![Calc](assets/screens/calc.png)

New projects start with a choice: **begin blank** (just a title) or open the template gallery (three layouts per tool). Saves are atomic, and deletes go to `.netral/trash`.

## 🎨 Themes

A theme is more than a palette: it changes the type, the case of titles and labels, the shape of cards, the background texture and small details that give a document its voice.

**Modern** · **Minimal** · **Editorial** · **Tide** · **Noir** · **Midnight** · **Terminal** · **Bloom** · **Swiss**

![Theme picker](assets/screens/themes.png)

Themes are plain data, emitted as `--nr-*` CSS variables on the rendered root — so an exported file carries its entire look with it.

## 🤖 Paste from AI

Open **New → Paste with AI**, paste a document written by any external AI, and Netral detects whether it is a deck, block or doc and opens it in the editor. Nothing touches your vault until you choose **Add to vault**.

The complete format — every field, block type, theme, inline rule, online image URL and a ready-to-use AI prompt — lives in **[syntax.md](syntax.md)**.

## 📦 Export & portability

- **Print / PDF** opens a preview with correct page sizes (landscape slides, one per page; A4 for docs and sites). The system dialog saves a real PDF.
- **Website export** writes a clean bundle: `index.html`, `styles.css`, `app.js`, `assets/img/`, `assets/fonts/` and a short `README.txt`. On desktop it's a folder; in the browser it's a `.zip`.
- The **same renderer** powers the editor, the in-app preview and the exported page, so what you see is what ships.
- Images uploaded from your computer are embedded; **online image URLs are linked, never copied**, keeping documents and exports small.


## 🏗️ Under the hood

```text
src/
  app/        Window chrome, onboarding, home screen
  editor/     Block editor, slash menu, markdown, deck/doc/block editors
  renderer/   Pure rendering engine (no editor, no Tauri imports)
  exporter/   Static HTML bundle rendered with react-dom/server
  model/      Document types, templates, parser, themes
  calc/       Expression parser, evaluator and plot plane
  host/       Vault abstraction (Tauri or browser)
  state/      Zustand store — autosave, history, navigation
  styles/     Design tokens, app chrome, renderer CSS
src-tauri/
  src/vault.rs  Vault scanning, atomic writes, rename, trash, exports
```

| Layer | Technology |
| --- | --- |
| Desktop shell | Tauri 2 (Rust) |
| UI | React 19 + strict TypeScript |
| Build | Vite |
| State | Zustand + Immer |
| Styling | Hand-written CSS driven by `--nr-*` variables |
| Safety | DOMPurify for pasted/imported HTML |

Three decisions keep the codebase flexible:

1. **The renderer is isolated.** `src/renderer` knows nothing about editing, files or Tauri. It takes a document JSON and renders React. The editor adds editable fields on top; the exporter renders the same components with `renderToStaticMarkup`. A future web player or PDF service can reuse it as-is.
2. **The filesystem sits behind a host interface.** `src/host/types.ts` defines the vault contract. Tauri fulfils it with Rust commands (path guarding, atomic writes via temp file + rename, trash); the browser fulfils it with the File System Access API or an in-memory demo.
3. **Themes are data.** No theme-specific components, only tokens. Change a value in `src/model/themes.ts` and the editor, preview and export all follow.

## 🚀 Getting started

Requirements: Node.js 20+, Rust (stable) and the [Tauri 2 prerequisites](https://v2.tauri.app/start/prerequisites/) for your platform. On Debian/Ubuntu: `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `libsoup-3.0-dev`, `librsvg2-dev` and `build-essential`.

```bash
npm install

npm run tauri:dev      # desktop app (recommended)
npm run dev            # browser preview, http://localhost:5173

npm run build          # type-check + build the frontend
npm run tauri:build    # native installers (.deb, .AppImage, .app, .msi…)
```

In the browser, Chrome/Edge can connect a real folder through the File System Access API. Open `http://localhost:5173/?demo=1` for an in-memory demo vault that works everywhere.

## 🗂️ The vault

On first launch Netral asks for a folder. It creates `.netral/` inside it for its marker and trash, and leaves everything else alone.

| Extension | Tool | Contents |
| --- | --- | --- |
| `.netdeck` | Deck | JSON document with slides and blocks |
| `.netblock` | Block | JSON document with site sections |
| `.netdoc` | Doc | JSON document with blocks |

Files are readable JSON and Git-friendly. The file name is the visible title, and the list comes straight from the filesystem — drop a file in and it appears. A document looks like this:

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

Legacy 2.x `.net*` files are detected and reported clearly instead of being corrupted. Older theme ids are migrated automatically (Latte → Editorial, Ocean/Aurora → Tide, Sunset → Bloom).

## 🗺️ What's next

- [ ] **Luate** — quizzes and exercises, rebuilt without the code editor.
- [ ] Image controls: resize, crop, focal point.
- [ ] Moving blocks between columns and slides.
- [ ] A hosted player for decks and blocks, sharing links, PDF backend.
- [ ] “Save as template”, a personal block library, a theme editor.
- [ ] Custom themes and a plugin surface for new blocks.

## Notes

- Release **1.0.2**. The format is versioned (`version: 1`) and normalized defensively on open, so older files keep working. See [CHANGELOG.md](CHANGELOG.md).
- Calc never creates or modifies a vault file. Dropped files stay outside the vault until you click **Add to vault**.
- Free and open source under the ISC license.

---

<p align="center">
  Built with React, TypeScript, Vite and Tauri 2.<br/>
  Icons by <a href="https://lucide.dev">Lucide</a> · Typefaces: Inter, Newsreader, Fraunces, Bricolage Grotesque, Space Grotesk and JetBrains Mono (SIL Open Font License).
</p>

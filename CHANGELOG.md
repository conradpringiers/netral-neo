# Changelog

## 1.0.2 — 2026-11-30

### macOS

- Fixed a case-insensitive filesystem build failure. `FindReplace.tsx` sat next to
  `findReplace.ts`, so TypeScript resolved `./FindReplace` to the utility on
  macOS and reported `TS1261` (“differs only in casing”). The component is now
  `FindReplaceBar.tsx`, which removes the ambiguity on macOS, Windows and Linux.
- No functional or file-format changes.

## 1.0.1 — 2026-11-30

### AI authoring

- The **Paste with AI** entry moved from the home header into the **New** menu, so
  the home screen stays quiet.
- The paste dialog still detects deck/block/doc, accepts fenced JSON and infers
  missing `kind` values.

### Images

- Every image field — image blocks, hero media, gallery slots and slide
  backgrounds — now offers **Upload from computer** or **Use an image URL**.
- Online images are linked, never copied: their `https://…` address is kept in
  the document and fetched when displayed.
- `syntax.md` documents online image URLs and the AI prompt recommends them.

### Export

- HTML export is now a **clean website bundle**:
  - `index.html`
  - `styles.css`
  - `app.js` (decks and docs)
  - `assets/img/` — uploaded images, deduplicated by content
  - `assets/fonts/` — the exact theme fonts
  - `README.txt`
- Desktop writes a new folder inside the chosen location; the browser downloads
  a `.zip`.
- Uploaded images are no longer trapped as base64 inside a single HTML file.
  Online images stay linked.

### Versioning

- The app version is shown discreetly in the home footer.
- `package.json`, `Cargo.toml` and `tauri.conf.json` are all on `1.0.1`, so the
  produced `.deb`, `.rpm` and `.AppImage` are versioned.
- The version is also written into exported HTML (`<meta name="generator">`) and
  `README.txt`.

## 1.0.0 — 2026-11-30

### Foundation

- Local-first vault, custom window chrome, onboarding and a chronological home
  screen.
- Deck, Block, Doc and Calc.
- Block editor with slash menu, markdown shortcuts, drag and drop, side-by-side
  blocks and nine themes.
- Slide backgrounds, presentation mode, exam mode.
- Find and replace, in-place table menus, charts, timelines, cards, galleries,
  comparisons and the rest of the block catalogue.
- Portable renderer reused by previews and exports.
- Print / PDF, HTML export and a self-contained slideshow player.
- **Paste with AI** import with `syntax.md` and a ready-to-use AI prompt.

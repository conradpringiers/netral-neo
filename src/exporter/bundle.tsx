import { renderToStaticMarkup } from 'react-dom/server';
import rendererCss from '../styles/renderer.css?inline';
import { escapeHtml, sanitizeTitle } from '../lib/utils';
import { themeById } from '../model/themes';
import type { NetralDoc } from '../model/types';
import { DeckSlide, DocumentSurface } from '../renderer/DocumentSurface';
import { APP_VERSION } from '../version';
import { embedThemeFonts } from './fonts';
import type { ExportBundle, ExportFile } from './types';

const RESET_CSS = `*,*::before,*::after{box-sizing:border-box}
html,body{margin:0;padding:0}
html{scroll-behavior:smooth}
body{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;-webkit-print-color-adjust:exact;print-color-adjust:exact}
img{max-width:100%}
.nr-doc,.nr-site{min-height:100vh}
@media print{.nr-doc,.nr-site{min-height:auto}}`;

const DECK_CSS = `
html,body{height:100%;overflow:hidden;background:#0b0b0c;color-scheme:dark}
.deck-stage{position:fixed;inset:0;--k:1}
.deck-wrap{position:absolute;inset:0;display:none}
.deck-wrap.is-active{display:block}
.deck-wrap>.nr{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(var(--k,1));transform-origin:center center;box-shadow:0 40px 120px rgba(0,0,0,.5)}
.deck-ui{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:999px;background:rgba(18,18,20,.72);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.1);color:#e9e9e6;font:500 12px/1 'Inter','Inter Variable',system-ui,sans-serif;opacity:0;transition:opacity .2s}
body:hover .deck-ui{opacity:1}
.deck-ui button{background:rgba(255,255,255,.08);border:0;color:inherit;width:28px;height:28px;border-radius:999px;cursor:pointer;font-size:14px;display:grid;place-items:center}
.deck-ui button:hover{background:rgba(255,255,255,.16)}
.deck-count{min-width:52px;text-align:center;letter-spacing:.04em}
.deck-progress{position:fixed;left:0;right:0;bottom:0;height:2px;background:rgba(255,255,255,.12)}
.deck-progress span{display:block;height:100%;transition:width .25s}
@media print{
  html,body{background:#fff;overflow:visible;height:auto}
  .deck-stage{position:static}
  .deck-wrap{display:block!important;position:relative;width:1122px;height:631px;overflow:hidden;break-after:page;page-break-after:always}
  .deck-wrap:last-child{break-after:auto;page-break-after:auto}
  .deck-wrap>.nr{position:static;transform:scale(0.87656);transform-origin:top left;box-shadow:none}
  .deck-ui,.deck-progress{display:none!important}
}`;

const DECK_SCRIPT = `
(function(){
  var slides=[].slice.call(document.querySelectorAll('.deck-wrap'));
  var stage=document.querySelector('.deck-stage');
  var counter=document.getElementById('deck-count');
  var progress=document.getElementById('deck-progress-bar');
  var index=0;
  function fit(){
    var k=Math.min(window.innerWidth/1280, window.innerHeight/720);
    stage.style.setProperty('--k', k);
    document.querySelectorAll('.nr-slide-body').forEach(function(box){
      var inner=box.querySelector('.nr-fit-inner');
      if(!inner) return;
      var size=27;
      inner.style.fontSize=size+'px';
      var guard=0;
      while(inner.scrollHeight>box.clientHeight+1 && size>11 && guard<60){
        size--; inner.style.fontSize=size+'px'; guard++;
      }
    });
  }
  function show(n){
    if(!slides.length) return;
    index=Math.max(0, Math.min(slides.length-1, n));
    slides.forEach(function(slide, i){ slide.classList.toggle('is-active', i===index); });
    if(counter) counter.textContent=(index+1)+' / '+slides.length;
    if(progress) progress.style.width=(((index+1)/slides.length)*100)+'%';
    fit();
  }
  document.addEventListener('keydown', function(event){
    var next=['ArrowRight','ArrowDown','PageDown',' '].indexOf(event.key)>=0;
    var prev=['ArrowLeft','ArrowUp','PageUp'].indexOf(event.key)>=0;
    if(next){ event.preventDefault(); show(index+1); }
    else if(prev){ event.preventDefault(); show(index-1); }
    else if(event.key==='Home'){ show(0); }
    else if(event.key==='End'){ show(slides.length-1); }
  });
  var nextBtn=document.getElementById('deck-next');
  var prevBtn=document.getElementById('deck-prev');
  if(nextBtn) nextBtn.addEventListener('click', function(){ show(index+1); });
  if(prevBtn) prevBtn.addEventListener('click', function(){ show(index-1); });
  window.addEventListener('resize', fit);
  if(document.fonts && document.fonts.ready){ document.fonts.ready.then(fit); }
  window.addEventListener('beforeprint', fit);
  show(0);
})();`;

const PRINT_SCRIPT = `document.getElementById('print-button')?.addEventListener('click', function(){ window.print(); });`;

const DOC_PRINT_CSS = `
@media print{
  .nr{background:transparent!important}
  .nr-doc-page{padding:0!important;max-width:none!important}
  .export-print{display:none!important}
}`;

/**
 * Moves base64 images and fonts out of the generated text and into files under
 * assets/. Returns the rewritten text and adds the files to the bundle.
 */
function externalizeDataUrls(
  text: string,
  seen: Map<string, string>,
  files: ExportFile[],
): string {
  return text.replace(
    /data:((?:image|font)\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)/g,
    (match, mime: string, base64: string) => {
      const known = seen.get(match);
      if (known) return known;
      const isFont = mime.startsWith('font/');
      const ext = extensionFor(mime);
      const name = `${isFont ? 'font' : 'img'}-${shortHash(base64)}.${ext}`;
      const path = isFont ? `assets/fonts/${name}` : `assets/img/${name}`;
      seen.set(match, path);
      files.push({ path, contents: base64, encoding: 'base64' });
      return path;
    },
  );
}

function extensionFor(mime: string): string {
  if (mime === 'image/svg+xml') return 'svg';
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/png') return 'png';
  if (mime === 'image/gif') return 'gif';
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/avif') return 'avif';
  if (mime === 'font/woff2') return 'woff2';
  if (mime === 'font/woff') return 'woff';
  if (mime === 'font/ttf') return 'ttf';
  if (mime === 'font/otf') return 'otf';
  const slash = mime.indexOf('/');
  return slash === -1 ? 'bin' : mime.slice(slash + 1).replace(/[^a-z0-9]/gi, '') || 'bin';
}

function shortHash(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return `${(hash >>> 0).toString(16).padStart(8, '0')}${value.length.toString(36)}`;
}

function exportReadme(fileNames: string[]): string {
  return `Netral Neo ${APP_VERSION}
Exported from Netral Neo.

Open index.html in any modern browser.

Files
-----
${fileNames.map((name) => `- ${name}`).join('\n')}

Notes
-----
- styles.css, app.js (when present) and assets/ must stay next to index.html.
- Fonts and uploaded images are stored inside assets/.
- Images that were added by URL are not downloaded: they keep their original
  online address and need a connection to display.
`;
}

export async function buildExportBundle(doc: NetralDoc): Promise<ExportBundle> {
  const theme = themeById(doc.theme);
  const title = doc.title || 'Untitled';
  const fontCss = await embedThemeFonts(theme);

  let markup = '';
  let pageCss = '';
  let script = '';

  if (doc.kind === 'deck') {
    const slides = doc.slides
      .map(
        (slide, index) =>
          `<div class="deck-wrap${index === 0 ? ' is-active' : ''}">${renderToStaticMarkup(
            <DeckSlide
              slide={slide}
              index={index}
              total={doc.slides.length}
              themeId={doc.theme}
            />,
          )}</div>`,
      )
      .join('\n');

    markup = `<div class="deck-stage">${slides}</div>
<div class="deck-ui">
  <button id="deck-prev" aria-label="Previous slide">‹</button>
  <span class="deck-count" id="deck-count">1 / ${doc.slides.length}</span>
  <button id="deck-next" aria-label="Next slide">›</button>
</div>
<div class="deck-progress"><span id="deck-progress-bar" style="width:${100 / Math.max(1, doc.slides.length)}%; background:${theme.colors.accent}"></span></div>`;
    pageCss = DECK_CSS;
    script = DECK_SCRIPT;
  } else {
    markup = renderToStaticMarkup(<DocumentSurface doc={doc} />);
    pageCss = `body{background:${theme.colors.bg}}`;
    if (doc.kind === 'doc') {
      pageCss +=
        DOC_PRINT_CSS +
        `.export-print{position:fixed;right:24px;bottom:24px;border:0;border-radius:999px;padding:11px 18px;font-size:13px;font-weight:600;letter-spacing:-.01em;box-shadow:0 12px 30px -12px rgba(0,0,0,.45);cursor:pointer;z-index:50;background:${theme.colors.accent};color:${theme.colors.accentFg};font-family:${theme.bodyFont}}` +
        `.export-print:hover{filter:brightness(1.06)}`;
      markup += `<button class="export-print" id="print-button" type="button">Save as PDF</button>`;
      script = PRINT_SCRIPT;
    }
  }

  const files: ExportFile[] = [];
  const seen = new Map<string, string>();
  const htmlBody = externalizeDataUrls(markup, seen, files);
  const css = externalizeDataUrls(
    `${fontCss}\n${RESET_CSS}\n${rendererCss}\n${pageCss}`,
    seen,
    files,
  );

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="Netral ${escapeHtml(APP_VERSION)}">
<title>${escapeHtml(title)}</title>
<link rel="stylesheet" href="styles.css">
</head>
<body>${htmlBody}${script ? '\n<script src="app.js" defer></script>' : ''}
</body>
</html>
`;

  const listed = ['index.html', 'styles.css'];
  if (script) listed.push('app.js');
  listed.push('assets/img/', 'assets/fonts/');

  const ordered: ExportFile[] = [
    { path: 'index.html', contents: html, encoding: 'utf8' },
    { path: 'styles.css', contents: css, encoding: 'utf8' },
  ];
  if (script) ordered.push({ path: 'app.js', contents: script, encoding: 'utf8' });
  ordered.push(...files);
  ordered.push({
    path: 'README.txt',
    contents: exportReadme(listed),
    encoding: 'utf8',
  });

  return {
    name: sanitizeTitle(title) || 'Netral export',
    files: ordered,
  };
}

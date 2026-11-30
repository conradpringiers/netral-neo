import { renderToStaticMarkup } from 'react-dom/server';
import rendererCss from '../styles/renderer.css?inline';
import { escapeHtml } from '../lib/utils';
import { themeById } from '../model/themes';
import type { NetralDoc } from '../model/types';
import { DeckSlide, DocumentSurface } from '../renderer/DocumentSurface';
import { embedThemeFonts } from './fonts';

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
.deck-progress span{display:block;height:100%;background:var(--deck-accent,#8f82ff);transition:width .25s}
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

const DOC_PRINT_CSS = `
@media print{
  .nr{background:transparent!important}
  .nr-doc-page{padding:0!important;max-width:none!important}
  .export-print{display:none!important}
}`;

function head(title: string, css: string, fontCss: string) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="Netral">
<title>${escapeHtml(title)}</title>
<style>${fontCss}\n${RESET_CSS}\n${rendererCss}\n${css}</style>
</head>`;
}

export async function buildStandaloneHtml(doc: NetralDoc): Promise<string> {
  const theme = themeById(doc.theme);
  const title = doc.title || 'Untitled';
  const fontCss = await embedThemeFonts(theme);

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

    const body = `<div class="deck-stage">${slides}</div>
<div class="deck-ui">
  <button id="deck-prev" aria-label="Previous slide">‹</button>
  <span class="deck-count" id="deck-count">1 / ${doc.slides.length}</span>
  <button id="deck-next" aria-label="Next slide">›</button>
</div>
<div class="deck-progress"><span id="deck-progress-bar" style="width:${100 / Math.max(1, doc.slides.length)}%; background:${theme.colors.accent}"></span></div>
<script>${DECK_SCRIPT}</script>`;

    return `${head(title, DECK_CSS, fontCss)}<body>${body}</body></html>`;
  }

  const markup = renderToStaticMarkup(<DocumentSurface doc={doc} />);
  const printButton =
    doc.kind === 'doc'
      ? `<button class="export-print" onclick="window.print()" style="background:${theme.colors.accent};color:${theme.colors.accentFg};font-family:${theme.bodyFont.replace(/"/g, "'")}">Save as PDF</button>`
      : '';

  const extraCss = `body{background:${theme.colors.bg}}${doc.kind === 'doc' ? DOC_PRINT_CSS : ''}
.export-print{position:fixed;right:24px;bottom:24px;border:0;border-radius:999px;padding:11px 18px;font-size:13px;font-weight:600;letter-spacing:-.01em;box-shadow:0 12px 30px -12px rgba(0,0,0,.45);cursor:pointer;z-index:50}
.export-print:hover{filter:brightness(1.06)}`;

  return `${head(title, extraCss, fontCss)}<body>${markup}${printButton}</body></html>`;
}

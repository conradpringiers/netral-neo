import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import type { NetralDoc } from '../model/types';
import { DeckSlide, DocumentSurface } from '../renderer/DocumentSurface';
import { ScaledSlide } from './ScaledSlide';

export function PrintPreview({ doc, onClose }: { doc: NetralDoc; onClose: () => void }) {
  const isDeck = doc.kind === 'deck';

  return createPortal(
    <div id="print-root" className="print-root" data-print-kind={doc.kind}>
      <style>
        {isDeck
          ? '@page { size: 297mm 167mm; margin: 0; }'
          : '@page { size: A4; margin: 16mm 15mm; }'}
      </style>
      <div className="print-bar">
        <div className="print-bar-title">Print preview</div>
        <div className="print-bar-actions">
          <span className="print-hint">
            {isDeck ? 'One slide per landscape page.' : 'Choose “Save as PDF” in the print dialog.'}
          </span>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            <X size={14} /> Close
          </button>
          <button type="button" className="btn btn-sm btn-primary" onClick={() => window.print()}>
            <Printer size={14} /> Save as PDF
          </button>
        </div>
      </div>
      <div className="print-scroll">
        {isDeck
          ? doc.slides.map((slide, index) => (
              <div className="print-page print-deck-page" key={slide.id}>
                <ScaledSlide
                  fit="width"
                  className="print-slide-wrap"
                  innerClassName="print-slide-inner"
                >
                  <DeckSlide
                    slide={slide}
                    index={index}
                    total={doc.slides.length}
                    themeId={doc.theme}
                  />
                </ScaledSlide>
              </div>
            ))
          : (
              <div className="print-page print-doc-page">
                <DocumentSurface doc={doc} />
              </div>
            )}
      </div>
    </div>,
    document.body,
  );
}

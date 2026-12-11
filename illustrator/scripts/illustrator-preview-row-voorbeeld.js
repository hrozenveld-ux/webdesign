/* ============================================================
 * module:    illustrator-preview-row-voorbeeld
 * doel:      podiumrij-layout zoals examples.html #voorbeeld-inhoud
 * patroon:   internal/examples-podium-preview-pattern.md (TUXEDOR9)
 * exports:   ILLUSTRATOR_VOORBEELD_ROW_CSS
 * ============================================================ */

/**
 * Port van standaard.css `#voorbeeld-inhoud` / `.voorbeeld-inhoud--site`
 * (CAM-site preview ~533–584, g01-rij ~848–857). Geen `cam.css` 100% stage.
 */
export const ILLUSTRATOR_VOORBEELD_ROW_CSS = `
.illustrator-preview__voorbeeld-inhoud {
  display: flex;
  flex-direction: column;
  width: 100%;
  position: relative;
  box-sizing: border-box;
  overflow: visible;
  background: #f8fafc;
  flex: 0 0 auto;
}

.illustrator-preview__voorbeeld-inhoud > .illustrator-row-preview-rij-scope,
.illustrator-preview__voorbeeld-inhoud > .illustrator-row-preview-menubalk-scope {
  display: flex;
  flex-direction: column;
  width: 100%;
  flex: 0 0 auto;
  position: relative;
}

.illustrator-preview__voorbeeld-inhoud .geen-leeg,
.illustrator-preview__voorbeeld-inhoud .geen-gecentreerd {
  box-sizing: border-box;
}

/* Platte sibling-lijst (zoals #voorbeeld-inhoud > …) */
.illustrator-preview__voorbeeld-inhoud .illustrator-row-preview-rij-scope > .geen-leeg:not([data-podium-hero]),
.illustrator-preview__voorbeeld-inhoud .illustrator-row-preview-rij-scope > .geen-gecentreerd {
  flex: 0 0 auto;
  width: 100%;
  height: calc(var(--xw) * var(--g01-rij-inhoud-h, 400));
  min-height: calc(var(--xw) * var(--g01-rij-inhoud-h, 400));
}

/* CAM site-preview: shared hero achter hero-kop (niet volledige stage-hoogte) */
.illustrator-preview__voorbeeld-inhoud.voorbeeld-inhoud--site
  .illustrator-row-preview-rij-scope
  > .geen-leeg[data-podium-hero] {
  flex: 0 0 auto;
  min-height: calc(var(--xw) * 280);
  height: calc(var(--xw) * 280);
  border: 0;
}

.illustrator-preview__voorbeeld-inhoud.voorbeeld-inhoud--site
  .illustrator-row-preview-rij-scope:has(> .sectie--hero-kop):has(> .geen-leeg[data-podium-hero]) {
  min-height: calc(var(--xw) * 280);
}

.illustrator-preview__voorbeeld-inhoud.voorbeeld-inhoud--site
  .illustrator-row-preview-rij-scope:has(> .sectie--hero-kop)
  > .geen-leeg[data-podium-hero] {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 0;
  pointer-events: none;
}

.illustrator-preview__voorbeeld-inhoud .sectie {
  flex: 0 0 auto;
  width: 100%;
  align-self: stretch;
}

.illustrator-preview__voorbeeld-inhoud .sectie--hero-kop {
  position: relative;
  z-index: 3;
  min-height: calc(var(--xw) * 280);
  background: transparent !important;
  background-image: none !important;
}

.illustrator-preview__voorbeeld-inhoud .sectie:not(.sectie--hero-kop) {
  position: relative;
  z-index: 1;
  height: calc(var(--xw) * var(--g01-rij-inhoud-h, 400));
  min-height: calc(var(--xw) * var(--g01-rij-inhoud-h, 400));
  background-color: var(--rij-bg, var(--vlak, #fff));
}

.illustrator-preview__voorbeeld-inhoud .sectie > .gridshell--g01,
.illustrator-preview__voorbeeld-inhoud .sectie > .stapel-wrap {
  width: 100%;
  min-height: calc(var(--xw) * var(--g01-rij-inhoud-h, 400));
  height: 100%;
}

.illustrator-preview__voorbeeld-inhoud .illustrator-row-preview-rij-scope > .gridshell--g01:not([style*="--g01-rijen"]),
.illustrator-preview__voorbeeld-inhoud .illustrator-row-preview-rij-scope > .stapel-wrap {
  flex: 0 0 auto;
  width: 100%;
  height: calc(var(--xw) * var(--g01-rij-inhoud-h, 400));
  min-height: calc(var(--xw) * var(--g01-rij-inhoud-h, 400));
}

.illustrator-preview__podium-row[data-row-kind="menubalk"] .illustrator-preview__voorbeeld-inhoud {
  min-height: var(--menubalk-h, calc(var(--xw) * 40));
}

.illustrator-preview__podium-row[data-row-kind="footer"] .illustrator-preview__voorbeeld-inhoud .geen-footer,
.illustrator-preview__podium-row[data-row-kind="footer"] .illustrator-preview__voorbeeld-inhoud footer {
  flex: 0 0 auto;
  width: 100%;
}
`;
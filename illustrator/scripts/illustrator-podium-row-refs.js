/* ============================================================
 * module:    illustrator-podium-row-refs
 * doel:      positie/clamp + rij-hoogte (g01/hero-kop, geen stage-hero)
 * exports:   PODIUM_ROW_REF_W, PODIUM_ROW_REF_H, podiumRowRefH, derivePodiumRowMetrics
 * ============================================================ */

export const PODIUM_ROW_REF_W = 900;

/** Hoogte in × --xw (@ ref-breedte), zoals #voorbeeld-inhoud */
export const PODIUM_ROW_H_MIL = {
  g01Rij: 400,
  heroKop: 280,
  menubalk: 40,
  footer: 100,
};

/** @type {Record<'rij'|'menubalk'|'footer', number>} */
export const PODIUM_ROW_REF_H = {
  rij: PODIUM_ROW_H_MIL.g01Rij,
  menubalk: PODIUM_ROW_H_MIL.menubalk,
  footer: PODIUM_ROW_H_MIL.footer,
};

/** @param {'rij'|'menubalk'|'footer'|string} kind */
export function podiumRowRefH(kind) {
  return PODIUM_ROW_REF_H[kind] ?? PODIUM_ROW_REF_H.rij;
}

/** Schematic schaal (mil → CSS hoogte in preview/map) */
export const PODIUM_ROW_VISUAL_SCALE = 0.22;

/**
 * @typedef {{ refW: number, refHPx: number, hMil: number }} PodiumRowMetrics
 */

/**
 * Rij-template proporties (niet volledige podium-stage / niet alleen hero-metriek).
 * @param {'rij'|'menubalk'|'footer'|string} kind
 * @param {string} [scopeHtml] rij-scope HTML
 * @returns {PodiumRowMetrics}
 */
export function derivePodiumRowMetrics(kind, scopeHtml = "") {
  const html = String(scopeHtml ?? "");
  let hMil = podiumRowRefH(kind);

  if (kind === "rij" && html) {
    const heroKopSection = /<section\b[^>]*\bclass="[^"]*\bsectie--hero-kop\b/i.test(html);
    if (heroKopSection) {
      hMil = PODIUM_ROW_H_MIL.heroKop;
    } else {
      const g01 = html.match(/--g01-rij-inhoud-h:\s*(\d+)/);
      hMil = g01 ? Number(g01[1]) || PODIUM_ROW_H_MIL.g01Rij : PODIUM_ROW_H_MIL.g01Rij;
    }
  }

  const refW = PODIUM_ROW_REF_W;
  const refHPx = refW * 0.001 * hMil;

  return { refW, refHPx, hMil };
}

/**
 * Zelfde default als standaard.css :root (--g01-rij-inhoud-h: 400); niet stage-h.
 * @returns {Record<string, string>}
 */
export function podiumRowStageTokenVars() {
  return {
    "--g01-rij-inhoud-h": String(PODIUM_ROW_H_MIL.g01Rij),
  };
}
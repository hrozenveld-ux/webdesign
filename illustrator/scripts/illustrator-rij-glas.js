/* ============================================================
 * module:    illustrator-rij-glas
 * doel:      glas per podiumrij (links, onder de keuzelijsten): doorzichtigheid
 *            en vervaging van de glaspanelen en knoppen in die rij.
 *            Leest de huidige waarden uit de style van de rij in index.php
 *            (--glas-dekking, --glas-blur-mil) en schrijft ze daar terug
 *            (applyMode "rij-glas"). Zonder eigen waarde geldt de
 *            sitestandaard uit de site-CSS (bij Campo Rosas: campo.css 1b).
 * exports:   initRijGlas
 * events:    luistert op illustrator:picker
 * ============================================================ */

import { getPickerState } from "./illustrator-picker.js";
import { laadSiteIndexHtml, meldSiteIndexGewijzigd } from "./illustrator-sites.js";
import { runIllustratorApply, saveRijGlasOnSite } from "./illustrator-apply.js";
import { siteUrl } from "./illustrator-url.js";

/** Glaskleur van panelen en knoppen (rgb 18 12 16, zie campo.css). */
const GLAS_RGB = [18, 12, 16];
/** Startwaarden als je "Eigen glas" aanzet: gelijk aan de hero-panelen. */
const START = { dekking: 0.58, blurMil: 3 };
/** Knoptekst als de rol "knop" geen kleur heeft. */
const KNOPTEKST_FALLBACK = [250, 2, 124];
const WCAG_AA = 4.5;

/** @param {number[]} rgb */
function luminantie(rgb) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** @param {number[]} a @param {number[]} b */
function contrast(a, b) {
  const [l1, l2] = [luminantie(a), luminantie(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Glas met dekking a over ondergrond onder. @param {number} a @param {number[]} onder */
function mengGlas(a, onder) {
  return GLAS_RGB.map((g, i) => a * g + (1 - a) * onder[i]);
}

/** @param {number} n */
function nl(n, dec = 2) {
  return n.toFixed(dec).replace(".", ",");
}

/** @param {string} style */
function glasUitStyle(style) {
  const lees = (naam) => {
    const m = new RegExp(`--${naam}\\s*:\\s*([\\d.]+)`, "i").exec(String(style ?? ""));
    return m ? Number(m[1]) : null;
  };
  return { dekking: lees("glas-dekking"), blurMil: lees("glas-blur-mil") };
}

/** Kleur van rol "knop" uit websites/<site>/scripts/dataroles.css. @param {string} siteId */
async function knoptekstKleur(siteId) {
  try {
    const r = await fetch(siteUrl(`${siteId}/scripts/dataroles.css`).href, { cache: "no-store" });
    if (!r.ok) return KNOPTEKST_FALLBACK;
    const css = await r.text();
    const blok = /\[data-role="knop"[^\]]*\]\s*\{([^}]*)\}/i.exec(css)?.[1] ?? "";
    const m = /(?:^|[;\s])color:\s*rgb\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i.exec(blok);
    if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
    const hex = /(?:^|[;\s])color:\s*#([0-9a-f]{6})\b/i.exec(blok)?.[1];
    if (hex) return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  } catch {
    /* fallback */
  }
  return KNOPTEKST_FALLBACK;
}

export function initRijGlas() {
  const box = document.getElementById("illustrator-rij-glas");
  if (!box) return;
  const rijNaam = document.getElementById("rij-glas-rij");
  const eigen = /** @type {HTMLInputElement|null} */ (document.getElementById("rij-glas-eigen"));
  const dekking = /** @type {HTMLInputElement|null} */ (document.getElementById("rij-glas-dekking"));
  const blur = /** @type {HTMLInputElement|null} */ (document.getElementById("rij-glas-blur"));
  const dekkingUit = document.getElementById("rij-glas-dekking-waarde");
  const blurUit = document.getElementById("rij-glas-blur-waarde");
  const contrastEl = document.getElementById("rij-glas-contrast");
  const knop = /** @type {HTMLButtonElement|null} */ (document.getElementById("rij-glas-opslaan"));
  const status = document.getElementById("rij-glas-status");
  if (!eigen || !dekking || !blur || !knop) return;

  let siteId = "";
  let rijId = "";
  let knoptekst = KNOPTEKST_FALLBACK;
  let gen = 0;
  /** Wat nu in index.php staat, om "gewijzigd" te tonen. */
  let opgeslagen = { dekking: /** @type {number|null} */ (null), blurMil: /** @type {number|null} */ (null) };

  function zetStatus(tekst, { fout = false } = {}) {
    if (!status) return;
    status.textContent = tekst;
    status.classList.toggle("illustrator-rij-glas__status--fout", fout);
  }

  function huidig() {
    if (!eigen.checked) return { dekking: null, blurMil: null };
    return { dekking: Number(dekking.value), blurMil: Number(blur.value) };
  }

  function toon() {
    const eigenAan = eigen.checked;
    dekking.disabled = !eigenAan;
    blur.disabled = !eigenAan;
    if (dekkingUit) dekkingUit.textContent = eigenAan ? nl(Number(dekking.value)) : "sitestandaard";
    if (blurUit) blurUit.textContent = eigenAan ? nl(Number(blur.value), 1) : "sitestandaard";
    if (contrastEl) {
      if (!eigenAan) {
        contrastEl.textContent = "Sitestandaard uit de site-CSS (hero 0,58; rijpanelen 0,92).";
        contrastEl.classList.remove("illustrator-rij-glas__contrast--fout");
      } else {
        const a = Number(dekking.value);
        const slecht = contrast(knoptekst, mengGlas(a, [255, 255, 255]));
        const goed = contrast(knoptekst, mengGlas(a, [0, 0, 0]));
        const onder = slecht < WCAG_AA;
        contrastEl.textContent =
          `Contrast knoptekst ${nl(slecht)}:1 (witte foto) tot ${nl(goed)}:1 (donker)` +
          (onder ? ` · onder ${nl(WCAG_AA, 1)}:1 op lichte plekken` : " · voldoet");
        contrastEl.classList.toggle("illustrator-rij-glas__contrast--fout", onder);
      }
    }
    const nu = huidig();
    const gewijzigd = nu.dekking !== opgeslagen.dekking || nu.blurMil !== opgeslagen.blurMil;
    knop.disabled = !rijId || !gewijzigd;
  }

  async function laad() {
    const g = ++gen;
    const st = getPickerState();
    siteId = st.siteId;
    const t = st.target;
    rijId = t?.kind === "rij" && t.id ? t.id : "";
    box.hidden = !siteId || !rijId;
    zetStatus("");
    if (box.hidden) return;
    if (rijNaam) rijNaam.textContent = t?.label ?? rijId;
    const [html, kleur] = await Promise.all([laadSiteIndexHtml(siteId), knoptekstKleur(siteId)]);
    if (g !== gen) return;
    knoptekst = kleur;
    const doc = new DOMParser().parseFromString(html ?? "", "text/html");
    const el = doc.getElementById(rijId);
    opgeslagen = glasUitStyle(el?.getAttribute("style") ?? "");
    const heeftEigen = opgeslagen.dekking != null || opgeslagen.blurMil != null;
    eigen.checked = heeftEigen;
    dekking.value = String(opgeslagen.dekking ?? START.dekking);
    blur.value = String(opgeslagen.blurMil ?? START.blurMil);
    if (!el) zetStatus(`Rij #${rijId} niet gevonden in index.php.`, { fout: true });
    toon();
  }

  eigen.addEventListener("change", toon);
  dekking.addEventListener("input", toon);
  blur.addEventListener("input", toon);

  knop.addEventListener("click", () => {
    const site = siteId;
    const id = rijId;
    const waarden = huidig();
    void runIllustratorApply({
      knop,
      onStatus: (msg, opts) => zetStatus(msg, opts),
      bezigTekst: "Opslaan…",
      run: () => saveRijGlasOnSite({ site, id, ...waarden }),
      opOk: () => {
        opgeslagen = waarden;
        zetStatus(
          waarden.dekking == null
            ? `#${id}: sitestandaard. Herlaad de site om te zien.`
            : `#${id}: glas opgeslagen. Herlaad de site om te zien.`,
        );
        meldSiteIndexGewijzigd(site);
      },
    }).then(() => toon());
  });

  window.addEventListener("illustrator:picker", () => void laad());
  void laad();
}

/* ============================================================
 * module:    illustrator-rij-glas
 * doel:      glas per podiumrij (links, onder de keuzelijsten): doorzichtigheid
 *            en vervaging van de glaspanelen en knoppen in die rij.
 *            Leest de huidige waarden uit de style van de rij in index.php
 *            (--glas-dekking, --glas-blur-mil) en schrijft ze daar terug
 *            (applyMode "rij-glas"). Zonder eigen waarde geldt de
 *            sitestandaard uit de site-CSS (bij Campo Rosas: campo.css 1b).
 *            Bij een fotorij (.rij--foto) ook sluier en rand:
 *            --rij-veil-kleur/-dekking, --rij-rand-mil/-kleur (campo.css 2d).
 *            Kleuren via kiezer + hex-veld (illustrator-kleur-veld.js).
 * exports:   initRijGlas
 * events:    luistert op illustrator:picker
 * ============================================================ */

import { getPickerState } from "./illustrator-picker.js";
import { laadSiteIndexHtml, meldSiteIndexGewijzigd } from "./illustrator-sites.js";
import { runIllustratorApply, saveRijGlasOnSite } from "./illustrator-apply.js";
import { siteUrl } from "./illustrator-url.js";
import { maakKleurVeld } from "./illustrator-kleur-veld.js";

/** Glaskleur van panelen en knoppen (rgb 18 12 16, zie campo.css). */
const GLAS_RGB = [18, 12, 16];
/** Startwaarden als je "Eigen glas" aanzet: gelijk aan de hero-panelen. */
const START = { dekking: 0.7, blurMil: 3 };
/** Startwaarden voor "Eigen sluier en rand": het whitewash van de hero. */
const START_SLUIER = { veilKleur: "#ffffff", veilDekking: 0.35, randMil: 10, randKleur: "#ffffff" };
/** Standaardsluier van fotorijen als er geen eigen sluier is (campo.css 1b). */
const SITE_SLUIER = { kleur: [18, 12, 16], dekking: 0.55 };
/** Lichte tekst op glaspanelen (--campo-licht). */
const TEKST_LICHT = [240, 232, 224];
/** Knoptekst als knopstijl "primair" geen kleur heeft. */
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

/** Kleur k met dekking a over ondergrond onder. @param {number[]} k @param {number} a @param {number[]} onder */
function meng(k, a, onder) {
  return k.map((g, i) => a * g + (1 - a) * onder[i]);
}

/** Glas met dekking a over ondergrond onder. @param {number} a @param {number[]} onder */
function mengGlas(a, onder) {
  return meng(GLAS_RGB, a, onder);
}

/** @param {string} hex @returns {number[]} */
function rgbUitHex(hex) {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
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

/** @param {string} style */
function sluierUitStyle(style) {
  const st = String(style ?? "");
  const getal = (naam) => {
    const m = new RegExp(`--${naam}\\s*:\\s*([\\d.]+)`, "i").exec(st);
    return m ? Number(m[1]) : null;
  };
  const kleur = (naam) => {
    const m = new RegExp(`--${naam}\\s*:\\s*(#[0-9a-f]{6})\\b`, "i").exec(st);
    return m ? m[1].toLowerCase() : null;
  };
  return {
    veilKleur: kleur("rij-veil-kleur"),
    veilDekking: getal("rij-veil-dekking"),
    randMil: getal("rij-rand-mil"),
    randKleur: kleur("rij-rand-kleur"),
  };
}

/** @param {Record<string, unknown>} a @param {Record<string, unknown>} b */
function gelijk(a, b) {
  return Object.keys(a).every((k) => a[k] === b[k]);
}

/** Tekstkleur van knopstijl "primair" (glasknop) uit websites/<site>/scripts/dataroles.css. @param {string} siteId */
async function knoptekstKleur(siteId) {
  try {
    const r = await fetch(siteUrl(`${siteId}/scripts/dataroles.css`).href, { cache: "no-store" });
    if (!r.ok) return KNOPTEKST_FALLBACK;
    const css = await r.text();
    const blok = /\[data-knop="primair"[^\]]*\]\s*\{([^}]*)\}/i.exec(css)?.[1] ?? "";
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

  // Sluier en rand (alleen bij fotorijen zichtbaar)
  const sluierBox = document.getElementById("rij-sluier");
  const sluierEigen = /** @type {HTMLInputElement|null} */ (document.getElementById("rij-sluier-eigen"));
  const veilDekking = /** @type {HTMLInputElement|null} */ (document.getElementById("rij-sluier-dekking"));
  const veilDekkingUit = document.getElementById("rij-sluier-dekking-waarde");
  const randMil = /** @type {HTMLInputElement|null} */ (document.getElementById("rij-rand-mil"));
  const randMilUit = document.getElementById("rij-rand-mil-waarde");
  const metSluier = Boolean(sluierBox && sluierEigen && veilDekking && randMil);
  const veilKleur = maakKleurVeld({ label: "Sluierkleur", waarde: START_SLUIER.veilKleur, onKleur: () => toon() });
  const randKleur = maakKleurVeld({ label: "Randkleur", waarde: START_SLUIER.randKleur, onKleur: () => toon() });
  document.getElementById("rij-sluier-kleur")?.append(veilKleur.el);
  document.getElementById("rij-rand-kleur")?.append(randKleur.el);

  let siteId = "";
  let rijId = "";
  let isFotoRij = false;
  let knoptekst = KNOPTEKST_FALLBACK;
  let gen = 0;
  /** Wat nu in index.php staat, om "gewijzigd" te tonen. */
  let opgeslagen = { dekking: /** @type {number|null} */ (null), blurMil: /** @type {number|null} */ (null) };
  let opgeslagenSluier = sluierUitStyle("");

  function zetStatus(tekst, { fout = false } = {}) {
    if (!status) return;
    status.textContent = tekst;
    status.classList.toggle("illustrator-rij-glas__status--fout", fout);
  }

  function huidig() {
    if (!eigen.checked) return { dekking: null, blurMil: null };
    return { dekking: Number(dekking.value), blurMil: Number(blur.value) };
  }

  function huidigSluier() {
    if (!metSluier || !sluierEigen?.checked) {
      return { veilKleur: null, veilDekking: null, randMil: null, randKleur: null };
    }
    return {
      veilKleur: veilKleur.waarde(),
      veilDekking: Number(veilDekking?.value),
      randMil: Number(randMil?.value),
      randKleur: randKleur.waarde(),
    };
  }

  /** Lichtste en donkerste ondergrond onder het glas: foto (wit/zwart) onder de sluier. */
  function ondergrond() {
    const sl = huidigSluier();
    const k = sl.veilKleur ? rgbUitHex(sl.veilKleur) : SITE_SLUIER.kleur;
    const a = sl.veilDekking ?? (isFotoRij ? SITE_SLUIER.dekking : 0);
    return { licht: meng(k, a, [255, 255, 255]), donker: meng(k, a, [0, 0, 0]) };
  }

  function toon() {
    const eigenAan = eigen.checked;
    dekking.disabled = !eigenAan;
    blur.disabled = !eigenAan;
    if (dekkingUit) dekkingUit.textContent = eigenAan ? nl(Number(dekking.value)) : "sitestandaard";
    if (blurUit) blurUit.textContent = eigenAan ? nl(Number(blur.value), 1) : "sitestandaard";

    const sluierAan = metSluier && isFotoRij && Boolean(sluierEigen?.checked);
    if (veilDekking) veilDekking.disabled = !sluierAan;
    if (randMil) randMil.disabled = !sluierAan;
    veilKleur.uitschakelen(!sluierAan);
    randKleur.uitschakelen(!sluierAan);
    if (veilDekkingUit) veilDekkingUit.textContent = sluierAan ? nl(Number(veilDekking?.value)) : "sitestandaard";
    if (randMilUit) randMilUit.textContent = sluierAan ? String(Number(randMil?.value)) : "geen";

    if (contrastEl) {
      // Glasdekking: eigen waarde, anders de sitestandaard (campo.css 1b: 0,7).
      const a = eigenAan ? Number(dekking.value) : START.dekking;
      const o = ondergrond();
      // In een fotorij staat de knop zelf op een glaspaneel: twee lagen glas.
      const onderKnop = isFotoRij ? mengGlas(a, o.licht) : o.licht;
      const knopSlecht = contrast(knoptekst, mengGlas(a, onderKnop));
      const tekstSlecht = contrast(TEKST_LICHT, mengGlas(a, o.licht));
      const onder = knopSlecht < WCAG_AA || tekstSlecht < WCAG_AA;
      contrastEl.textContent =
        `${eigenAan ? "" : "Sitestandaard glas. "}Slechtst denkbaar (witte foto): lichte tekst ${nl(tekstSlecht)}:1, ` +
        `knoptekst ${nl(knopSlecht)}:1` +
        (onder ? ` · onder ${nl(WCAG_AA, 1)}:1` : " · voldoet aan AA");
      contrastEl.classList.toggle("illustrator-rij-glas__contrast--fout", onder);
    }
    const gewijzigd =
      !gelijk(huidig(), opgeslagen) || (metSluier && isFotoRij && !gelijk(huidigSluier(), opgeslagenSluier));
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
    const style = el?.getAttribute("style") ?? "";
    opgeslagen = glasUitStyle(style);
    const heeftEigen = opgeslagen.dekking != null || opgeslagen.blurMil != null;
    eigen.checked = heeftEigen;
    dekking.value = String(opgeslagen.dekking ?? START.dekking);
    blur.value = String(opgeslagen.blurMil ?? START.blurMil);

    isFotoRij = Boolean(el?.classList.contains("rij--foto"));
    opgeslagenSluier = sluierUitStyle(style);
    if (sluierBox) sluierBox.hidden = !isFotoRij;
    if (metSluier && sluierEigen && veilDekking && randMil) {
      const sl = opgeslagenSluier;
      sluierEigen.checked = Object.values(sl).some((v) => v != null);
      veilKleur.zet(sl.veilKleur ?? START_SLUIER.veilKleur);
      veilDekking.value = String(sl.veilDekking ?? START_SLUIER.veilDekking);
      randMil.value = String(sl.randMil ?? START_SLUIER.randMil);
      randKleur.zet(sl.randKleur ?? START_SLUIER.randKleur);
    }
    if (!el) zetStatus(`Rij #${rijId} niet gevonden in index.php.`, { fout: true });
    toon();
  }

  eigen.addEventListener("change", toon);
  dekking.addEventListener("input", toon);
  blur.addEventListener("input", toon);
  sluierEigen?.addEventListener("change", toon);
  veilDekking?.addEventListener("input", toon);
  randMil?.addEventListener("input", toon);

  knop.addEventListener("click", () => {
    const site = siteId;
    const id = rijId;
    const waarden = huidig();
    const sluier = metSluier && isFotoRij ? huidigSluier() : undefined;
    void runIllustratorApply({
      knop,
      onStatus: (msg, opts) => zetStatus(msg, opts),
      bezigTekst: "Opslaan…",
      run: () => saveRijGlasOnSite({ site, id, ...waarden, ...(sluier ? { sluier } : {}) }),
      opOk: () => {
        opgeslagen = waarden;
        if (sluier) opgeslagenSluier = sluier;
        zetStatus(`#${id}: opgeslagen. Herlaad de site om te zien.`);
        meldSiteIndexGewijzigd(site);
      },
    }).then(() => toon());
  });

  window.addEventListener("illustrator:picker", () => void laad());
  void laad();
}

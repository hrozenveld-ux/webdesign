/* ============================================================
 * module:    illustrator-layout-props
 * doel:      layout #sjabloon — alleen afmetingen (CAM/standaard tokens)
 * exports:   initLayoutProps, getLayoutProps, applyLayoutPropsToHtml
 * ============================================================ */

import { collectieTegelsHtml, sjabloonById } from "./illustrator-sjablonen.js";
import { getRightPaneMode } from "./illustrator-right-pane.js";
import { getGekozenSjabloonId } from "./illustrator-layout-select.js";

/**
 * @typedef {{
 *   kolom1Mil?: number,
 *   gapMil?: number,
 *   kolom2Mil?: number,
 *   stapelHoogteMil?: number,
 *   podiumRijHoogteMil?: number,
 *   breedteXw?: number,
 *   collectieGapMil?: number,
 *   collectieK?: number,
 *   collectieR?: number,
 *   menubalkHoogteMil?: number,
 *   footerHoogteMil?: number,
 *   footerGapMil?: number,
 * }} LayoutProps
 */

/** Footer: 3× 1fr over volle breedte + gap + min-hoogte. */
const FOOTER_VELDEN = /** @type {(keyof LayoutProps)[]} */ ([
  "footerGapMil",
  "footerHoogteMil",
]);

/** Stapel(b1, gap, b2) + stapel-hoogte en podiumrij-hoogte (beide × --xw, onafhankelijk). */
const STAPEL_VELDEN = /** @type {(keyof LayoutProps)[]} */ ([
  "kolom1Mil",
  "gapMil",
  "kolom2Mil",
  "stapelHoogteMil",
  "podiumRijHoogteMil",
]);

/** @type {Record<string, (keyof LayoutProps)[]>} */
const SJABLOON_VELDEN = {
  "geen-leeg": ["podiumRijHoogteMil"],
  "geen-gecentreerd": ["breedteXw", "podiumRijHoogteMil"],
  "menubalk--1": ["menubalkHoogteMil"],
  "geen-footer": FOOTER_VELDEN,
  "stapel-288-700": STAPEL_VELDEN,
  "stapel-480-480": STAPEL_VELDEN,
  "collectie-span": ["collectieGapMil", "collectieK", "collectieR"],
  "stapel-collectie": [...STAPEL_VELDEN, "collectieGapMil", "collectieK", "collectieR"],
};

const LABELS = /** @type {Record<keyof LayoutProps, string>} */ ({
  kolom1Mil: "Breedte 1 (mil)",
  gapMil: "Gap (mil)",
  kolom2Mil: "Breedte 2 (mil)",
  stapelHoogteMil: "Stapel-hoogte (×--xw)",
  podiumRijHoogteMil: "Podiumrij-hoogte (×--xw)",
  breedteXw: "Breedte blok (×--xw)",
  collectieGapMil: "Collectie gap (mil)",
  collectieK: "Kolommen (k)",
  collectieR: "Rijen (r)",
  menubalkHoogteMil: "Menubalk-hoogte (×--xw)",
  footerHoogteMil: "Footer-min. hoogte (×--xw)",
  footerGapMil: "Gap (mil)",
});

/** Zelfde schaal voor Stapel-kolom 1 en 2 (mil × --xw in CSS). */
const STAPEL_BREEDTE_MIL = { min: 0, max: 960, step: 4 };

/** @type {Record<keyof LayoutProps, { min: number, max: number, step: number }>} */
const RANGE = {
  kolom1Mil: STAPEL_BREEDTE_MIL,
  gapMil: { min: 0, max: 48, step: 1 },
  kolom2Mil: STAPEL_BREEDTE_MIL,
  stapelHoogteMil: { min: 0, max: 720, step: 20 },
  podiumRijHoogteMil: { min: 0, max: 720, step: 20 },
  breedteXw: { min: 0, max: 1000, step: 20 },
  collectieGapMil: { min: 0, max: 64, step: 1 },
  collectieK: { min: 1, max: 6, step: 1 },
  collectieR: { min: 1, max: 4, step: 1 },
  menubalkHoogteMil: { min: 0, max: 200, step: 4 },
  footerHoogteMil: { min: 0, max: 400, step: 8 },
  footerGapMil: { min: 0, max: 48, step: 1 },
};

/** @type {LayoutProps} */
let state = {};
let actiefSjabloonId = "";

/** @param {string} style */
function varsUitStyle(style) {
  /** @type {Record<string, number>} */
  const out = {};
  for (const m of String(style ?? "").matchAll(/--([a-z0-9-]+):\s*([\d.]+)/gi)) {
    out[m[1]] = Number(m[2]);
  }
  return out;
}

/** @param {HTMLElement} el */
function varsVanEl(el) {
  return varsUitStyle(el.getAttribute("style") ?? "");
}

/**
 * @param {string} sjabloonId
 * @returns {LayoutProps}
 */
function defaultsVoorSjabloon(sjabloonId) {
  const sj = sjabloonById(sjabloonId);
  /** @type {LayoutProps} */
  const d = {
    kolom1Mil: 320,
    gapMil: 12,
    kolom2Mil: 668,
    stapelHoogteMil: 400,
    podiumRijHoogteMil: 400,
    breedteXw: 900,
    collectieGapMil: 12,
    collectieK: 4,
    collectieR: 2,
    menubalkHoogteMil: 40,
    footerHoogteMil: 100,
    footerGapMil: 12,
  };
  if (!sj) return d;

  const doc = new DOMParser().parseFromString(sj.html, "text/html");
  const root = doc.body.firstElementChild;
  if (!(root instanceof HTMLElement)) return d;

  const g01 = root.matches(".gridshell--g01") ? root : root.querySelector(".gridshell--g01");
  if (g01 instanceof HTMLElement) {
    const v = varsVanEl(g01);
    if (v["g01-kol-menu-w"] != null) d.kolom1Mil = v["g01-kol-menu-w"];
    if (v["g01-kol-gal-w"] != null) d.kolom2Mil = v["g01-kol-gal-w"];
    if (v["g01-gap-mil"] != null) d.gapMil = v["g01-gap-mil"];
    if (v["g01-rij-inhoud-h"] != null) {
      d.stapelHoogteMil = v["g01-rij-inhoud-h"];
      d.podiumRijHoogteMil = v["g01-rij-inhoud-h"];
    }
  }

  const collectie = root.matches(".collectie") ? root : root.querySelector(".collectie");
  if (collectie instanceof HTMLElement) {
    const v = varsVanEl(collectie);
    if (v["collectie-gap-mil"] != null) d.collectieGapMil = v["collectie-gap-mil"];
    if (v["collectie-k"] != null) d.collectieK = v["collectie-k"];
    if (v["collectie-r"] != null) d.collectieR = v["collectie-r"];
  }

  if (sjabloonId === "geen-gecentreerd") {
    const w = /width:\s*calc\(var\(--xw\)\s*\*\s*(\d+)/i.exec(root.getAttribute("style") ?? "");
    if (w) d.breedteXw = Number(w[1]);
  }

  if (sjabloonId === "menubalk--1" && root.matches(".menubalk--1")) {
    d.menubalkHoogteMil = 40;
  }
  if (sjabloonId === "geen-footer" && root.matches(".geen-footer")) {
    d.footerHoogteMil = 100;
    const v = varsVanEl(root);
    if (v["footer-gap-mil"] != null) d.footerGapMil = v["footer-gap-mil"];
  }

  return d;
}

/** @param {HTMLElement} el @param {number|undefined} mil */
function zetMenubalkHoogte(el, mil) {
  if (!(el instanceof HTMLElement) || mil == null) return;
  const h = mil > 0 ? `calc(var(--xw) * ${mil})` : "0";
  el.style.setProperty("--menubalk-h", h);
  el.style.height = h;
  el.style.minHeight = h;
}

/** @param {HTMLElement} el @param {number|undefined} mil */
function zetFooterMinHoogte(el, mil) {
  if (!(el instanceof HTMLElement) || mil == null) return;
  const h = mil > 0 ? `calc(var(--xw) * ${mil})` : "0";
  el.style.minHeight = h;
}

/** @param {HTMLElement} footer @param {LayoutProps} p */
function zetFooterDriekolommen(footer, p) {
  if (!(footer instanceof HTMLElement)) return;
  const gap = p.footerGapMil ?? 12;
  footer.dataset.footerLayout = "3k";
  footer.style.setProperty("--footer-gap-mil", String(gap));
  for (const oude of [
    "--footer-k1-mil",
    "--footer-k2-mil",
    "--footer-k3-mil",
    "--footer-kolommen",
    "--footer-context-mil",
    "--footer-rand-mil",
  ]) {
    footer.style.removeProperty(oude);
  }
}

/** @returns {{ props: LayoutProps, sjabloonId: string }} */
export function getLayoutProps() {
  return { props: { ...state }, sjabloonId: actiefSjabloonId };
}

/**
 * Volledige Stapel-tokens op .gridshell--g01 (gap/kolommen niet alleen via :root).
 * @param {HTMLElement} g01
 * @param {LayoutProps} p
 */
function zetStapelTokens(g01, p) {
  const k1 = p.kolom1Mil ?? 320;
  const k2 = p.kolom2Mil ?? 668;
  const gap = p.gapMil ?? 12;
  const stapelH = p.stapelHoogteMil ?? 400;
  const context = k1 + k2 + gap;
  g01.style.setProperty("--g01-kol-menu-w", String(k1));
  g01.style.setProperty("--g01-kol-gal-w", String(k2));
  g01.style.setProperty("--g01-gap-mil", String(gap));
  g01.style.setProperty("--g01-gap", `calc(var(--xw) * ${gap})`);
  g01.style.setProperty("--stapel-context-mil", String(context));
  g01.style.setProperty("--stapel-rand-mil", String(Math.max(0, (1000 - context) / 2)));
  g01.style.setProperty(
    "--g01-kolommen",
    `calc(var(--xw) * ${k1}) calc(var(--xw) * ${k2})`,
  );
  g01.style.setProperty("--g01-rij-inhoud-h", String(stapelH));
  g01.style.setProperty("--g01-rijen", stapelH > 0 ? `calc(var(--xw) * ${stapelH})` : "0");
}

/**
 * geen-leeg / geen-gecentreerd: hoogte alleen op déze rij.
 * Gebruik --rij-h-mil (lokaal), niet --g01-rij-inhoud-h (gedeeld / gridshell / hero).
 */
function zetGeenRijHoogte(el, podiumRijHoogteMil) {
  if (!(el instanceof HTMLElement) || podiumRijHoogteMil == null) return;
  el.style.removeProperty("--g01-rij-inhoud-h");
  el.style.setProperty("--rij-h-mil", String(podiumRijHoogteMil));
  el.style.minHeight =
    podiumRijHoogteMil > 0 ? `calc(var(--xw) * ${podiumRijHoogteMil})` : "0";
  el.style.height =
    podiumRijHoogteMil > 0 ? `calc(var(--xw) * ${podiumRijHoogteMil})` : "0";
}

/**
 * @param {string} html
 * @param {string} sjabloonId
 * @param {LayoutProps} props
 */
export function applyLayoutPropsToHtml(html, sjabloonId, props) {
  const raw = String(html ?? "").trim();
  if (!raw) return raw;
  const d = defaultsVoorSjabloon(sjabloonId);
  const p = { ...d, ...props };
  const doc = new DOMParser().parseFromString(raw, "text/html");
  const root = doc.body.firstElementChild;
  if (!(root instanceof HTMLElement)) return raw;

  let rootEl = root;
  let g01 = root.matches(".gridshell--g01") ? root : root.querySelector(".gridshell--g01");
  if (g01 instanceof HTMLElement && sjabloonId.startsWith("stapel")) {
    if (rootEl === g01) {
      const wrapEl = doc.createElement("div");
      wrapEl.className = "stapel-wrap";
      g01.replaceWith(wrapEl);
      wrapEl.append(g01);
      rootEl = wrapEl;
    }
    zetStapelTokens(g01, p);
  } else if (g01 instanceof HTMLElement) {
    zetStapelTokens(g01, p);
  }
  // Preview-podiumhoogte zit op .illustrator-layout-preview__stage, niet op deploy-HTML.

  const collectie = root.matches(".collectie") ? root : root.querySelector(".collectie");
  if (collectie instanceof HTMLElement) {
    if (p.collectieGapMil != null) collectie.style.setProperty("--collectie-gap-mil", String(p.collectieGapMil));
    if (p.collectieK != null) collectie.style.setProperty("--collectie-k", String(p.collectieK));
    if (p.collectieR != null) collectie.style.setProperty("--collectie-r", String(p.collectieR));
    /* Geen CSS leest --collectie-r: rijen = aantal plaatshouder-tegels (k × r). */
    const alleenTegels = [...collectie.children].every((el) => el.matches(".collectie__tegel"));
    if (alleenTegels && p.collectieK && p.collectieR) {
      collectie.innerHTML = collectieTegelsHtml(p.collectieK * p.collectieR);
    }
  }

  if (sjabloonId === "geen-gecentreerd") {
    const bw = Math.max(0, Number(p.breedteXw) || 0);
    root.style.width = bw > 0 ? `calc(var(--xw) * ${bw})` : "0";
    root.style.maxWidth = "100%";
    root.style.marginInline = "auto";
    root.style.alignSelf = "center";
    root.style.display = "flex";
    root.style.flexDirection = "column";
    root.style.alignItems = "center";
    root.style.justifyContent = "center";
    zetGeenRijHoogte(root, p.podiumRijHoogteMil);
  }
  if (sjabloonId === "geen-leeg") {
    zetGeenRijHoogte(root, p.podiumRijHoogteMil);
  }

  const menubalk = root.matches(".menubalk--1") ? root : root.querySelector(".menubalk--1");
  if (menubalk instanceof HTMLElement) {
    zetMenubalkHoogte(menubalk, p.menubalkHoogteMil);
  }

  const footer = root.matches(".geen-footer") ? root : root.querySelector(".geen-footer");
  if (footer instanceof HTMLElement) {
    if (sjabloonId === "geen-footer") zetFooterDriekolommen(footer, p);
    zetFooterMinHoogte(footer, p.footerHoogteMil);
  }

  const outRoot = doc.body.firstElementChild;
  return outRoot ? outRoot.outerHTML.trim() : doc.body.innerHTML.trim();
}

/**
 * @param {HTMLElement|null} mount
 * @param {{ onChange?: () => void }} [hooks]
 */
export function initLayoutProps(mount, hooks = {}) {
  const onChange = typeof hooks.onChange === "function" ? hooks.onChange : () => {};
  const notify = () => {
    if (getRightPaneMode() === "layout") onChange();
  };

  /** @param {string} sjabloonId */
  function render(sjabloonId) {
    actiefSjabloonId = sjabloonId;
    state = defaultsVoorSjabloon(sjabloonId);
    if (!mount) return;
    mount.replaceChildren();
    const keys = SJABLOON_VELDEN[sjabloonId];
    if (!keys?.length) {
      mount.hidden = true;
      return;
    }
    mount.hidden = false;
    mount.className = "illustrator-preview-props illustrator-layout-props";
    for (const key of keys) {
      const wrap = document.createElement("label");
      wrap.className = "illustrator-preview-props__rij";
      const lab = document.createElement("span");
      lab.className = "illustrator-preview-props__label";
      lab.textContent = LABELS[key] ?? key;

      const inp = document.createElement("input");
      inp.type = "range";
      const cfg = RANGE[key] ?? { min: 0, max: 100, step: 1 };
      inp.min = String(cfg.min);
      inp.max = String(cfg.max);
      inp.step = String(cfg.step);
      inp.value = String(state[key] ?? cfg.min);
      inp.addEventListener("input", () => {
        state = { ...state, [key]: Number(inp.value) };
        notify();
      });
      wrap.append(lab, inp);
      mount.append(wrap);
    }
    notify();
  }

  /* Alleen bij een ander sjabloon opnieuw opbouwen — focus op #sjabloon wist geen sliders. */
  window.addEventListener("illustrator:right-pane", (ev) => {
    if (/** @type {CustomEvent} */ (ev).detail?.mode !== "layout") return;
    const id = getGekozenSjabloonId();
    if (id !== actiefSjabloonId) render(id);
  });

  return { render, getProps: () => ({ ...state }) };
}
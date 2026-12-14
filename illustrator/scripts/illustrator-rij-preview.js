/* ============================================================
 * module:    illustrator-rij-preview
 * doel:      getrouwe preview van één podiumrij (shadow DOM) waarin je
 *            elementen aanklikt om ze te selecteren.
 *              - site-CSS via illustrator-rij-css (:root → :host, fonts)
 *              - schaal: --sw/--sh op de host = previewbreedte, zodat de
 *                site-keten --stage-w → --xw/--yh/--fh klopt (1000 mil = breedte)
 *              - voorouders (podium › … › podium__vulling) nagebouwd, zodat
 *                selectors als `.podium__vulling > .pr2` raken; hun eigen
 *                hoogte/overflow geneutraliseerd
 *              - elk element van de rij draagt data-ill-pad="<rij>:<n>"
 *                (server, illustrator-row-preview.php?annotate=1)
 * exports:   createRijPreview
 * ============================================================ */

import { illustratorUrl, siteBase as siteBasePad } from "./illustrator-url.js";
import { laadSiteSheets } from "./illustrator-rij-css.js";
import {
  absolutizeRowAssets,
  hydrateHeroBeelden,
  initRowPreviewRuntime,
  absoluteSiteResourceUrl,
} from "./illustrator-preview-row-hydrate.js";

/** Verhouding stage-h / stage-w zoals standaard.css (--ideal). */
const IDEAAL = 1.75;

const PREVIEW_CSS = `
:host { display: block; position: relative; }
.ill-stage { position: relative; width: 100%; }
.ill-body { margin: 0 !important; min-height: 0 !important; height: auto !important; overflow: visible !important; }
.ill-anc {
  height: auto !important; min-height: 0 !important; max-height: none !important;
  overflow: visible !important; position: relative !important;
  width: 100% !important; max-width: none !important; margin: 0 !important;
  padding: 0 !important; inset: auto !important; transform: none !important;
}
.ill-anc:not(.ill-anc--ouder) { display: block !important; }
/* Hero-rij: vult op de site de hele stage (min-height: 100% van .podium__vulling).
   Zonder vaste hoogte van de voorouders wordt dat 0 → geef ze de stage-hoogte. */
.ill-stage--hero .ill-anc { height: var(--stage-h, calc(var(--sw) * 1.75)) !important; }
/* Plekhouders voor de broers van de rij: wel in de DOM (voor :has(), ~, :nth-child), nooit zichtbaar */
.ill-plek { display: none !important; }
.ill-stage--kiezen .ill-body * { cursor: crosshair !important; }
.ill-overlay { position: absolute; inset: 0; pointer-events: none; z-index: 2147483000; }
.ill-box { position: absolute; box-sizing: border-box; pointer-events: none; display: none; }
.ill-box--hover { outline: 1px dashed #2563eb; background: rgb(37 99 235 / 0.06); }
.ill-box--sel { outline: 2px solid #db2777; box-shadow: 0 0 0 9999px rgb(15 23 42 / 0.08); }
.ill-box__label {
  position: absolute; left: -2px; bottom: 100%;
  font: 600 11px/1.4 ui-sans-serif, system-ui, sans-serif;
  color: #fff; background: #db2777; padding: 1px 6px; white-space: nowrap;
  border-radius: 3px 3px 0 0; max-width: 60ch; overflow: hidden; text-overflow: ellipsis;
}
.ill-box--onder > .ill-box__label { bottom: auto; top: 100%; border-radius: 0 0 3px 3px; }
.ill-leeg { padding: 16px; font: 14px/1.5 system-ui, sans-serif; color: #64748b; }
`;

/**
 * @typedef {{ n: number, el: HTMLElement, tag: string, label: string }} RijNode
 * @typedef {{ siteId: string, target: { kind: string, id?: string, label?: string } | null }} RijDoel
 */

/** Korte naam voor broodkruimel/label. @param {Element} el */
export function elementLabel(el) {
  const tag = el.tagName.toLowerCase();
  if (el.id) return `${tag}#${el.id}`;
  const cls = [...el.classList].find((c) => !c.startsWith("ill-") && !c.startsWith("is-"));
  return cls ? `${tag}.${cls}` : tag;
}

/**
 * @param {HTMLElement} mount
 * @param {{ onSelect?: (node: RijNode|null) => void, onGeladen?: (info: { selecteerbaar: boolean, fout?: boolean }) => void }} [hooks]
 */
export function createRijPreview(mount, hooks = {}) {
  const onSelect = hooks.onSelect ?? (() => {});
  const onGeladen = hooks.onGeladen ?? (() => {});

  const host = document.createElement("div");
  host.className = "illustrator-rij-preview__host";
  mount.replaceChildren(host);
  const shadow = host.attachShadow({ mode: "open" });

  const eigenSheet = new CSSStyleSheet();
  eigenSheet.replaceSync(PREVIEW_CSS);
  shadow.adoptedStyleSheets = [eigenSheet];

  const stage = document.createElement("div");
  stage.className = "ill-stage";
  const body = document.createElement("div");
  body.className = "ill-body";
  const overlay = document.createElement("div");
  overlay.className = "ill-overlay";
  const hoverBox = maakBox("ill-box ill-box--hover");
  const selBox = maakBox("ill-box ill-box--sel");
  overlay.append(hoverBox, selBox);
  stage.append(body, overlay);
  shadow.append(stage);

  let laadGen = 0;
  let rijId = "";
  let hash = "";
  let selecteerbaar = false;
  /** @type {HTMLElement|null} */
  let selEl = null;
  /** @type {HTMLElement|null} */
  let hoverEl = null;

  /* --- schaal ------------------------------------------------------ */
  function pasSchaalAan() {
    const w = Math.max(1, mount.clientWidth);
    host.style.setProperty("--sw", `${w}px`);
    host.style.setProperty("--sh", `${w * IDEAAL}px`);
    hertekenBoxen();
  }
  const ro = new ResizeObserver(() => pasSchaalAan());
  ro.observe(mount);

  /** px per mil in de preview */
  function xwPx() {
    return Math.max(1, mount.clientWidth) / 1000;
  }

  /* --- laden ------------------------------------------------------- */
  /** @param {RijDoel} doel */
  async function laad(doel) {
    const gen = ++laadGen;
    selecteer(null, { stil: true });
    zetHover(null);
    const { siteId, target } = doel;
    if (!siteId || !target) {
      body.replaceChildren(leeg("— kies een website en een onderdeel —"));
      rijId = "";
      hash = "";
      selecteerbaar = false;
      onGeladen({ selecteerbaar });
      return;
    }
    const url = illustratorUrl("illustrator-row-preview.php");
    url.searchParams.set("site", siteId);
    url.searchParams.set("kind", target.kind);
    if (target.kind === "rij" && target.id) {
      url.searchParams.set("id", target.id);
      url.searchParams.set("annotate", "1");
    }
    let data = null;
    let diagnose = "";
    try {
      const r = await fetch(url.href, { cache: "no-store" });
      const raw = await r.text();
      try {
        data = JSON.parse(raw);
      } catch {
        // Geen JSON: meestal een PHP-fout of -waarschuwing vóór de JSON
        const kaal = raw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300);
        diagnose = `HTTP ${r.status} van ${url.pathname}: ${kaal || "(leeg antwoord)"}`;
      }
    } catch (err) {
      diagnose = `Geen verbinding met ${url.pathname} (${String(err?.message ?? err)})`;
    }
    if (gen !== laadGen) return;
    if (!data?.ok) {
      const tekst = data?.error ? `Voorbeeld niet beschikbaar: ${data.error}` : `Voorbeeld niet beschikbaar — ${diagnose}`;
      if (diagnose) console.warn("illustrator-rij-preview:", diagnose);
      body.replaceChildren(leeg(tekst));
      selecteerbaar = false;
      onGeladen({ selecteerbaar, fout: true });
      return;
    }

    const siteBase = String(data.siteBase ?? siteBasePad(siteId));
    const cssHrefs = (Array.isArray(data.css) ? data.css : []).map((h) => absoluteSiteResourceUrl(String(h), siteBase));
    const sheets = await laadSiteSheets(cssHrefs);
    if (gen !== laadGen) return;
    shadow.adoptedStyleSheets = [...sheets, eigenSheet];

    rijId = target.kind === "rij" ? String(target.id ?? "") : "";
    hash = String(data.hash ?? "");
    selecteerbaar = Boolean(data.selecteerbaar);

    // Voorouders nabouwen; de rij komt in de diepste
    const voorouders = Array.isArray(data.voorouders) ? data.voorouders : [];
    /** @type {HTMLElement|null} */
    let top = null;
    /** @type {HTMLElement|null} */
    let diepste = null;
    voorouders.forEach((v, i) => {
      const tag = /^[a-z][a-z0-9-]*$/i.test(String(v.tag)) ? String(v.tag) : "div";
      const el = document.createElement(tag);
      if (v.class) el.className = String(v.class);
      if (v.id) el.id = String(v.id);
      el.classList.add("ill-anc");
      if (i === voorouders.length - 1) el.classList.add("ill-anc--ouder");
      if (diepste) diepste.append(el);
      else top = el;
      diepste = el;
    });

    const tpl = document.createElement("template");
    tpl.innerHTML = String(data.html ?? "");
    // Scope-wrapper van de extractor weghalen: anders breekt `ouder > .rij`
    for (const scope of tpl.content.querySelectorAll(".illustrator-row-preview-rij-scope")) {
      scope.replaceWith(...scope.childNodes);
    }
    const tmp = document.createElement("div");
    tmp.append(tpl.content);
    absolutizeRowAssets(tmp, siteBase);
    hydrateHeroBeelden(tmp, siteBase);
    if (!tmp.querySelector("*")) {
      body.replaceChildren(leeg("Dit onderdeel is leeg of niet gevonden in de index."));
    } else if (top && diepste) {
      const broers = Array.isArray(data.broers) ? data.broers : [];
      const rijPlek = broers.findIndex((b) => b?.rij);
      if (rijPlek < 0) {
        diepste.append(...tmp.childNodes);
      } else {
        broers.slice(0, rijPlek).forEach((b) => diepste.append(plekhouder(b)));
        diepste.append(...tmp.childNodes);
        broers.slice(rijPlek + 1).forEach((b) => diepste.append(plekhouder(b)));
      }
      body.replaceChildren(top);
    } else {
      body.replaceChildren(...tmp.childNodes);
    }

    stage.classList.remove("ill-stage--hero");
    await initRowPreviewRuntime(body);
    if (gen !== laadGen) return;
    pasSchaalAan();
    // Vangnet: een hero die op de site 100% van de stage-hoogte pakt, wordt hier 0 hoog
    // (voorouders hebben geen vaste hoogte). Dan de voorouders de stage-hoogte geven.
    const hero = body.querySelector(".ill-anc--ouder > [data-podium-hero], .ill-anc--ouder > .podium-hero");
    if (hero instanceof HTMLElement && hero.getBoundingClientRect().height < 20) {
      stage.classList.add("ill-stage--hero");
    }
    stage.classList.toggle("ill-stage--kiezen", selecteerbaar);
    pasSchaalAan();
    onGeladen({ selecteerbaar });
  }

  /* --- selectie ---------------------------------------------------- */
  /** @param {EventTarget|null} t */
  function vindPadEl(t, { ouder = false } = {}) {
    let el = t instanceof Element ? t.closest("[data-ill-pad]") : null;
    if (el && ouder) el = el.parentElement?.closest("[data-ill-pad]") ?? el;
    return el instanceof HTMLElement ? el : null;
  }

  /** @param {HTMLElement} el */
  function nodeVan(el) {
    const pad = el.dataset.illPad ?? "";
    const n = Number(pad.slice(pad.lastIndexOf(":") + 1));
    return { n, el, tag: el.tagName.toLowerCase(), label: elementLabel(el) };
  }

  /** @param {number|null} n @param {{ stil?: boolean }} [opts] */
  function selecteer(n, opts = {}) {
    selEl = n === null ? null : vindEl(n);
    hertekenBoxen();
    if (!opts.stil) onSelect(selEl ? nodeVan(selEl) : null);
  }

  /** @param {number} n */
  function vindEl(n) {
    if (!rijId) return null;
    const el = body.querySelector(`[data-ill-pad="${CSS.escape(`${rijId}:${n}`)}"]`);
    return el instanceof HTMLElement ? el : null;
  }

  /** Keten van selecteerbare voorouders, rij-root eerst. @param {HTMLElement} el */
  function keten(el) {
    /** @type {RijNode[]} */
    const uit = [];
    for (let p = /** @type {Element|null} */ (el); p; p = p.parentElement) {
      if (p instanceof HTMLElement && p.dataset.illPad) uit.unshift(nodeVan(p));
    }
    return uit;
  }

  /** @param {HTMLElement|null} el */
  function zetHover(el) {
    hoverEl = el && el !== selEl ? el : null;
    hertekenBoxen();
  }

  function hertekenBoxen() {
    plaatsBox(hoverBox, hoverEl, "");
    plaatsBox(selBox, selEl, selEl ? elementLabel(selEl) : "");
  }

  /** @param {HTMLElement} box @param {HTMLElement|null} el @param {string} label */
  function plaatsBox(box, el, label) {
    if (!el || !el.isConnected) {
      box.style.display = "none";
      return;
    }
    const s = stage.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    box.style.display = "block";
    box.style.left = `${r.left - s.left}px`;
    box.style.top = `${r.top - s.top}px`;
    box.style.width = `${Math.max(2, r.width)}px`;
    box.style.height = `${Math.max(2, r.height)}px`;
    const lab = box.querySelector(".ill-box__label");
    if (lab) {
      lab.textContent = label;
      lab.hidden = !label;
      box.classList.toggle("ill-box--onder", r.top - s.top < 18);
    }
  }

  // Klikken = selecteren; site-gedrag (links, knoppen, formulieren) onderdrukken
  stage.addEventListener(
    "click",
    (ev) => {
      if (!selecteerbaar) return;
      ev.preventDefault();
      ev.stopPropagation();
      const el = vindPadEl(ev.target, { ouder: ev.altKey });
      selEl = el;
      hoverEl = null;
      hertekenBoxen();
      onSelect(el ? nodeVan(el) : null);
    },
    true,
  );
  for (const type of ["submit", "auxclick", "dblclick"]) {
    stage.addEventListener(type, (ev) => selecteerbaar && ev.preventDefault(), true);
  }
  stage.addEventListener("pointermove", (ev) => {
    if (!selecteerbaar) return;
    const el = vindPadEl(ev.target, { ouder: ev.altKey });
    if (el !== hoverEl) zetHover(el);
  });
  stage.addEventListener("pointerleave", () => zetHover(null));

  // Overlay volgt layout-wijzigingen (fonts, hero, live stijl)
  const roInhoud = new ResizeObserver(() => hertekenBoxen());
  roInhoud.observe(body);

  return {
    laad,
    selecteer,
    vindEl,
    keten,
    hertekenBoxen,
    xwPx,
    get rijId() {
      return rijId;
    },
    get hash() {
      return hash;
    },
    get selecteerbaar() {
      return selecteerbaar;
    },
    get geselecteerd() {
      return selEl ? nodeVan(selEl) : null;
    },
  };
}

/** Onzichtbare plekhouder voor een broer van de rij. @param {{tag?: string, id?: string, class?: string}} b */
function plekhouder(b) {
  const tag = /^[a-z][a-z0-9-]*$/i.test(String(b?.tag ?? "")) ? String(b.tag) : "div";
  const el = document.createElement(tag);
  if (b?.class) el.className = String(b.class);
  if (b?.id) el.id = String(b.id);
  el.classList.add("ill-plek");
  el.setAttribute("aria-hidden", "true");
  return el;
}

/** @param {string} cls */
function maakBox(cls) {
  const box = document.createElement("div");
  box.className = cls;
  const lab = document.createElement("span");
  lab.className = "ill-box__label";
  box.append(lab);
  return box;
}

/** @param {string} tekst */
function leeg(tekst) {
  const p = document.createElement("p");
  p.className = "ill-leeg";
  p.textContent = tekst;
  return p;
}

/* ============================================================
 * module:    illustrator-rij-props
 * doel:      instellingen voor het geselecteerde element in de rij-preview
 *            (grootte, ruimte, plaats/uitlijning, positie, inhoud, kolommen,
 *            vlak). Toont de huidige waarde (inline = "gezet", anders uit de
 *            site-CSS) en meldt elke wijziging als { prop: waarde|null }.
 *            Waarden zijn mil (×--xw), kleuren {hex, alpha}, of vaste woorden —
 *            precies wat illustrator-rij-patch.php accepteert.
 * exports:   renderRijProps, cssVoorDecl
 * ============================================================ */

import { maakKleurVeld } from "./illustrator-kleur-veld.js";

/** @typedef {number|string|{hex:string,alpha:number}|number[]|null} DeclWaarde */
/** @typedef {Record<string, DeclWaarde>} Decls */

const MATEN = new Set([
  "width", "height", "min-height", "max-width", "padding", "margin-top", "margin-bottom",
  "top", "left", "border-radius", "border-width", "gap",
]);

/**
 * CSS-tekst voor de preview — gelijk aan wat de server wegschrijft.
 * @param {string} prop @param {DeclWaarde} v
 * @returns {string|null}
 */
export function cssVoorDecl(prop, v) {
  if (v === null || v === undefined) return null;
  if (MATEN.has(prop)) {
    if (v === "auto" || v === "100%") return String(v);
    const n = rond(Number(v));
    return n === 0 ? "0" : `calc(var(--xw) * ${n})`;
  }
  if (prop === "background-color" || prop === "border-color") {
    const k = /** @type {{hex:string,alpha:number}} */ (v);
    const a = rond(k.alpha);
    if (a >= 1) return k.hex;
    const h = k.hex.slice(1);
    return `rgb(${parseInt(h.slice(0, 2), 16)} ${parseInt(h.slice(2, 4), 16)} ${parseInt(h.slice(4, 6), 16)} / ${a})`;
  }
  if (prop === "grid-template-columns" && Array.isArray(v)) {
    return v.map((fr) => `minmax(0, ${rond(fr)}fr)`).join(" ");
  }
  return String(typeof v === "number" ? rond(v) : v);
}

/** @param {number} n */
function rond(n) {
  return Math.round(Number(n) * 100) / 100;
}

/**
 * @param {HTMLElement} mount
 * @param {{
 *   el: HTMLElement,
 *   xwPx: number,
 *   pending: Decls,
 *   onDecl: (decls: Decls) => void,
 * }} opts
 */
export function renderRijProps(mount, { el, xwPx, pending, onDecl }) {
  mount.replaceChildren();
  const cs = getComputedStyle(el);
  const ouderCs = el.parentElement ? getComputedStyle(el.parentElement) : null;

  /** Gezette waarde (pending > inline), anders undefined. @param {string} prop */
  function gezet(prop) {
    if (prop in pending) return pending[prop];
    const inl = el.style.getPropertyValue(prop).trim();
    if (!inl) return undefined;
    return leesInline(prop, inl);
  }

  /** @param {string} prop @param {string} inl */
  function leesInline(prop, inl) {
    if (MATEN.has(prop)) {
      if (inl === "auto" || inl === "100%") return inl;
      const m = /calc\(\s*var\(--xw\)\s*\*\s*(-?[\d.]+)\s*\)/.exec(inl);
      if (m) return Number(m[1]);
      if (inl === "0") return 0;
      const px = /^(-?[\d.]+)px$/.exec(inl);
      return px ? rond(Number(px[1]) / xwPx) : undefined;
    }
    if (prop === "background-color" || prop === "border-color") return kleurUit(inl);
    if (/^--/.test(prop) || prop === "opacity") return Number(inl);
    return inl;
  }

  /** Huidige effectieve waarde in mil (computed). @param {string} prop */
  function computedMil(prop) {
    const px = parseFloat(cs.getPropertyValue(prop));
    return Number.isFinite(px) ? rond(px / xwPx) : 0;
  }

  /** @param {Decls} d */
  function zet(d) {
    onDecl(d);
  }

  /* ---------------- UI-bouwstenen ---------------- */
  function groep(titel) {
    const g = document.createElement("fieldset");
    g.className = "illustrator-rij-props__groep";
    const lg = document.createElement("legend");
    lg.textContent = titel;
    g.append(lg);
    mount.append(g);
    return g;
  }

  /**
   * @param {HTMLElement} g @param {string} label @param {string[]} props
   * @param {HTMLElement} control
   */
  function rij(g, label, props, control) {
    const r = document.createElement("div");
    r.className = "illustrator-rij-props__rij";
    const isGezet = props.some((p) => gezet(p) !== undefined && gezet(p) !== null);
    r.classList.toggle("illustrator-rij-props__rij--gezet", isGezet);
    const lab = document.createElement("span");
    lab.className = "illustrator-rij-props__label";
    lab.textContent = label;
    lab.title = isGezet ? "Ingesteld op dit element" : "Komt uit de site-CSS";
    const wis = document.createElement("button");
    wis.type = "button";
    wis.className = "illustrator-rij-props__wis";
    wis.textContent = "↺";
    wis.title = "Terug naar de site-CSS";
    wis.setAttribute("aria-label", `${label}: terug naar de site-CSS`);
    wis.hidden = !isGezet;
    wis.addEventListener("click", () => {
      zet(Object.fromEntries(props.map((p) => [p, null])));
    });
    r.append(lab, control, wis);
    g.append(r);
    return r;
  }

  /**
   * Schuif + getal (mil).
   * @param {HTMLElement} g @param {string} label @param {string} prop
   * @param {{ min: number, max: number, step?: number, mee?: string[], extra?: Decls }} o
   *   mee: eigenschappen die dezelfde waarde krijgen (bv. min-height bij height)
   */
  function maat(g, label, prop, o) {
    const huidig = gezet(prop);
    const start = typeof huidig === "number" ? huidig : Math.round(computedMil(prop));
    const wrap = document.createElement("div");
    wrap.className = "illustrator-rij-props__maat";
    const range = document.createElement("input");
    range.type = "range";
    range.min = String(o.min);
    range.max = String(Math.max(o.max, Math.ceil(start)));
    range.step = String(o.step ?? 1);
    range.value = String(start);
    range.setAttribute("aria-label", label);
    const num = document.createElement("input");
    num.type = "number";
    num.className = "illustrator-rij-props__getal";
    num.step = String(o.step ?? 1);
    num.value = String(start);
    num.setAttribute("aria-label", `${label} (mil)`);
    const stuur = (/** @type {number} */ v) => {
      if (!Number.isFinite(v)) return;
      /** @type {Decls} */
      const d = { [prop]: v, ...(o.extra ?? {}) };
      for (const m of o.mee ?? []) d[m] = v;
      zet(d);
    };
    range.addEventListener("input", () => {
      num.value = range.value;
      stuur(Number(range.value));
    });
    num.addEventListener("change", () => {
      range.value = num.value;
      stuur(Number(num.value));
    });
    wrap.append(range, num);
    rij(g, label, [prop, ...(o.mee ?? [])], wrap);
  }

  /**
   * Knoppenrij met vaste keuzes.
   * @param {HTMLElement} g @param {string} label
   * @param {{ tekst: string, titel?: string, decls: Decls }[]} keuzes
   * @param {string[]} props @param {(k: Decls) => boolean} isActief
   */
  function keuze(g, label, keuzes, props, isActief) {
    const wrap = document.createElement("div");
    wrap.className = "illustrator-rij-props__keuzes";
    wrap.setAttribute("role", "group");
    wrap.setAttribute("aria-label", label);
    for (const k of keuzes) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = k.tekst;
      if (k.titel) b.title = k.titel;
      b.setAttribute("aria-pressed", isActief(k.decls) ? "true" : "false");
      b.addEventListener("click", () => zet(k.decls));
      wrap.append(b);
    }
    rij(g, label, props, wrap);
  }

  /** @param {HTMLElement} g @param {string} label @param {string} prop @param {boolean} [metDekking] */
  function kleur(g, label, prop, metDekking = true) {
    const huidig = /** @type {{hex:string,alpha:number}|undefined} */ (gezet(prop));
    const uitCss = kleurUit(cs.getPropertyValue(prop));
    // Doorzichtig uit de CSS (rgba(0,0,0,0)) niet als zwart tonen
    const start = huidig ?? (uitCss && uitCss.alpha > 0 ? uitCss : { hex: "#ffffff", alpha: 0 });
    const wrap = document.createElement("div");
    wrap.className = "illustrator-rij-props__kleur";
    const veld = maakKleurVeld({ label, waarde: start.hex, onKleur: () => stuur() });
    const dek = document.createElement("input");
    dek.type = "range";
    dek.min = "0";
    dek.max = "100";
    dek.step = "5";
    dek.value = String(Math.round((huidig ? start.alpha : start.alpha || 1) * 100));
    dek.title = "Dekking";
    dek.setAttribute("aria-label", `${label} — dekking`);
    dek.hidden = !metDekking;
    const stuur = () => zet({ [prop]: { hex: veld.waarde(), alpha: Number(dek.value) / 100 } });
    dek.addEventListener("input", stuur);
    wrap.append(veld.el, dek);
    rij(g, label, [prop], wrap);
  }

  /* ---------------- Groepen ---------------- */
  const gGrootte = groep("Grootte");
  maat(gGrootte, "Breedte", "width", { min: 0, max: 1000, extra: { "max-width": "100%" } });
  maat(gGrootte, "Hoogte", "height", { min: 0, max: 1000, mee: ["min-height"] });

  const gRuimte = groep("Ruimte");
  maat(gRuimte, "Binnenruimte", "padding", { min: 0, max: 120 });
  maat(gRuimte, "Ruimte boven", "margin-top", { min: -200, max: 400 });
  maat(gRuimte, "Ruimte onder", "margin-bottom", { min: -200, max: 400 });

  const gPlaats = groep("Plaats");
  const hz = gezet("margin-inline");
  keuze(
    gPlaats,
    "Horizontaal",
    [
      { tekst: "Links", decls: { "margin-inline": "0 auto", "align-self": "flex-start" } },
      { tekst: "Midden", decls: { "margin-inline": "auto", "align-self": "center" } },
      { tekst: "Rechts", decls: { "margin-inline": "auto 0", "align-self": "flex-end" } },
    ],
    ["margin-inline", "align-self"],
    (d) => d["margin-inline"] === hz,
  );
  const ta = gezet("text-align") ?? cs.textAlign;
  keuze(
    gPlaats,
    "Tekst",
    [
      { tekst: "Links", decls: { "text-align": "left" } },
      { tekst: "Midden", decls: { "text-align": "center" } },
      { tekst: "Rechts", decls: { "text-align": "right" } },
      { tekst: "Uitvullen", decls: { "text-align": "justify" } },
    ],
    ["text-align"],
    (d) => d["text-align"] === (ta === "start" ? "left" : ta),
  );
  const pos = String(gezet("position") ?? cs.position);
  const ouderStatisch = ouderCs?.position === "static";
  keuze(
    gPlaats,
    "Positie",
    [
      { tekst: "Normaal", titel: "In de stroom van de pagina", decls: { position: null, top: null, left: null } },
      { tekst: "Verschoven", titel: "Op zijn plek, met een verschuiving", decls: { position: "relative" } },
      {
        tekst: "Vrij",
        titel: ouderStatisch
          ? "Vrij binnen het bovenliggende element (dat krijgt position: relative)"
          : "Vrij binnen het bovenliggende element",
        decls: { position: "absolute", top: computedMil("top") || 0, left: computedMil("left") || 0 },
      },
    ],
    ["position", "top", "left"],
    (d) => (d.position ?? "static") === pos,
  );
  if (pos === "relative" || pos === "absolute") {
    maat(gPlaats, "Boven", "top", { min: -400, max: 1000 });
    maat(gPlaats, "Links", "left", { min: -400, max: 1000 });
  }

  // Inhoud uitlijnen: alleen voor flex/grid-containers
  const disp = cs.display;
  if (/flex|grid/.test(disp)) {
    const gInhoud = groep("Inhoud");
    const isGrid = disp.includes("grid");
    const kolomRichting = !isGrid && cs.flexDirection.startsWith("column");
    const vProp = isGrid ? "align-items" : kolomRichting ? "justify-content" : "align-items";
    const hProp = isGrid ? "justify-items" : kolomRichting ? "align-items" : "justify-content";
    const vHuidig = gezet(vProp) ?? cs.getPropertyValue(vProp);
    const start = isGrid ? "start" : "flex-start";
    const eind = isGrid ? "end" : "flex-end";
    keuze(
      gInhoud,
      "Verticaal",
      [
        { tekst: "Boven", decls: { [vProp]: start } },
        { tekst: "Midden", decls: { [vProp]: "center" } },
        { tekst: "Onder", decls: { [vProp]: eind } },
      ],
      [vProp],
      (d) => d[vProp] === vHuidig,
    );
    if (!isGrid) {
      const hHuidig = gezet(hProp) ?? cs.getPropertyValue(hProp);
      keuze(
        gInhoud,
        "Horizontaal",
        [
          { tekst: "Links", decls: { [hProp]: start } },
          { tekst: "Midden", decls: { [hProp]: "center" } },
          { tekst: "Rechts", decls: { [hProp]: eind } },
          ...(kolomRichting ? [] : [{ tekst: "Verdeeld", decls: { [hProp]: "space-between" } }]),
        ],
        [hProp],
        (d) => d[hProp] === hHuidig,
      );
    }
    maat(gInhoud, "Tussenruimte", "gap", { min: 0, max: 120 });
  }

  // Kolommen
  const gKol = kolomGroep();
  if (gKol) mount.append(gKol);

  const gVlak = groep("Vlak");
  // Knoppen zijn uniform: vlak, rand en tekst komen uit de knopstijl, niet per knop.
  const knopStijl = el.closest("[data-knop]")?.getAttribute("data-knop");
  if (knopStijl) {
    const p = document.createElement("p");
    p.className = "illustrator-rij-props__hint";
    p.textContent = `Dit is een knop met knopstijl "${knopStijl}". Vlak, rand, hoek en tekst stel je in bij Knopstijl (links), zodat alle knoppen gelijk blijven.`;
    gVlak.append(p);
    return;
  }
  kleur(gVlak, "Achtergrond", "background-color");
  maat(gVlak, "Hoeken", "border-radius", { min: 0, max: 80 });
  maat(gVlak, "Rand", "border-width", { min: 0, max: 16, extra: { "border-style": "solid" } });
  kleur(gVlak, "Randkleur", "border-color", false);
  const op = gezet("opacity");
  const opWrap = document.createElement("div");
  opWrap.className = "illustrator-rij-props__maat";
  const opRange = document.createElement("input");
  opRange.type = "range";
  opRange.min = "0";
  opRange.max = "100";
  opRange.step = "5";
  opRange.value = String(Math.round((typeof op === "number" ? op : Number(cs.opacity)) * 100));
  opRange.setAttribute("aria-label", "Zichtbaarheid");
  opRange.addEventListener("input", () => zet({ opacity: Number(opRange.value) / 100 }));
  opWrap.append(opRange);
  rij(gVlak, "Zichtbaarheid", ["opacity"], opWrap);

  /** @returns {HTMLElement|null} */
  function kolomGroep() {
    if (el.classList.contains("gridshell--g01")) {
      const g = groep("Kolommen");
      tokenMaat(g, "Menukolom", "--g01-kol-menu-w", 0, 1000);
      tokenMaat(g, "Hoofdkolom", "--g01-kol-gal-w", 0, 1000);
      tokenMaat(g, "Tussenruimte", "--g01-gap-mil", 0, 120);
      return g;
    }
    if (el.classList.contains("collectie")) {
      const g = groep("Kolommen");
      tokenMaat(g, "Aantal", "--collectie-k", 1, 12);
      tokenMaat(g, "Tussenruimte", "--collectie-gap-mil", 0, 120);
      return g;
    }
    if (disp.includes("grid")) {
      const kolPx = cs.gridTemplateColumns.split(/\s+/).map(parseFloat).filter((n) => Number.isFinite(n) && n > 0);
      if (kolPx.length < 2 || kolPx.length > 8) return null;
      const g = groep("Kolommen");
      const gz = gezet("grid-template-columns");
      const min = Math.min(...kolPx);
      /** @type {number[]} */
      const fr = Array.isArray(gz) ? [...gz] : kolPx.map((px) => rond(Math.max(0.5, Math.round((px / min) * 2) / 2)));
      fr.forEach((waarde, i) => {
        const wrap = document.createElement("div");
        wrap.className = "illustrator-rij-props__maat";
        const range = document.createElement("input");
        range.type = "range";
        range.min = "0.5";
        range.max = "6";
        range.step = "0.5";
        range.value = String(waarde);
        range.setAttribute("aria-label", `Kolom ${i + 1} (verhouding)`);
        const uit = document.createElement("output");
        uit.className = "illustrator-rij-props__getal";
        uit.textContent = `${waarde}×`;
        range.addEventListener("input", () => {
          fr[i] = Number(range.value);
          uit.textContent = `${fr[i]}×`;
          zet({ "grid-template-columns": [...fr] });
        });
        wrap.append(range, uit);
        rij(g, `Kolom ${i + 1}`, ["grid-template-columns"], wrap);
      });
      return g;
    }
    return null;
  }

  /** @param {HTMLElement} g @param {string} label @param {string} token @param {number} min @param {number} max */
  function tokenMaat(g, label, token, min, max) {
    const inl = gezet(token);
    const start = typeof inl === "number" ? inl : Number(cs.getPropertyValue(token)) || min;
    const wrap = document.createElement("div");
    wrap.className = "illustrator-rij-props__maat";
    const range = document.createElement("input");
    range.type = "range";
    range.min = String(min);
    range.max = String(max);
    range.step = "1";
    range.value = String(start);
    range.setAttribute("aria-label", label);
    const num = document.createElement("input");
    num.type = "number";
    num.className = "illustrator-rij-props__getal";
    num.value = String(start);
    num.setAttribute("aria-label", label);
    range.addEventListener("input", () => {
      num.value = range.value;
      zet({ [token]: Number(range.value) });
    });
    num.addEventListener("change", () => {
      range.value = num.value;
      zet({ [token]: Number(num.value) });
    });
    wrap.append(range, num);
    rij(g, label, [token], wrap);
  }

  return { ouderStatisch };
}

/**
 * "rgb(…)/rgba(…)/#hex" → {hex, alpha}; transparent → alpha 0.
 * @param {string} raw @returns {{hex:string,alpha:number}|undefined}
 */
export function kleurUit(raw) {
  const s = String(raw ?? "").trim().toLowerCase();
  if (!s) return undefined;
  if (s === "transparent") return { hex: "#ffffff", alpha: 0 };
  const hex = /^#([0-9a-f]{6})$/.exec(s);
  if (hex) return { hex: s, alpha: 1 };
  const m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(s);
  if (!m) return undefined;
  const h = (/** @type {string} */ n) => Math.round(Number(n)).toString(16).padStart(2, "0");
  let a = m[4] === undefined ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : Number(m[4]);
  if (!Number.isFinite(a)) a = 1;
  return { hex: `#${h(m[1])}${h(m[2])}${h(m[3])}`, alpha: rond(a) };
}

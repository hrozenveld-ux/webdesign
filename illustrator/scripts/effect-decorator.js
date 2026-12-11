/* ============================================================
 * module:    effect-decorator  (fase 5)
 * doel:      teksteffecten (glyph, svg, kristal, sier) bij het laden opbouwen uit de
 *            echte tekst, in plaats van ze als lagen in index.php te bakken.
 *            - Het effect hoort bij de rol: dataroles.css zet per rol
 *                --effect: glyph | svg | crystal | sier
 *                --effect-hoofdletters: 1 | 0
 *                --effect-metaal: goud | zilver          (sier)
 *                --effect-mods: "shimmer prisma blend"   (glyph)
 *                --effect-g-0 … --effect-g-5             (sier-kleuren)
 *              plus de bestaande --lab-* / kristal-variabelen.
 *            - Per element afwijken: data-effect="geen" of data-effect="<soort>".
 *            - Toegankelijk: de tekst blijft één echte tekst-node (visueel verborgen),
 *              alle lagen krijgen aria-hidden. Schermlezer, voorleesknop, vertaling en
 *              zoekmachines zien gewoon de tekst.
 *            - prefers-reduced-motion: animaties (CSS én SMIL) uit.
 *            - Zonder JS: platte tekst met de rolopmaak.
 * gebruikt:  site (via i18n-apply.js) én het illustrator-voorbeeld (zelfde codepad)
 * exports:   leesEffect, bouwEffect, initEffecten, heeftEffect, bouwSierHtml
 * ============================================================ */

import { pasSvgTekstAan } from "./tekst-effect.js";

const SOORTEN = new Set(["glyph", "svg", "crystal", "sier"]);
const ALIAS = { kristal: "crystal", css: "glyph", glas: "svg", hybrid: "crystal" };
const STIJL_ID = "effect-decorator-css";
const CSS_NODIG = {
  glyph: ["cat-text.css"],
  crystal: ["cat-text.css"],
  sier: ["cat-text.css"],
  svg: ["cat-text.css", "cat-svg.css"],
};

/** @param {string} v */
const ontquote = (v) => String(v ?? "").trim().replace(/^["']|["']$/g, "").trim();

/** @param {string} v */
function normSoort(v) {
  const s = ontquote(v).toLowerCase();
  const n = ALIAS[s] ?? s;
  return SOORTEN.has(n) ? n : "";
}

/**
 * Effect van een element: data-effect (element) wint van --effect (rol).
 * @param {Element} el
 * @returns {{ soort: string, hoofdletters: boolean, metaal: string, mods: string[], g: string[] } | null}
 */
export function leesEffect(el) {
  const attr = el.getAttribute("data-effect");
  if (attr != null && /^(geen|none|uit)$/i.test(attr.trim())) return null;
  const cs = getComputedStyle(el);
  const soort = normSoort(attr ?? "") || normSoort(cs.getPropertyValue("--effect"));
  if (!soort) return null;
  const hl = ontquote(cs.getPropertyValue("--effect-hoofdletters"));
  return {
    soort,
    hoofdletters: hl === "" ? true : !/^(0|nee|false|uit)$/i.test(hl),
    metaal: ontquote(cs.getPropertyValue("--effect-metaal")) === "zilver" ? "zilver" : "goud",
    mods: ontquote(cs.getPropertyValue("--effect-mods")).split(/[\s,]+/).filter(Boolean),
    g: [0, 1, 2, 3, 4, 5].map((i) => cs.getPropertyValue(`--effect-g-${i}`).trim()),
  };
}

/** @param {Element} el */
export function heeftEffect(el) {
  return el.hasAttribute("data-effect-actief");
}

const esc = (/** @type {string} */ t) =>
  String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Sierletter (sierletter-model): diepte + vlak. @param {string} shown @param {string} metaal */
export function bouwSierHtml(shown, metaal = "goud") {
  const t = esc(shown);
  const mod = metaal === "zilver" ? "fontlab-sier--zilver" : "fontlab-sier--goud";
  return `<span class="fontlab-sier ${mod}"><span class="fontlab-sier__diepte">${t}</span><span class="fontlab-sier__vlak">${t}</span></span>`;
}

/** Eenmalige basis-CSS: verborgen-maar-leesbare tekst, fade, reduced-motion. @param {Document | ShadowRoot} root */
function zorgVoorStijl(root) {
  const host = root instanceof ShadowRoot ? root : root.head;
  if (!host || (root.getElementById ? root.getElementById(STIJL_ID) : host.querySelector(`#${STIJL_ID}`))) return;
  const st = (root instanceof ShadowRoot ? root.ownerDocument : root).createElement("style");
  st.id = STIJL_ID;
  st.textContent = `
.effect-tekst{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;clip-path:inset(50%)!important;white-space:pre-line!important;border:0!important}
[data-effect-actief]>.effect-laag{animation:effect-in .25s ease-out both;font-family:inherit;font-size:inherit;font-weight:inherit;font-style:inherit;letter-spacing:inherit;line-height:inherit}
[data-effect-actief] .fontlab-crystal__svg{max-width:100%}
@keyframes effect-in{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion: reduce){
  [data-effect-actief]>.effect-laag,[data-effect-actief] *{animation:none!important;transition:none!important}
}`;
  host.append(st);
}

/** Site-CSS voor de effecten laden als die nog niet in de pagina staat (naast dit script). @param {string} soort */
function zorgVoorCss(soort) {
  if (typeof document === "undefined") return;
  for (const naam of CSS_NODIG[soort] ?? []) {
    const al = [...document.querySelectorAll('link[rel="stylesheet"]')].some((l) =>
      (l.getAttribute("href") ?? "").split("?")[0].endsWith(naam),
    );
    if (al) continue;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = new URL(naam, import.meta.url).href;
    document.head.append(link);
  }
}

const rustig = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Lagen voor één element opbouwen (of herbouwen met nieuwe tekst, bv. na een taalwissel).
 * @param {HTMLElement} el
 * @param {string} [tekst]  bron-tekst; standaard data-tekst of de huidige tekst
 * @param {{ effect?: ReturnType<typeof leesEffect>, defsRoot?: Document | ShadowRoot, laadCss?: boolean }} [opts]
 * @returns {Promise<boolean>} true = effect gebouwd
 */
export async function bouwEffect(el, tekst, opts = {}) {
  const bron = String(
    tekst ?? el.getAttribute("data-tekst") ?? el.querySelector(":scope > .effect-tekst")?.textContent ?? el.textContent ?? "",
  ).trim();
  const eff = opts.effect === undefined ? leesEffect(el) : opts.effect;
  const root = /** @type {Document | ShadowRoot} */ (el.getRootNode());
  if (!eff) {
    if (heeftEffect(el)) {
      el.textContent = bron;
      el.removeAttribute("data-effect-actief");
      el.removeAttribute("data-tekst");
    }
    return false;
  }
  zorgVoorStijl(root instanceof ShadowRoot ? root : document);
  if (opts.laadCss !== false) zorgVoorCss(eff.soort);

  const shown = eff.hoofdletters ? bron.toUpperCase() : bron;
  const style = getComputedStyle(el);
  let html = "";
  if (eff.soort === "crystal") {
    const { buildCrystalGlyphHtml } = await import("./cat-crystal.js");
    html = buildCrystalGlyphHtml(shown, style, { uppercase: eff.hoofdletters });
  } else if (eff.soort === "svg") {
    const { buildFontlabGlyphHtml, ensureCatSvgDefsHost } = await import("./cat-svg.js");
    ensureCatSvgDefsHost(opts.defsRoot ?? (root instanceof ShadowRoot ? root : document));
    html = buildFontlabGlyphHtml(shown, style, { index: 0, count: 1 });
  } else if (eff.soort === "sier") {
    html = bouwSierHtml(shown, eff.metaal);
  } else {
    const { catGlyphInnerHtml } = await import("./cat-glyphs.js");
    html = `<span class="fontlab-glyph">${catGlyphInnerHtml(shown)}</span>`;
  }

  const doc = el.ownerDocument;
  const tekstEl = doc.createElement("span");
  tekstEl.className = "effect-tekst";
  tekstEl.textContent = bron;
  const tmp = doc.createElement("template");
  tmp.innerHTML = html.trim();
  const lagen = [...tmp.content.children];
  for (const l of lagen) {
    l.setAttribute("aria-hidden", "true");
    l.classList.add("effect-laag");
  }
  el.replaceChildren(tekstEl, ...lagen);
  el.setAttribute("data-effect-actief", eff.soort);
  el.setAttribute("data-tekst", bron);

  // Nabewerking per soort.
  if (eff.soort === "glyph") {
    const g = el.querySelector(".fontlab-glyph");
    g?.classList.toggle("fontlab-glyph--shimmer", eff.mods.includes("shimmer"));
    g?.classList.toggle("fontlab-glyph--prisma", eff.mods.includes("prisma"));
    g?.classList.toggle("fontlab-glyph--blend", eff.mods.includes("blend"));
  }
  if (eff.soort === "sier") {
    const s = el.querySelector(".fontlab-sier");
    eff.g.forEach((c, i) => c && s instanceof HTMLElement && s.style.setProperty(`--g-${i}`, c));
  }
  if (rustig()) {
    for (const a of el.querySelectorAll("animate, animateTransform, animatetransform, animateMotion, animatemotion, set")) a.remove();
  }
  if (eff.soort === "svg" || eff.soort === "crystal") {
    pasSvgTekstAan(el);
    requestAnimationFrame(() => pasSvgTekstAan(el));
    doc.fonts?.ready?.then(() => pasSvgTekstAan(el));
  }
  if (eff.soort === "crystal") {
    const { refreshCrystalSheens } = await import("./cat-crystal.js");
    refreshCrystalSheens(el);
  }
  if (eff.soort === "svg") {
    const { catPlaceSvgFlares } = await import("./cat-glyphs.js");
    catPlaceSvgFlares(el);
  }
  return true;
}

/**
 * Alle elementen met een data-role en een effect opbouwen.
 * @param {ParentNode} [root]
 * @returns {Promise<number>} aantal opgebouwde effecten
 */
export async function initEffecten(root = document) {
  const kandidaten = [...root.querySelectorAll("[data-role], [data-effect]")];
  let n = 0;
  for (const el of kandidaten) {
    if (!(el instanceof HTMLElement)) continue;
    // Oude, in index.php gebakken lagen (vóór fase 5) laten we staan.
    if (!heeftEffect(el) && el.firstElementChild && el.querySelector(".fontlab-glyph, .fontlab-sier, .fontlab-crystal__svg")) continue;
    const eff = leesEffect(el);
    if (!eff && !heeftEffect(el)) continue;
    try {
      if (await bouwEffect(el, undefined, { effect: eff })) n++;
    } catch (e) {
      console.warn("[effect-decorator]", el.id || el.getAttribute("data-role"), e);
    }
  }
  return n;
}

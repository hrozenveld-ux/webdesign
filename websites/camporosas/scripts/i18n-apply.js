/* ============================================================
 * module:    i18n-apply
 * doel:      laad i18n/text.<lang>.json (site-relatief) en zet tekst
 *            op #id of [data-tekst-for="<id>"]; aria-label via [data-aria-id="<id>"]
 * exports:   initI18n, applyI18nMap, loadI18nMap, getI18nLang, setI18nLang
 * gebruikt:  localStorage methodiek.speech.lang (zelfde sleutel als speech), tekst-effect.js,
 *            effect-decorator.js (fase 5: effecten per rol, opgebouwd na de vertaling)
 * fase 4:    staat <html data-i18n-server="xx"> (taal-render.php), dan is de URL de taal:
 *            de tekst staat al in de HTML (geen JSON ophalen) en een taalwissel = naar de
 *            hreflang-link van die taal navigeren. Zonder die vlag: de oude JSON-runtime.
 * INDEX
 *   lang / load / apply / init
 * ============================================================ */

import { initTekstEffecten, zetTekstInLagen } from "./tekst-effect.js";
import { bouwEffect, heeftEffect, initEffecten } from "./effect-decorator.js";

const LANG_KEY = "methodiek.speech.lang";
const PREFS_EVENT = "methodiek:speech-prefs";

/** @typedef {{ role?: string, text?: string } | string} I18nEntry */
/** @typedef {Record<string, I18nEntry>} I18nMap */

/** Taal die de server al heeft ingevuld (URL per taal), of "". */
function serverTaal() {
  return (document.documentElement.getAttribute("data-i18n-server") || "").trim().toLowerCase();
}

/** URL van een taalversie uit de hreflang-links in de kop, of "". @param {string} lang */
function taalUrl(lang) {
  const link = document.querySelector(`link[rel="alternate"][hreflang="${CSS.escape(lang)}"]`);
  return link instanceof HTMLLinkElement ? link.href : "";
}

/** @returns {'nl' | 'en' | string} */
export function getI18nLang() {
  const server = serverTaal();
  if (server) return server;
  try {
    const raw = localStorage.getItem(LANG_KEY);
    if (raw && /^[a-z]{2}(-[A-Za-z]+)?$/.test(raw)) return raw === "en" ? "en" : raw;
  } catch {
    /* private mode */
  }
  const htmlLang = (document.documentElement.lang || "nl").trim().toLowerCase();
  if (htmlLang.startsWith("en")) return "en";
  if (/^[a-z]{2}/.test(htmlLang)) return htmlLang.slice(0, 2);
  return "nl";
}

/** @param {string} lang */
export function setI18nLang(lang) {
  const next = String(lang || "nl").trim().toLowerCase() || "nl";
  try {
    localStorage.setItem(LANG_KEY, next === "en" ? "en" : next);
  } catch {
    /* private mode */
  }
  const server = serverTaal();
  if (server) {
    const url = taalUrl(next);
    if (next !== server && url) location.assign(url);
    return next;
  }
  document.documentElement.lang = next === "en" ? "en" : next;
  window.dispatchEvent(
    new CustomEvent(PREFS_EVENT, {
      detail: { lang: next === "en" ? "en" : next },
    }),
  );
  return next;
}

/**
 * @param {I18nEntry} entry
 * @returns {{ role: string, text: string } | null}
 */
function normalizeEntry(entry) {
  if (entry == null) return null;
  if (typeof entry === "string") return { role: "", text: entry };
  const text = entry.text == null ? "" : String(entry.text);
  const role = entry.role == null ? "" : String(entry.role).trim();
  return { role, text };
}

/**
 * @param {Element} el
 * @param {string} text
 */
function zetTekst(el, text) {
  // data-role = opmaak en komt alleen uit index.php; vertalingen laten de rol ongemoeid.
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    el.value = text;
    return;
  }
  if (el instanceof HTMLImageElement) {
    el.alt = text;
    return;
  }
  if (el instanceof HTMLMetaElement) {
    el.content = text;
    return;
  }
  // Fase 5: effect wordt bij het laden opgebouwd → met de nieuwe tekst opnieuw opbouwen.
  if (el instanceof HTMLElement && heeftEffect(el)) {
    void bouwEffect(el, text);
    return;
  }
  // SVG/glyph-markup (illustrator-overzet) behouden: in ÁLLE lagen de oude tekst vervangen
  // (ook de HOOFDLETTER-variant), zodat er geen spooktekst in een oude taal achterblijft.
  const hoofd = el.firstElementChild
    ? el.querySelector(".fontlab-glyph__vlak, .fontlab-sier__vlak, .fontlab-crystal__body, svg text")
    : null;
  if (el.firstElementChild && (hoofd || el.hasAttribute("data-tekst"))) {
    const oud = (el.getAttribute("data-tekst") ?? hoofd?.textContent ?? "").trim();
    if (oud) {
      zetTekstInLagen(el, oud, text); // ook SVG: regels → <tspan>'s, daarna passend gemaakt
      el.setAttribute("data-tekst", text);
      return;
    }
  }
  el.textContent = text;
}

/**
 * Zet teksten uit een map op #id of [data-tekst-for=id].
 * Bij data-tekst-for: alleen als het element zelf geen #id-kind met die id heeft
 * (voorkomt legen van knoppen die naar een child-span wijzen).
 * @param {I18nMap} map
 * @param {ParentNode} [root]
 * @param {string} [lang] — taal van de map; bij een andere taal dan nl blijven [data-vertaal="nee"]-teksten staan
 */
export function applyI18nMap(map, root = document, lang = "") {
  if (!map || typeof map !== "object") return;
  // data-vertaal="nee" (juridische regels, bv. colofon): in andere talen blijft de brontekst staan.
  const bronTaal = !lang || lang === "nl";
  const vast = (/** @type {Element} */ el) => !bronTaal && !!el.closest?.('[data-vertaal="nee"]');
  if (!bronTaal) {
    for (const el of root.querySelectorAll?.('[data-vertaal="nee"]') ?? []) el.setAttribute("lang", "nl");
  }
  for (const [id, raw] of Object.entries(map)) {
    if (!id) continue;
    const entry = normalizeEntry(raw);
    if (!entry) continue;
    const byId = root.querySelector?.(`#${CSS.escape(id)}`);
    if (byId instanceof Element && !vast(byId)) {
      zetTekst(byId, entry.text);
    }
    // Toegankelijkheid: data-aria-id="<id>" → aria-label (AR-…)
    for (const el of root.querySelectorAll?.(`[data-aria-id="${CSS.escape(id)}"]`) ?? []) {
      if (vast(el)) continue;
      el.setAttribute("aria-label", entry.text);
    }
    const refs = root.querySelectorAll?.(`[data-tekst-for="${CSS.escape(id)}"]`) ?? [];
    for (const el of refs) {
      if (!(el instanceof Element)) continue;
      if (byId && el.contains(byId)) continue;
      if (vast(el)) continue;
      zetTekst(el, entry.text);
    }
  }
}

/**
 * @param {string} [lang]
 * @returns {Promise<I18nMap | null>}
 */
export async function loadI18nMap(lang) {
  const code = lang || getI18nLang();
  // Op een pagina-URL (/bruidswerk/, taal-render.php) ligt de sitewortel hoger: data-site-basis.
  const basis = document.documentElement.getAttribute("data-site-basis") || "./";
  const url = new URL(`i18n/text.${code}.json`, new URL(basis, document.baseURI));
  try {
    const res = await fetch(url.href, { cache: "no-cache" });
    if (!res.ok) return null;
    const data = await res.json();
    return data && typeof data === "object" ? data : null;
  } catch {
    return null;
  }
}

/**
 * @param {{ lang?: string, root?: ParentNode, watchPrefs?: boolean }} [opts]
 * @returns {Promise<I18nMap | null>}
 */
export async function initI18n(opts = {}) {
  const root = opts.root ?? document;
  const apply = async (lang) => {
    const map = await loadI18nMap(lang);
    if (map) applyI18nMap(map, root, lang || getI18nLang());
    return map;
  };

  // Server heeft de taal al ingevuld (URL per taal): niets ophalen, alleen effecten passend maken.
  const server = serverTaal();
  const first = server && !opts.lang ? null : await apply(opts.lang || getI18nLang());
  // Fase 5: effecten per rol (dataroles.css --effect) opbouwen uit de (vertaalde) tekst.
  await initEffecten(document);
  // SVG-teksteffecten passend maken (meerregelig, lange vertalingen) — ook na taalwissel/resize.
  initTekstEffecten(document);

  // Met URL per taal luisteren we niet naar opgeslagen voorkeuren: geen automatische
  // omleiding (afspraak fase 4). Alleen een expliciete setI18nLang() of de taalwisselaar navigeert.
  if (!server && opts.watchPrefs !== false) {
    window.addEventListener(PREFS_EVENT, (ev) => {
      const detail = /** @type {CustomEvent} */ (ev).detail;
      const lang = detail?.lang || getI18nLang();
      void apply(lang);
    });
    window.addEventListener("storage", (ev) => {
      if (!ev.key || ev.key === LANG_KEY) void apply(getI18nLang());
    });
  }

  return first;
}

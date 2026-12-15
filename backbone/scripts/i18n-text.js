/* ============================================================
 * module:    i18n-text
 * doel:      websites/<site>/i18n/<module>.<taal>.html — slots laden/export
 * paden:     bij openen: slots uit ../index.php
 *            - brontaal (nl): index.php is leidend; JSON wordt alleen bijgewerkt als die afwijkt
 *            - andere talen: tekst uit <module>.<taal>.json; openen schrijft NIETS
 * export:    alleen nl schrijft terug naar index.php; andere talen alleen hun eigen JSON
 * UI:        exportknop + tabel (Tekst-Id | data-role | Tekst-Uitvoer); zie LEESMIJ.txt
 * ============================================================ */

const DEFAULT_DATA_ROLE = "txt";
/** Brontaal: de enige taal die index.php mag bijwerken. */
const BRONTAAL = "nl";
const STANDARD_DATA_ROLES = ["kop", "sub", "txt", "menu", "bedrijfsnaam"];

/**
 * Standaardrollen + rollen uit de markup. De schrijfwijze uit index.php blijft behouden
 * (CSS [data-role="…"] is hoofdlettergevoelig); dubbelen alleen hoofdletter-ongevoelig weg.
 * @param {string[]} [found]
 */
function mergeStandardDataRoles(found = []) {
  /** @type {Map<string, string>} */
  const opLower = new Map();
  for (const r of found) {
    const n = String(r || "").trim();
    if (n && !opLower.has(n.toLowerCase())) opLower.set(n.toLowerCase(), n);
  }
  for (const r of STANDARD_DATA_ROLES) {
    if (!opLower.has(r)) opLower.set(r, r);
  }
  return [...opLower.values()];
}

/** Vaste id-prefixen; daarnaast telt elk element met zowel een id als een data-role.
 *  AR- = voorleestekst (aria-label) via data-aria-id="AR-…" op het element.
 *  HD- = kop van de pagina (<title id="HD-titel">, <meta name="description" id="HD-omschrijving">). */
const ID_RE = /^(HD-|AR-|VL-|MN-|PR\d+-|FT-)/i;

/** Sectie uit id-prefix: "menu" (MN-) / "footer" (FT-) / "PR<n>" (rij) / "overig". */
function sectieVanId(id) {
  if (/^HD-/i.test(id)) return "kop";
  if (/^AR-/i.test(id)) return "aria";
  if (/^VL-/i.test(id)) return "voorlezen";
  if (/^MN-/i.test(id)) return "menu";
  if (/^FT-/i.test(id)) return "footer";
  const m = id.match(/^(PR\d+)-/i);
  if (m) return m[1].toUpperCase();
  return "overig";
}

/** Label per sectie: menu / footer / PR<n>-rijen / overig. */
function sectieLabel(sectie) {
  if (sectie === "kop") return "Kop: titel + omschrijving (HD-)";
  if (sectie === "aria") return "Voorleesteksten voor schermlezers (AR-)";
  if (sectie === "voorlezen") return "Voorleesknop (VL-)";
  if (sectie === "menu") return "Menu (MN-)";
  if (sectie === "footer") return "Footer (FT-)";
  if (/^PR\d+$/.test(sectie)) return `${sectie}-rijen`;
  return "Overig";
}

/** Secties in vaste volgorde: kop, menu, footer, PR1..PRn oplopend, overig. */
function sorteerSecties(secties) {
  return [...secties].sort((a, b) => {
    const rank = (s) => (s === "kop" ? -1 : s === "aria" ? 4 : s === "voorlezen" ? 3.5 : s === "menu" ? 0 : s === "footer" ? 1 : /^PR\d+$/.test(s) ? 2 : 3);
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    if (ra === 2) return parseInt(a.slice(2), 10) - parseInt(b.slice(2), 10);
    return a.localeCompare(b, "nl");
  });
}

/** Mapnaam uit URL: …/<site>/i18n/home.nl.html */
function huidigeSiteId() {
  const parts = location.pathname.split("/").filter(Boolean);
  const i = parts.lastIndexOf("i18n");
  if (i > 0) return parts[i - 1];
  const m = location.pathname.match(/\/([^/]+)\/i18n\//);
  return m ? m[1] : "";
}

/** Hoofdlaag van glyph/SVG-markup (illustrator-overzet): de tekst staat daar één keer. */
const GLYPH_HOOFDLAAG = ".fontlab-glyph__vlak, .fontlab-sier__vlak, .fontlab-crystal__body";

/** @param {Element} el */
function slotTekstUitElement(el) {
  if (el instanceof HTMLImageElement) return (el.getAttribute("alt") || "").trim();
  if (el instanceof HTMLMetaElement) return (el.getAttribute("content") || "").trim();
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    return (el.value || el.getAttribute("value") || "").trim();
  }
  // Overgezette glyph/SVG-markup: bron-tekst staat in data-tekst (zonder hoofdletter-omzetting).
  const bron = el.getAttribute("data-tekst");
  if (bron != null && el.firstElementChild) return bron.trim();
  // Glyph/SVG-lagen herhalen de tekst per laag; alleen de hoofdlaag telt.
  const hoofd = el.querySelector(GLYPH_HOOFDLAAG);
  if (hoofd) return (hoofd.textContent || "").trim();
  return (el.textContent || "").trim();
}

/** @returns {'home'|'galerij'|'webshop'} */
function sheetModule() {
  const main = document.querySelector("[data-i18n-module]");
  const fromAttr = main?.getAttribute("data-i18n-module")?.trim().toLowerCase();
  if (fromAttr === "galerij" || fromAttr === "webshop" || fromAttr === "home") return fromAttr;
  const file = location.pathname.split("/").pop() || "";
  const m = file.match(/^(home|galerij|webshop)\./i);
  return m ? /** @type {'home'|'galerij'|'webshop'} */ (m[1].toLowerCase()) : "home";
}

/**
 * @param {HTMLSelectElement} sel
 * @param {string[]} roles
 * @param {string} [selected]
 */
function vulRoleSelect(sel, roles, selected) {
  const list = roles.length ? roles : [...STANDARD_DATA_ROLES];
  const prev = String(selected || sel.value || "").trim();
  const prevLower = prev.toLowerCase();
  sel.replaceChildren();
  for (const r of list) {
    const o = document.createElement("option");
    o.value = r;
    o.textContent = r;
    sel.append(o);
  }
  const match = list.find((r) => r === prev || r.toLowerCase() === prevLower);
  if (match) sel.value = match;
  else if (list.includes(DEFAULT_DATA_ROLE)) sel.value = DEFAULT_DATA_ROLE;
  else if (list.length) sel.value = list[0];
}

/** @param {string|null|undefined} html */
function rolesUitHtml(html) {
  if (!html) return mergeStandardDataRoles();
  const doc = new DOMParser().parseFromString(html, "text/html");
  /** @type {string[]} */
  const found = [];
  for (const el of alleElementen(doc, "[data-role]")) {
    const r = String(el.getAttribute("data-role") ?? "").trim();
    if (r) found.push(r);
  }
  return mergeStandardDataRoles(found);
}

/** @param {HTMLTextAreaElement} ta */
function groeiTextarea(ta) {
  const regels = Math.max(1, ta.value.split("\n").length);
  ta.rows = regels;
  ta.style.height = "auto";
  const nodig = ta.scrollHeight;
  if (nodig > ta.clientHeight + 1) ta.style.height = `${nodig}px`;
}

function initTextarea(ta) {
  if (!(ta instanceof HTMLTextAreaElement)) return;
  groeiTextarea(ta);
  ta.addEventListener("input", () => groeiTextarea(ta));
}

/**
 * @param {string} id
 * @param {string} role
 * @param {string} text
 * @param {string[]} roles
 */
function maakRij(id, role, text, roles, bronTekst = "", vast = false) {
  const tr = document.createElement("tr");
  const tdId = document.createElement("td");
  const code = document.createElement("code");
  code.className = "i18n-text-table__id";
  code.textContent = id;
  tdId.append(code);

  const tdRole = document.createElement("td");
  const sel = document.createElement("select");
  sel.className = "i18n-text-table__role";
  sel.setAttribute("aria-label", `data-role ${id}`);
  vulRoleSelect(sel, roles, role || DEFAULT_DATA_ROLE);
  tdRole.append(sel);

  const tdText = document.createElement("td");
  const ta = document.createElement("textarea");
  ta.className = "i18n-text-table__uitvoer";
  ta.rows = 1;
  ta.setAttribute("aria-label", `Tekst-Uitvoer ${id}`);
  ta.value = text || "";
  if (bronTekst) {
    ta.placeholder = bronTekst;
    ta.title = `${BRONTAAL.toUpperCase()}: ${bronTekst}`;
  }
  if (vast) {
    // data-vertaal="nee": juridische regel, toont in elke taal de actuele brontekst.
    ta.readOnly = true;
    ta.title = 'Niet vertalen (data-vertaal="nee"): wijzig deze tekst alleen in het NL-blad.';
    tr.classList.add("i18n-text-table__vast");
    const label = document.createElement("span");
    label.className = "i18n-text-table__vast-label";
    label.textContent = "niet vertalen";
    tdId.append(" ", label);
  }
  initTextarea(ta);
  tdText.append(ta);

  tr.append(tdId, tdRole, tdText);
  return tr;
}

function tbody() {
  return document.querySelector("table.i18n-text-table tbody");
}

/**
 * @param {Record<string, { role: string, text: string }>} map
 * @param {string[]} roles
 * @param {Record<string, string>} [bron] — brontaal-tekst per id (placeholder bij vertalen)
 */
function vulTabel(map, roles, bron = {}) {
  const body = tbody();
  if (!body) return;
  body.replaceChildren();
  for (const id of Object.keys(map).sort((a, b) => a.localeCompare(b, "nl"))) {
    body.append(maakRij(id, map[id].role, map[id].text, roles, bron[id] || "", !!map[id].vast));
  }
  requestAnimationFrame(() => {
    for (const ta of body.querySelectorAll("textarea.i18n-text-table__uitvoer")) {
      if (ta instanceof HTMLTextAreaElement) groeiTextarea(ta);
    }
  });
  initFilters(roles);
  pasFiltersToe();
}

/** Huidige filterwaarden uit de toolbar-selects. */
function leesFilters() {
  const sectie = document.querySelector("#i18n-filter-sectie");
  const role = document.querySelector("#i18n-filter-role");
  return {
    categorie: sectie instanceof HTMLSelectElement ? sectie.value : "",
    role: role instanceof HTMLSelectElement ? role.value : "",
  };
}

/** Verberg/toon rijen op categorie + role. Verborgen rijen blijven in de DOM (export leest alles). */
function pasFiltersToe() {
  const { categorie, role } = leesFilters();
  const body = tbody();
  if (!body) return;
  for (const tr of body.querySelectorAll("tr")) {
    const id = tr.querySelector(".i18n-text-table__id")?.textContent?.trim() || "";
    if (!id) continue; // statusrij
    const roleEl = tr.querySelector("select.i18n-text-table__role");
    const trRole = roleEl instanceof HTMLSelectElement ? roleEl.value : "";
    const okSectie = !categorie || sectieVanId(id) === categorie;
    const okRole = !role || trRole === role;
    tr.hidden = !(okSectie && okRole);
  }
}

/**
 * Bouwt de twee filter-selects in de toolbar (eenmalig per pagina).
 * @param {string[]} roles — alle data-role-waarden uit de site-markup
 */
function initFilters(roles) {
  const toolbar = document.querySelector(".i18n-text-page__toolbar");
  if (!toolbar || toolbar.querySelector("#i18n-filter-sectie")) return;

  const wrap = document.createElement("div");
  wrap.className = "i18n-text-page__filters";

  const maakFilter = (id, labelTekst, opties) => {
    const label = document.createElement("label");
    label.className = "i18n-text-page__filter";
    const span = document.createElement("span");
    span.textContent = labelTekst;
    const sel = document.createElement("select");
    sel.id = id;
    sel.setAttribute("aria-label", labelTekst);
    for (const [waarde, tekst] of opties) {
      const o = document.createElement("option");
      o.value = waarde;
      o.textContent = tekst;
      sel.append(o);
    }
    sel.addEventListener("change", pasFiltersToe);
    label.append(span, sel);
    return label;
  };

  const body = tbody();
  const secties = new Set();
  if (body) {
    for (const el of body.querySelectorAll(".i18n-text-table__id")) {
      const id = el.textContent?.trim() || "";
      if (id) secties.add(sectieVanId(id));
    }
  }
  const sectieOpties = [["", "Alle secties"]];
  for (const s of sorteerSecties(secties)) sectieOpties.push([s, sectieLabel(s)]);

  const roleOpties = [["", "Alle roles"]];
  for (const r of roles) roleOpties.push([r, r]);

  wrap.append(maakFilter("i18n-filter-sectie", "Sectie", sectieOpties));
  wrap.append(maakFilter("i18n-filter-role", "data-role", roleOpties));

  const status = toolbar.querySelector("#i18n-export-status");
  toolbar.insertBefore(wrap, status ?? null);
}

/**
 * querySelectorAll over het document én de inhoud van alle <template>s.
 * @param {Document} doc @param {string} sel
 */
function alleElementen(doc, sel) {
  const roots = [doc, ...[...doc.querySelectorAll("template")].map((t) => t.content)];
  return roots.flatMap((r) => [...r.querySelectorAll(sel)]);
}

/** Elementen met data-role maar zonder tekst-id (niet vertaalbaar) — alleen ter melding. */
let zonderId = 0;

/** @param {string} html */
function slotsUitMarkup(html) {
  /** @type {Record<string, { role: string, text: string }>} */
  const map = {};
  if (!html) return map;
  const doc = new DOMParser().parseFromString(html, "text/html");
  const consider = (el) => {
    if (!(el instanceof Element)) return;
    const id = (el.id || el.getAttribute("data-tekst-for") || "").trim();
    if (!id || map[id]) return;
    if (!ID_RE.test(id) && !el.hasAttribute("data-role")) return;
    map[id] = {
      role: el.getAttribute("data-role")?.trim() || DEFAULT_DATA_ROLE,
      text: slotTekstUitElement(el),
      vast: !!el.closest('[data-vertaal="nee"]'),
    };
  };
  for (const el of alleElementen(doc, "[id]")) consider(el);
  for (const el of alleElementen(doc, "[data-tekst-for]")) consider(el);
  // aria-labels: id staat in data-aria-id, tekst in aria-label (geen opmaak → rol txt)
  for (const el of alleElementen(doc, "[data-aria-id]")) {
    const id = (el.getAttribute("data-aria-id") || "").trim();
    if (!id || map[id]) continue;
    map[id] = {
      role: DEFAULT_DATA_ROLE,
      text: (el.getAttribute("aria-label") || "").trim(),
      vast: !!el.closest('[data-vertaal="nee"]'),
    };
  }
  zonderId = alleElementen(doc, "[data-role]:not([id]):not([data-tekst-for])").length;
  return map;
}

/** @param {'home'|'galerij'|'webshop'} mod */
function pageCandidates(mod) {
  if (mod === "galerij") return ["galerij.html", "galerij.php"];
  if (mod === "webshop") return ["webshop.html", "webshop.php"];
  return ["index.php", "index.html"];
}

/** @param {'home'|'galerij'|'webshop'} mod */
async function fetchSiteHtml(mod) {
  for (const name of pageCandidates(mod)) {
    try {
      const r = await fetch(new URL(`../${name}?alles=1&actueel=${Date.now()}`, location.href), { cache: "reload" });
      if (r.ok) return await r.text();
    } catch {
      /* volgende */
    }
  }
  return null;
}

function paginaLang() {
  const main = document.querySelector("[data-i18n-lang]");
  const fromMain = main?.getAttribute("data-i18n-lang")?.trim();
  if (fromMain && fromMain !== "xx") return fromMain;
  return (document.documentElement.lang || "nl").trim().toLowerCase() || "nl";
}

/** @param {string} msg */
function zetExportStatus(msg) {
  const el = document.querySelector("#i18n-export-status");
  if (!(el instanceof HTMLElement)) return;
  const extra = msg && zonderId > 0 ? ` · let op: ${zonderId} element(en) met data-role zonder tekst-id` : "";
  el.hidden = !msg;
  el.textContent = msg + extra;
}

/**
 * Vervangt i18n/<module>.<lang>.json en text.<lang>.json volledig.
 * @param {Record<string, { role: string, text: string }>} map
 * @param {{ patch?: boolean }} [opt]
 */
async function overschrijfJson(map, opt = {}) {
  // Lege site = server-root is de site-map zelf (php -S in websites/<naam>);
  // i18n-export.php valt dan terug op de lokale mapnaam.
  const site = huidigeSiteId();
  const res = await fetch(new URL("../scripts/i18n-export.php", location.href), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      site,
      lang: paginaLang(),
      module: sheetModule(),
      map,
      patch: opt.patch === true,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.ok) throw new Error(data?.error || "JSON overschrijven mislukt");
  if (data.warning) throw new Error(String(data.warning));
  return data;
}

/**
 * Bestaande <module>.<taal>.json naast deze sheet (null = ontbreekt/onleesbaar).
 * @param {'home'|'galerij'|'webshop'} mod @param {string} lang
 * @returns {Promise<Record<string, { role?: string, text?: string } | string> | null>}
 */
async function laadBestaandeJson(mod, lang) {
  try {
    const r = await fetch(new URL(`${mod}.${lang}.json?actueel=${Date.now()}`, location.href), { cache: "reload" });
    if (!r.ok) return null;
    const data = await r.json();
    return data && typeof data === "object" && !Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

/** @param {{ role?: string, text?: string } | string | undefined} e */
function entryTekst(e) {
  if (e == null) return "";
  return typeof e === "string" ? e : String(e.text ?? "");
}

/**
 * Gelijk = zelfde ids, rollen en teksten (volgorde maakt niet uit).
 * @param {Record<string, { role: string, text: string }>} map
 * @param {Record<string, unknown> | null} json
 */
function zelfdeAlsJson(map, json) {
  if (!json) return false;
  const a = Object.keys(map);
  if (a.length !== Object.keys(json).length) return false;
  return a.every((id) => {
    const e = /** @type {any} */ (json[id]);
    if (e == null) return false;
    const role = typeof e === "string" ? "" : String(e.role ?? "");
    return entryTekst(e) === map[id].text && role === map[id].role;
  });
}

async function laadBlad() {
  const mod = sheetModule();
  const lang = paginaLang();
  const html = await fetchSiteHtml(mod);
  const markup = slotsUitMarkup(html || "");
  const roles = rolesUitHtml(html);
  const n = Object.keys(markup).length;
  if (!n) {
    const bericht = html
      ? "Geen tekst-id's (MN-/PR-/FT- of id + data-role) gevonden in ../" + pageCandidates(mod)[0]
      : "Laden mislukt — start php -S localhost:8080 en ververs (niet file://).";
    toonBladFout(bericht);
    return;
  }
  const bestaand = await laadBestaandeJson(mod, lang);

  if (lang !== BRONTAAL) {
    // Vertaling: ids/rollen uit de markup, tekst uit de eigen JSON. Openen schrijft NIETS.
    /** @type {Record<string, { role: string, text: string }>} */
    const map = {};
    /** @type {Record<string, string>} */
    const bron = {};
    for (const [id, slot] of Object.entries(markup)) {
      // Niet-vertalen-regels: altijd de actuele brontekst (vergrendeld), ook bij export.
      map[id] = slot.vast
        ? { role: slot.role, text: slot.text, vast: true }
        : { role: slot.role, text: entryTekst(bestaand?.[id]) };
      bron[id] = slot.text;
    }
    // Ids die alleen nog in de JSON staan niet weggooien (vertaling blijft bewaard).
    for (const [id, e] of Object.entries(bestaand ?? {})) {
      if (map[id]) continue;
      const role = typeof e === "string" ? DEFAULT_DATA_ROLE : String(e?.role || DEFAULT_DATA_ROLE);
      map[id] = { role, text: entryTekst(e) };
    }
    vulTabel(map, roles, bron);
    const leeg = Object.values(map).filter((r) => !r.vast && !r.text.trim()).length;
    zetExportStatus(
      bestaand
        ? `${Object.keys(map).length} teksten · ${leeg} nog niet vertaald · niets opgeslagen`
        : `${mod}.${lang}.json bestaat nog niet · niets opgeslagen`,
    );
    return;
  }

  // Brontaal: index.php is leidend. JSON alleen bijwerken als die echt afwijkt.
  // In het NL-blad zijn ook niet-vertalen-regels gewoon bewerkbaar; 'vast' hoort niet in de JSON.
  /** @type {Record<string, { role: string, text: string }>} */
  const bronMap = {};
  for (const [id, slot] of Object.entries(markup)) bronMap[id] = { role: slot.role, text: slot.text };
  vulTabel(bronMap, roles);
  if (zelfdeAlsJson(bronMap, bestaand)) {
    zetExportStatus(`${n} teksten · JSON is al gelijk aan de pagina`);
    return;
  }
  try {
    const data = await overschrijfJson(bronMap);
    const bestand = String(data.path || "").split("/").pop() || "JSON";
    zetExportStatus(`${n} teksten uit de pagina · ${bestand} bijgewerkt (backup gemaakt)`);
  } catch (err) {
    zetExportStatus(err instanceof Error ? err.message : "JSON bijwerken mislukt");
  }
}

function sheetNaarMap() {
  /** @type {Record<string, { role: string, text: string }>} */
  const map = {};
  for (const tr of document.querySelectorAll("table.i18n-text-table tbody tr")) {
    const id = tr.querySelector(".i18n-text-table__id")?.textContent?.trim() || "";
    if (!id) continue;
    const roleEl = tr.querySelector("select.i18n-text-table__role");
    const textEl = tr.querySelector("textarea.i18n-text-table__uitvoer");
    map[id] = {
      role: roleEl instanceof HTMLSelectElement ? roleEl.value : "",
      text: textEl instanceof HTMLTextAreaElement ? textEl.value : "",
    };
  }
  return map;
}

function initExport() {
  const btn = document.querySelector("#i18n-export-json");
  if (!(btn instanceof HTMLButtonElement)) return;
  btn.addEventListener("click", async () => {
    zetExportStatus("Bezig…");
    btn.disabled = true;
    try {
      const map = sheetNaarMap();
      const n = Object.keys(map).length;
      const bron = paginaLang() === BRONTAAL;
      const data = await overschrijfJson(map, { patch: bron });
      const bestand = String(data.path || "").split("/").pop() || "JSON";
      if (!bron) {
        zetExportStatus(`${bestand} opgeslagen (${n} teksten) · index.php blijft ongemoeid`);
        return;
      }
      if (!(Number(data.patched) > 0)) {
        throw new Error(`${bestand} opgeslagen, maar index.php niet bijgewerkt (geen overeenkomende id's)`);
      }
      zetExportStatus(`${bestand} opgeslagen, index.php bijgewerkt (${n} teksten)`);
    } catch (err) {
      zetExportStatus(err instanceof Error ? err.message : "Export mislukt");
    } finally {
      btn.disabled = false;
    }
  });
}

function toonBladFout(bericht) {
  const body = tbody();
  if (body) {
    body.replaceChildren();
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 3;
    td.className = "i18n-text-table__status i18n-text-table__status--error";
    td.textContent = bericht;
    tr.append(td);
    body.append(tr);
  }
  zetExportStatus(bericht);
}

function boot() {
  if (location.protocol === "file:") {
    toonBladFout(
      "Automatisch laden werkt niet via file://. Start in WebDesign/: php -S localhost:8080 — open daarna http://localhost:8080/websites/<site>/i18n/home.nl.html.",
    );
    initExport();
    return;
  }
  void laadBlad().catch(() => {
    toonBladFout("Laden mislukt — controleer php -S en ververs met Ctrl+Shift+R.");
  });
  initExport();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
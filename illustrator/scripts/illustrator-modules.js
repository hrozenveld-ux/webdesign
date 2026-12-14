/* ============================================================
 * module:    illustrator-modules
 * doel:      groep "Modules" in #sjabloon (Galerij, Webshop, …) + paneel rechts
 *            met status per website en Toevoegen / Bijwerken / Verwijderen.
 *            Bron: WebDesign/backbone/modules/<naam>/module.json via illustrator-modules.php.
 * exports:   initModules, isModuleKeuze, moduleToevoegen, MODULE_PREFIX
 * luistert:  illustrator:picker (siteId + sjabloonId)
 * ============================================================ */

import { shellEl } from "./illustrator-dom.js";
import { illustratorUrl } from "./illustrator-url.js";
import { meldSiteIndexGewijzigd } from "./illustrator-sites.js";

export const MODULE_PREFIX = "module:";

/** @param {string} id */
export function isModuleKeuze(id) {
  return String(id ?? "").startsWith(MODULE_PREFIX);
}

/**
 * @typedef {{ soort: 'niet'|'actueel'|'update'|'aangepast', geregistreerd: boolean, versie: string|null,
 *   aangepast: string[], verouderd: string[], ontbreekt: string[], menulink: boolean }} ModuleStatus
 * @typedef {{ naam: string, label: string, versie: string, omschrijving: string, systeem: string[],
 *   status?: ModuleStatus }} ModuleInfo
 */

/** @type {ModuleInfo[]} */
let modules = [];
let siteId = "";
let gekozen = "";
/** @type {(msg: string, opts?: { fout?: boolean }) => void} */
let meldBuiten = () => {};
/** @type {Record<string, HTMLElement>} */
const el = {};
let bezig = false;
/** @type {((antwoord: boolean) => void) | null} */
let openVraag = null;

function api() {
  return illustratorUrl("illustrator-modules.php");
}

/** @param {string} site */
async function haalLijst(site) {
  const u = api();
  u.searchParams.set("doen", "lijst");
  if (site) u.searchParams.set("site", site);
  try {
    const r = await fetch(u.href);
    const d = await r.json();
    return d?.ok && Array.isArray(d.modules) ? d.modules : [];
  } catch {
    return [];
  }
}

/** @param {Record<string, unknown>} body */
async function post(body) {
  try {
    const r = await fetch(api().href, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    try {
      return await r.json();
    } catch {
      return { ok: false, error: `HTTP ${r.status}` };
    }
  } catch {
    return { ok: false, error: "Server niet bereikbaar (php -S localhost:8080?)" };
  }
}

function naamUitKeuze() {
  return isModuleKeuze(gekozen) ? gekozen.slice(MODULE_PREFIX.length) : "";
}

function huidige() {
  const naam = naamUitKeuze();
  return modules.find((m) => m.naam === naam) ?? null;
}

/** @param {string} tag @param {string} cls @param {string} [tekst] */
function maak(tag, cls, tekst) {
  const n = document.createElement(tag);
  n.className = cls;
  if (tekst != null) n.textContent = tekst;
  return n;
}

/** @param {HTMLSelectElement} sel */
function vulOptgroup(sel) {
  sel.querySelector("optgroup[data-modules]")?.remove();
  if (!modules.length) return;
  const g = document.createElement("optgroup");
  g.label = "Modules";
  g.dataset.modules = "";
  for (const m of modules) {
    const o = document.createElement("option");
    o.value = MODULE_PREFIX + m.naam;
    o.textContent = m.label;
    g.append(o);
  }
  sel.append(g);
}

function bouwPaneel() {
  const stack = shellEl("illustrator-layout-preview-stack");
  if (!stack) return;
  const p = maak("section", "illustrator-module");
  p.hidden = true;
  p.setAttribute("aria-label", "Module");
  el.paneel = p;
  el.titel = maak("h3", "illustrator-module__titel");
  el.omschrijving = maak("p", "illustrator-module__omschrijving");
  el.status = maak("p", "illustrator-module__status");
  el.lijst = maak("ul", "illustrator-module__lijst");
  el.lijst.hidden = true;
  el.systeem = maak("p", "illustrator-module__systeem");
  const knoppen = maak("div", "illustrator-module__knoppen");
  for (const [actie, label] of [
    ["toevoegen", "Toevoegen"],
    ["bijwerken", "Bijwerken"],
    ["verwijderen", "Verwijderen"],
  ]) {
    const b = /** @type {HTMLButtonElement} */ (maak("button", `illustrator-module__knop illustrator-module__knop--${actie}`, label));
    b.type = "button";
    b.addEventListener("click", () => void doeActie(actie));
    el[actie] = b;
    knoppen.append(b);
  }
  el.vraag = maak("div", "illustrator-module__vraag");
  el.vraag.hidden = true;
  el.meld = maak("p", "illustrator-module__meld");
  el.meld.setAttribute("role", "status");
  el.meld.setAttribute("aria-live", "polite");
  p.append(el.titel, el.omschrijving, el.status, el.lijst, el.systeem, knoppen, el.vraag, el.meld);
  stack.append(p);
}

/** @param {string} tekst @param {boolean} [fout] */
function meld(tekst, fout = false) {
  if (el.meld) {
    el.meld.textContent = tekst;
    el.meld.classList.toggle("illustrator-module__meld--fout", fout);
  }
  meldBuiten(tekst, { fout });
}

/** @param {ModuleStatus|undefined} st */
function statusTekst(st) {
  if (!siteId) return "Kies eerst een website.";
  if (!st) return "Status onbekend.";
  const v = st.versie ? ` · v${st.versie}` : "";
  switch (st.soort) {
    case "niet":
      return `Niet in ${siteId}.`;
    case "actueel":
      return `In ${siteId}${v} · actueel${st.menulink ? "" : " · geen menulink"}`;
    case "update": {
      const n = st.verouderd.length + st.ontbreekt.length;
      return `In ${siteId}${v} · update beschikbaar (${n} bestand${n === 1 ? "" : "en"})`;
    }
    case "aangepast":
      return `In ${siteId}${v} · ${st.aangepast.length} bestand(en) handmatig aangepast${st.geregistreerd ? "" : " (oude kopie, niet geregistreerd)"}`;
    default:
      return "";
  }
}

function render() {
  const m = huidige();
  const actief = Boolean(m);
  if (el.paneel) el.paneel.hidden = !actief;
  const preview = shellEl("illustrator-layout-preview");
  if (preview) preview.hidden = actief;
  if (actief) {
    const props = shellEl("illustrator-layout-props");
    if (props) props.hidden = true;
  }
  if (!m || !el.paneel) return;
  el.titel.textContent = m.versie ? `${m.label} · v${m.versie}` : m.label;
  el.omschrijving.textContent = m.omschrijving;
  el.systeem.textContent = m.systeem?.length ? `Vereist op de server: ${m.systeem.join(" · ")}` : "";
  el.systeem.hidden = !m.systeem?.length;
  const st = m.status;
  el.status.textContent = statusTekst(st);
  el.lijst.replaceChildren();
  const lijst = st?.soort === "aangepast" ? st.aangepast : [];
  for (const f of lijst) el.lijst.append(maak("li", "illustrator-module__bestand", f));
  el.lijst.hidden = !lijst.length;
  const soort = st?.soort ?? "niet";
  /** @type {HTMLButtonElement} */ (el.toevoegen).disabled = bezig || !siteId || soort !== "niet";
  /** @type {HTMLButtonElement} */ (el.bijwerken).disabled = bezig || !siteId || soort === "niet" || soort === "actueel";
  /** @type {HTMLButtonElement} */ (el.verwijderen).disabled = bezig || !siteId || soort === "niet";
}

async function ververs() {
  if (!naamUitKeuze()) {
    render();
    return;
  }
  const lijst = await haalLijst(siteId);
  if (lijst.length) modules = lijst;
  render();
}

/**
 * Inline bevestiging (geen browser-dialoog).
 * @param {string} tekst @param {string[]} bestanden @param {string} jaLabel
 * @returns {Promise<boolean>}
 */
function vraag(tekst, bestanden, jaLabel) {
  return new Promise((resolve) => {
    const v = el.vraag;
    v.replaceChildren();
    v.append(maak("p", "illustrator-module__vraag-tekst", tekst));
    if (bestanden.length) {
      const ul = maak("ul", "illustrator-module__lijst");
      for (const f of bestanden) ul.append(maak("li", "illustrator-module__bestand", f));
      v.append(ul);
    }
    const rij = maak("div", "illustrator-module__knoppen");
    const ja = /** @type {HTMLButtonElement} */ (maak("button", "illustrator-module__knop illustrator-module__knop--ja", jaLabel));
    const nee = /** @type {HTMLButtonElement} */ (maak("button", "illustrator-module__knop", "Annuleren"));
    ja.type = nee.type = "button";
    const klaar = (/** @type {boolean} */ antwoord) => {
      openVraag = null;
      v.hidden = true;
      v.replaceChildren();
      resolve(antwoord);
    };
    openVraag?.(false);
    openVraag = klaar;
    ja.addEventListener("click", () => klaar(true));
    nee.addEventListener("click", () => klaar(false));
    rij.append(ja, nee);
    v.append(rij);
    v.hidden = false;
    ja.focus();
  });
}

/** @param {Record<string, any>} res */
function resultaatTekst(res) {
  if (res.doen === "verwijderen") {
    return `Verwijderd uit ${siteId} → ${res.archief}. Data en taalbladen blijven bewaard${res.dataBewaard ? ` (${res.dataBewaard})` : ""}.`;
  }
  const delen = [`${res.doen === "toevoegen" ? "Toegevoegd aan" : "Bijgewerkt in"} ${siteId}: ${res.geschreven?.length ?? 0} bestand(en)`];
  if (res.data?.length) delen.push(`data → ${res.dataMap}`);
  if (res.menu) delen.push(res.menu);
  if (res.scriptsAfwijkend?.length) {
    delen.push(`let op, afwijkende scripts in de site: ${res.scriptsAfwijkend.join(", ")} (php tools/sync-scripts.php)`);
  }
  return delen.join(" · ");
}

/** @param {string} actie */
async function doeActie(actie) {
  const m = huidige();
  if (!m || !siteId || bezig) return;
  if (actie === "verwijderen") {
    const ok = await vraag(
      `${m.label} uit ${siteId} verwijderen? Code en beelden gaan naar .historie/${siteId}/modules-verwijderd/; de data-map en de taalbladen blijven staan.`,
      [],
      "Verwijderen",
    );
    if (!ok) return;
  }
  bezig = true;
  render();
  meld(`${m.label}: bezig…`);
  try {
    let res = await post({ doen: actie, site: siteId, module: m.naam });
    if (!res.ok && res.conflict) {
      const ok = await vraag(
        "Deze bestanden zijn handmatig aangepast. Overschrijven? Er wordt eerst een backup gemaakt in .historie.",
        Array.isArray(res.bestanden) ? res.bestanden : [],
        "Overschrijven",
      );
      if (!ok) {
        meld("Niets gewijzigd.");
        return;
      }
      res = await post({ doen: actie, site: siteId, module: m.naam, forceer: true });
    }
    if (!res.ok) {
      meld(res.error || "Mislukt.", true);
      return;
    }
    meld(resultaatTekst(res));
    const geschreven = [...(res.geschreven ?? []), ...(res.verplaatst ?? [])];
    if (geschreven.some((f) => String(f).startsWith("index.php"))) meldSiteIndexGewijzigd(siteId);
  } finally {
    bezig = false;
    await ververs();
  }
}

/**
 * Voor de hoofdknop "Toevoegen" van de picker: toevoegen of (indien aanwezig) bijwerken.
 * @param {string} site
 */
export async function moduleToevoegen(site) {
  siteId = site;
  await ververs();
  const st = huidige()?.status;
  if (!st) return;
  if (st.soort === "actueel") {
    meld(`${huidige()?.label} staat al actueel in ${site}.`);
    return;
  }
  await doeActie(st.soort === "niet" ? "toevoegen" : "bijwerken");
}

/**
 * @param {{ sel: HTMLSelectElement, onStatus?: (msg: string, opts?: { fout?: boolean }) => void }} opts
 */
export async function initModules(opts) {
  meldBuiten = typeof opts.onStatus === "function" ? opts.onStatus : () => {};
  modules = await haalLijst("");
  vulOptgroup(opts.sel);
  bouwPaneel();
  window.addEventListener("illustrator:picker", (e) => {
    const d = /** @type {CustomEvent} */ (e).detail ?? {};
    const nieuwSite = String(d.siteId ?? "");
    const nieuwKeuze = String(d.sjabloonId ?? "");
    if (nieuwSite === siteId && nieuwKeuze === gekozen) return;
    siteId = nieuwSite;
    gekozen = nieuwKeuze;
    openVraag?.(false); // openstaande vraag hoort bij de vorige keuze
    if (el.meld) el.meld.textContent = "";
    void ververs();
  });
}

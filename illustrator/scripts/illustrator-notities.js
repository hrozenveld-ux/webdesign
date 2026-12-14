/* ============================================================
 * module:    illustrator-notities
 * doel:      notitie-veld links onder de keuzelijsten — per website,
 *            vastgelegd in websites/<site>/notities.txt (via
 *            illustrator-notities.php). Site-wissel: eerst pending
 *            opslag flushen, dan notities van de nieuwe site laden.
 * invarianten:
 *   1. Het veld is alleen bewerkbaar als getoondeSite gezet is, en
 *      getoondeSite wordt pas gezet ná een geslaagde load. Typen kan dus
 *      nooit de notities van een andere (of nog niet geladen) site raken.
 *   2. Laden wacht op alle lopende opslag, zodat A → B → A nooit de oude
 *      tekst van A ophaalt.
 *   3. Elke wijziging krijgt een oplopende rev; de server weigert een
 *      lagere rev. Volgorde van aankomst doet er daardoor niet toe.
 *   4. Elke wijziging staat ook als concept in localStorage tot de server
 *      hem bevestigt. Mislukt opslaan (ook na site-wissel of crash), dan
 *      wordt het concept hersteld zodra die site weer geladen wordt.
 * exports:   initNotities
 * events:    luistert op illustrator:picker (detail.siteId)
 * ============================================================ */

import { illustratorUrl } from "./illustrator-url.js";
import { getPickerState } from "./illustrator-picker.js";
import { shellEl } from "./illustrator-dom.js";

/** fetch keepalive weigert bodies boven ±64 kB; daarboven gewone fetch. */
const KEEPALIVE_MAX = 60 * 1024;
const CONCEPT_PREFIX = "illustrator-notities-concept:";
const VERWORPEN_PREFIX = "illustrator-notities-verworpen:";

/** Debounce: pas opslaan als de gebruiker even stopt met typen. */
function debounce(fn, ms) {
  let timer = 0;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

/* ---------- concept in localStorage (mag ontbreken: private mode / quota) */

/** @typedef {{ tekst: string, rev: number }} Concept */

/** @param {string} site @returns {Concept | null} */
function leesConcept(site, prefix = CONCEPT_PREFIX) {
  try {
    const c = JSON.parse(localStorage.getItem(prefix + site) ?? "null");
    return c && typeof c.tekst === "string" && Number.isInteger(c.rev) ? c : null;
  } catch {
    return null;
  }
}

/** @param {string} site @param {Concept} c */
function schrijfConcept(site, c, prefix = CONCEPT_PREFIX) {
  try {
    localStorage.setItem(prefix + site, JSON.stringify(c));
  } catch {
    /* geen opslag beschikbaar: alleen de server-route blijft over */
  }
}

/** Wist het concept alleen als het nog precies deze versie is. */
function wisConceptAls(site, rev) {
  try {
    if (leesConcept(site)?.rev === rev) localStorage.removeItem(CONCEPT_PREFIX + site);
  } catch {
    /* idem */
  }
}

export function initNotities() {
  const veld = /** @type {HTMLTextAreaElement | null} */ (shellEl("illustrator-notities-veld"));
  if (!veld) return;
  const placeholderStandaard = veld.placeholder;

  /** Site waarvan de notities nu in het veld staan ("" = niets bewerkbaar). */
  let getoondeSite = "";
  /** Nog niet verstuurde wijziging van getoondeSite. @type {Concept | null} */
  let pending = null;
  let laadGen = 0;
  /** Gewone opslag strikt na elkaar (minder gelijktijdige requests). */
  let opslagKeten = Promise.resolve();
  /** Alle requests die nog onderweg zijn, ook de directe bij afsluiten. */
  const onderweg = new Set();
  /** Hoogste rev die deze pagina per site verstuurd heeft. */
  const hoogsteVerstuurd = new Map();
  let laatsteRev = 0;
  /** Staat er nu een melding van deze module in #illustrator-status? */
  let eigenMelding = false;

  /** Strikt oplopend, ook bij twee wijzigingen in dezelfde milliseconde. */
  function nieuweRev() {
    laatsteRev = Math.max(Date.now(), laatsteRev + 1);
    return laatsteRev;
  }

  /** @param {string} tekst — "" wist alleen een eigen melding */
  function meld(tekst, fout = true) {
    const status = shellEl("illustrator-status");
    if (!status) return;
    if (tekst) {
      status.textContent = tekst;
      status.classList.toggle("voorbeeld-meta__status--fout", fout);
      status.hidden = false;
      eigenMelding = true;
    } else if (eigenMelding) {
      status.textContent = "";
      status.classList.remove("voorbeeld-meta__status--fout");
      status.hidden = true;
      eigenMelding = false;
    }
  }

  /** @param {string} site @param {Concept} c @param {boolean} [direct] — keepalive bij afsluiten */
  async function verstuur(site, c, direct = false) {
    const body = JSON.stringify({ site, notities: c.tekst, rev: c.rev });
    hoogsteVerstuurd.set(site, Math.max(hoogsteVerstuurd.get(site) ?? 0, c.rev));
    try {
      const r = await fetch(illustratorUrl("illustrator-notities.php").href, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: direct && new Blob([body]).size <= KEEPALIVE_MAX,
      });
      const data = await r.json().catch(() => null);
      if (r.status === 409 && data?.conflict) {
        /* Een nieuwere versie van deze pagina is al binnen: niets aan de hand. */
        if ((hoogsteVerstuurd.get(site) ?? 0) > c.rev) return;
        /* Anders schreef een ander tabblad later. Tekst bewaren, niet overschrijven. */
        schrijfConcept(site, c, VERWORPEN_PREFIX);
        wisConceptAls(site, c.rev);
        meld(`Notities van ${site} zijn intussen in een ander tabblad gewijzigd. Herlaad de pagina; je eigen tekst staat in localStorage onder "${VERWORPEN_PREFIX}${site}".`);
        return;
      }
      if (!r.ok || data?.ok !== true) throw new Error(data?.error || `HTTP ${r.status}`);
      wisConceptAls(site, c.rev);
      meld("");
    } catch (err) {
      const reden = err instanceof Error ? err.message : "fout";
      if (site === getoondeSite) {
        /* Opnieuw proberen bij de volgende input / flush, tenzij er al iets nieuwers klaarstaat. */
        if (pending === null) pending = c;
        meld(`Notities niet opgeslagen (${reden}). Typ verder om opnieuw te proberen.`);
      } else {
        meld(`Notities van ${site} niet opgeslagen (${reden}). Ze staan veilig in deze browser en worden hersteld als je ${site} weer opent.`);
      }
    }
  }

  /** @param {Promise<void>} p */
  function volg(p) {
    onderweg.add(p);
    void p.finally(() => onderweg.delete(p));
    return p;
  }

  /** Gewone opslag: achter elkaar in de keten. */
  function bewaar(site, c) {
    opslagKeten = opslagKeten.then(() => verstuur(site, c));
    return volg(opslagKeten);
  }

  /** Neemt de pending wijziging over (of null). */
  function neemPending() {
    if (!getoondeSite || pending === null) return null;
    const c = pending;
    pending = null;
    return c;
  }

  const bewaarDebounced = debounce(() => {
    const c = neemPending();
    if (c) void bewaar(getoondeSite, c);
  }, 400);

  /** Site-wissel: via de keten, de volgorde blijft netjes. */
  function flush() {
    const c = neemPending();
    if (c) void bewaar(getoondeSite, c);
  }

  /** Pagina verdwijnt: direct versturen met keepalive, niet achter een lopende
   *  request wachten (die kan de pagina niet meer afmaken). rev voorkomt dat
   *  een oudere request die later aankomt deze versie overschrijft. */
  function flushDirect() {
    const c = neemPending();
    if (c) void volg(verstuur(getoondeSite, c, true));
  }

  /** @param {boolean} aan @param {string} [placeholder] */
  function bewerkbaar(aan, placeholder = placeholderStandaard) {
    veld.disabled = !aan;
    veld.placeholder = placeholder;
  }

  /** @param {string} site */
  async function laadVoor(site) {
    const gen = ++laadGen;
    /* Eerst vergrendelen: vanaf hier mag niets meer naar de vorige site. */
    getoondeSite = "";
    pending = null;
    veld.value = "";
    if (!site) {
      bewerkbaar(false);
      return;
    }
    bewerkbaar(false, "Notities laden…");
    /* Lopende opslag afwachten (verstuur verwerpt nooit). */
    await Promise.allSettled([opslagKeten, ...onderweg]);
    if (gen !== laadGen) return;
    try {
      const r = await fetch(
        `${illustratorUrl("illustrator-notities.php").href}?site=${encodeURIComponent(site)}`,
        { cache: "no-store" },
      );
      const data = await r.json().catch(() => null);
      if (gen !== laadGen) return;
      if (!r.ok || data?.ok !== true) throw new Error(data?.error || `HTTP ${r.status}`);
      const serverTekst = String(data.notities ?? "");
      const serverRev = Number.isInteger(data.rev) ? data.rev : 0;
      laatsteRev = Math.max(laatsteRev, serverRev);
      veld.value = serverTekst;
      getoondeSite = site;
      bewerkbaar(true);

      const concept = leesConcept(site);
      if (concept && concept.tekst !== serverTekst) {
        if (concept.rev > serverRev) {
          /* Niet-bevestigde wijziging (mislukte opslag, crash, afsluiten): herstellen en opslaan. */
          veld.value = concept.tekst;
          pending = concept;
          flush();
          meld(`Niet-opgeslagen notities van ${site} hersteld uit deze browser.`, false);
        } else {
          /* Ouder dan wat de server heeft: niet stil weggooien. */
          schrijfConcept(site, concept, VERWORPEN_PREFIX);
          wisConceptAls(site, concept.rev);
          meld(`Er stond een oudere, niet-opgeslagen versie van ${site} in deze browser. Die staat in localStorage onder "${VERWORPEN_PREFIX}${site}".`, false);
        }
      } else if (concept) {
        wisConceptAls(site, concept.rev);
      }
    } catch {
      if (gen !== laadGen) return;
      /* Bewust vergrendeld laten: een leeg veld opslaan zou notities.txt wissen. */
      bewerkbaar(false, "Notities niet geladen. Wissel van website of herlaad de pagina.");
    }
  }

  veld.addEventListener("input", () => {
    if (!getoondeSite) return;
    pending = { tekst: veld.value, rev: nieuweRev() };
    schrijfConcept(getoondeSite, pending);
    bewaarDebounced();
  });

  /* pagehide + visibilitychange zijn betrouwbaarder dan beforeunload (ook mobiel / bfcache). */
  window.addEventListener("pagehide", flushDirect);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushDirect();
  });

  window.addEventListener("illustrator:picker", (ev) => {
    const siteId = String(/** @type {CustomEvent} */ (ev).detail?.siteId ?? "");
    if (siteId !== "" && siteId === getoondeSite) return;
    flush();
    void laadVoor(siteId);
  });

  /* Start: initiele state van de picker (event kan al geweest zijn). */
  void laadVoor(String(getPickerState().siteId ?? ""));
}

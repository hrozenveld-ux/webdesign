/* ============================================================
 * module:    voorlees
 * doel:      voorleesfunctie voor zienden met leesmoeite (Web Speech API, in de browser)
 *            1. Knop [data-voorlees-knop] zichtbaar op de pagina ("Welkom, klik op een tekst …").
 *            2. Tik op de knop → die zin wordt voorgelezen en voorlezen staat AAN.
 *            3. Daarna leest elke tekst met een tekst-id zichzelf voor bij een tik
 *               (of bij toetsenbordfocus op een link/knop). Nogmaals de knop → UIT.
 *            Niets klinkt vanzelf: browsers staan spraak pas toe na een handeling, en
 *            onverwacht geluid schrikt af. Schermlezers merken hier niets van (geen
 *            extra rollen op teksten; de knop is een gewone knop waarvan de tekst wisselt).
 * taal:      <html lang> (URL per taal, fase 4). Stem wordt gekozen op die taal.
 * teksten:   VL-welkom en VL-uit in de knop (vertaalbaar via het blad, sectie VL-).
 * opslag:    localStorage "voorlees.aan" (aan blijft aan na een taalwissel/herladen).
 * INDEX
 *   tekstVan / spreek / stop / zetModus / initVoorlees
 * ============================================================ */

const OPSLAG = "voorlees.aan";
/** Tekst-id's zoals in het vertaalblad (PR1 zelf is een rij, geen tekst: alleen PR<n>-…). */
const ID_RE = /^(MN-|PR\d+-|FT-|VL-)/i;
/** @param {Element} el */
function isTekst(el) {
  if (el.hasAttribute("data-tekst-for")) return true;
  return Boolean(el.id) && (ID_RE.test(el.id) || el.hasAttribute("data-role"));
}
const TAAL_BCP47 = { nl: "nl-NL", en: "en-GB", de: "de-DE", fr: "fr-FR", es: "es-ES" };

const kan = typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
let aan = false;
/** @type {Element | null} */
let actief = null;

/** Taal van een element (lang-attribuut, bv. lang="nl" op een nog niet vertaalde tekst), anders de pagina. */
function taal(el = null) {
  const bron = (el?.closest("[lang]") ?? document.documentElement).getAttribute("lang") || "nl";
  const l = bron.trim().toLowerCase().slice(0, 2);
  return TAAL_BCP47[l] ?? l;
}

/** Beste stem voor de paginataal (eerst exacte code, dan alleen de taal). */
function stem(lang) {
  const doel = lang.toLowerCase();
  const stemmen = speechSynthesis.getVoices();
  return (
    stemmen.find((v) => v.lang.toLowerCase().replace("_", "-") === doel) ??
    stemmen.find((v) => v.lang.toLowerCase().startsWith(doel.slice(0, 2))) ??
    null
  );
}

/**
 * Leesbare tekst van een element: overgezette glyph/SVG-lagen hebben data-tekst
 * (anders zou elke laag apart voorgelezen worden), afbeeldingen hun alt.
 * @param {Element} el
 */
function tekstVan(el) {
  if (el instanceof HTMLImageElement) return el.alt.trim();
  const bron = el.getAttribute("data-tekst");
  if (bron) return bron.trim();
  const hoofd = el.querySelector(".fontlab-glyph__vlak, .fontlab-sier__vlak, .fontlab-crystal__body");
  return (hoofd ?? el).textContent?.replace(/\s+/g, " ").trim() ?? "";
}

function markeer(el) {
  actief?.classList.remove("voorlees-actief");
  actief = el;
  el?.classList.add("voorlees-actief");
}

/** @param {string} tekst @param {Element | null} [el] @param {Element | null} [taalEl] */
function spreek(tekst, el = null, taalEl = el) {
  if (!kan || !tekst) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(tekst);
  u.lang = taal(taalEl);
  const v = stem(u.lang);
  if (v) u.voice = v;
  u.rate = 0.95;
  u.onend = u.onerror = () => {
    if (actief === el) markeer(null);
  };
  markeer(el);
  speechSynthesis.speak(u);
}

function stop() {
  if (kan) speechSynthesis.cancel();
  markeer(null);
}

/** @param {HTMLElement} knop @param {boolean} nieuw */
function zetModus(knop, nieuw) {
  aan = nieuw;
  // Geen aria-pressed: de zichtbare tekst wisselt al ("Welkom …" ↔ "… klik om te stoppen");
  // beide tegelijk maakt een schakelknop verwarrend voor schermlezers.
  knop.toggleAttribute("data-aan", aan);
  document.documentElement.classList.toggle("voorlees-aan", aan);
  for (const s of knop.querySelectorAll("[data-voorlees-als]")) {
    s.hidden = s.getAttribute("data-voorlees-als") !== (aan ? "aan" : "uit");
  }
  try {
    if (aan) localStorage.setItem(OPSLAG, "1");
    else localStorage.removeItem(OPSLAG);
  } catch {
    /* privémodus */
  }
}

/** Tekst-element bij een klik/focus, of null (de knop zelf telt niet). @param {EventTarget | null} doel */
function tekstElement(doel) {
  if (!(doel instanceof Element) || doel.closest("[data-voorlees-knop]")) return null;
  for (let el = doel.closest("[id], [data-tekst-for]"); el; el = el.parentElement?.closest("[id], [data-tekst-for]") ?? null) {
    if (isTekst(el)) return el;
  }
  // Link/knop zonder tekst-id: de zichtbare tekst ervan (bv. taalwisselaar).
  return doel.closest("a, button");
}

export function initVoorlees(root = document) {
  const knop = root.querySelector("[data-voorlees-knop]");
  if (!(knop instanceof HTMLElement)) return;
  if (!kan) {
    knop.hidden = true; // geen spraak in deze browser: geen knop die niets doet
    return;
  }
  // Stemmen laden in Chrome asynchroon; even vragen zodat ze klaarstaan bij de eerste tik.
  speechSynthesis.getVoices();
  speechSynthesis.addEventListener?.("voiceschanged", () => speechSynthesis.getVoices());

  let bewaard = false;
  try {
    bewaard = localStorage.getItem(OPSLAG) === "1";
  } catch {
    /* privémodus */
  }
  zetModus(knop, bewaard);

  knop.addEventListener("click", () => {
    if (aan) {
      stop();
      zetModus(knop, false);
      return;
    }
    zetModus(knop, true);
    const welkom = knop.querySelector('[data-voorlees-als="uit"]') ?? knop;
    spreek(tekstVan(welkom), knop, welkom);
  });

  root.addEventListener(
    "click",
    (ev) => {
      if (!aan) return;
      const el = tekstElement(ev.target);
      const t = el ? tekstVan(el) : "";
      if (t) spreek(t, el); // geen preventDefault: links blijven gewoon werken
    },
    true,
  );
  // Toetsenbord: focus op een link/knop leest die voor (alleen als voorlezen aan staat).
  root.addEventListener("focusin", (ev) => {
    if (!aan || !(ev.target instanceof Element) || !ev.target.matches(":focus-visible")) return;
    const el = tekstElement(ev.target);
    const t = el ? tekstVan(el) : "";
    if (t) spreek(t, el);
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && aan) stop();
  });
  // Weg van de pagina = stil.
  window.addEventListener("pagehide", stop);
}

initVoorlees();

/* ============================================================
 * module:    voorlees
 * doel:      voorleesfunctie voor zienden met leesmoeite (Web Speech API, in de browser)
 *            1. Knop [data-voorlees-knop] zichtbaar op de pagina ("Welkom, klik op een tekst …").
 *            2. Tik op de knop → die zin wordt voorgelezen en voorlezen staat AAN.
 *            3. Daarna leest elke tekst met een tekst-id zichzelf voor bij een tik
 *               (of bij toetsenbordfocus op een link/knop). Nogmaals de knop → UIT.
 *            4. Knoppen ([data-knop], <button>) lezen niet voor bij een klik: een klik
 *               voert alleen de actie uit. Voorlezen gaat met de muis door er 400 ms op
 *               te blijven staan (langsglijden doet niets), op een aanraakscherm door de
 *               knop een halve seconde vast te houden (de klik daarna wordt dan niet
 *               uitgevoerd), en met het toetsenbord bij focus (Tab), zoals hierboven.
 *            Niets klinkt vanzelf: browsers staan spraak pas toe na een handeling, en
 *            onverwacht geluid schrikt af. Schermlezers merken hier niets van (geen
 *            extra rollen op teksten; de knop is een gewone knop waarvan de tekst wisselt).
 * taal:      <html lang> (URL per taal, fase 4). Stem wordt gekozen op die taal.
 * teksten:   VL-welkom en VL-uit in de knop (vertaalbaar via het blad, sectie VL-).
 * opslag:    localStorage "voorlees.aan" (aan blijft aan na een taalwissel/herladen).
 * INDEX
 *   tekstVan / spreek / stop / zetModus / knopVan / initKnopVoorlezen / initOntwijkFooter / initVoorlees
 * ============================================================ */

const OPSLAG = "voorlees.aan";
/** Tekst-id's zoals in het vertaalblad (PR1 zelf is een rij, geen tekst: alleen PR<n>-…). */
const ID_RE = /^(MN-|PR\d+-|FT-|VL-)/i;
/** @param {Element} el */
function isTekst(el) {
  if (el.hasAttribute("data-tekst-for")) return true;
  return Boolean(el.id) && (ID_RE.test(el.id) || el.hasAttribute("data-role"));
}
/** Knoppen: voorlezen bij aanwijzen of vasthouden, nooit bij een klik. */
const KNOP = "[data-knop], button, [role='button']";
/** Zo lang moet de muis op een knop blijven (ms): langsglijden leest niet voor. */
const HOVER_MS = 400;
/** Zo lang een knop vasthouden op een aanraakscherm (ms). */
const VASTHOUD_MS = 500;
/** Zo ver (px) mag een vinger schuiven voordat vasthouden telt als scrollen. */
const SCHUIF_PX = 10;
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

/** De knop waar dit doel in zit, of null (de voorleesknop zelf telt niet). @param {EventTarget | null} doel */
function knopVan(doel) {
  if (!(doel instanceof Element) || doel.closest("[data-voorlees-knop]")) return null;
  return doel.closest(KNOP);
}

/** Lees een knop voor, tenzij hij al aan het voorlezen is. @param {Element} knop */
function leesKnop(knop) {
  if (!aan || (actief === knop && speechSynthesis.speaking)) return;
  const t = tekstVan(knop);
  if (t) spreek(t, knop);
}

/**
 * Knoppen: muis = 400 ms blijven staan, aanraakscherm = vasthouden, klik = alleen de actie.
 * @param {Document | Element} root
 */
function initKnopVoorlezen(root) {
  /** @type {Element | null} */
  let onderMuis = null;
  let hoverTimer = 0;
  let houdTimer = 0;
  let houdX = 0;
  let houdY = 0;
  /** Na vasthouden-en-voorlezen: de klik die de browser daarna stuurt niet uitvoeren. */
  let slikKlik = false;
  let slikTimer = 0;

  const stopHover = () => {
    clearTimeout(hoverTimer);
    onderMuis = null;
  };
  const stopHouden = () => clearTimeout(houdTimer);

  root.addEventListener("pointerover", (ev) => {
    if (ev.pointerType === "touch") return;
    const knop = knopVan(ev.target);
    if (knop === onderMuis) return;
    stopHover();
    if (!aan || !knop) return;
    onderMuis = knop;
    hoverTimer = window.setTimeout(() => {
      if (onderMuis === knop) leesKnop(knop);
    }, HOVER_MS);
  });
  root.addEventListener("pointerout", (ev) => {
    if (!onderMuis) return;
    const naar = ev.relatedTarget;
    if (!(naar instanceof Node) || !onderMuis.contains(naar)) stopHover();
  });

  root.addEventListener("pointerdown", (ev) => {
    if (ev.pointerType !== "touch" || !aan) return;
    const knop = knopVan(ev.target);
    if (!knop) return;
    houdX = ev.clientX;
    houdY = ev.clientY;
    stopHouden();
    houdTimer = window.setTimeout(() => {
      leesKnop(knop);
      slikKlik = true;
      clearTimeout(slikTimer);
      slikTimer = window.setTimeout(() => (slikKlik = false), 1500);
    }, VASTHOUD_MS);
  });
  root.addEventListener("pointermove", (ev) => {
    if (ev.pointerType === "touch" && Math.hypot(ev.clientX - houdX, ev.clientY - houdY) > SCHUIF_PX) stopHouden();
  });
  root.addEventListener("pointerup", stopHouden);
  root.addEventListener("pointercancel", stopHouden);
  // Vasthouden opent anders het browsermenu (link kopiëren …); alleen op knoppen en alleen als voorlezen aan staat.
  root.addEventListener("contextmenu", (ev) => {
    if (aan && knopVan(ev.target)) ev.preventDefault();
  });

  root.addEventListener(
    "click",
    (ev) => {
      if (!slikKlik || !knopVan(ev.target)) return;
      slikKlik = false;
      ev.preventDefault();
      ev.stopPropagation();
    },
    true,
  );
}

/**
 * Footer in beeld → knop klein (alleen het icoon), zodat hij de bedrijfsgegevens niet afdekt.
 * De tekst blijft in de knop (visueel verborgen), dus de knopnaam voor schermlezers verandert niet.
 * Bij toetsenbordfocus klapt hij weer open (CSS). Ook te gebruiken op andere vlakken: [data-voorlees-ontwijk].
 * @param {HTMLElement} knop @param {Document | Element} root
 */
function initOntwijkFooter(knop, root) {
  if (!("IntersectionObserver" in window)) return;
  const doelen = [...root.querySelectorAll("footer, [data-voorlees-ontwijk]")].filter((el) => !el.closest("[aria-hidden='true']"));
  if (!doelen.length) return;
  const zichtbaar = new Set();
  const io = new IntersectionObserver((items) => {
    for (const it of items) {
      if (it.isIntersecting) zichtbaar.add(it.target);
      else zichtbaar.delete(it.target);
    }
    knop.classList.toggle("voorlees-knop--klein", zichtbaar.size > 0);
  });
  for (const el of doelen) io.observe(el);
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
      if (!aan || knopVan(ev.target)) return; // knop: klik = alleen de actie (zie initKnopVoorlezen)
      const el = tekstElement(ev.target);
      const t = el ? tekstVan(el) : "";
      if (t) spreek(t, el); // geen preventDefault: links blijven gewoon werken
    },
    true,
  );
  initKnopVoorlezen(root);
  initOntwijkFooter(knop, root);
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

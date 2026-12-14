/* ============================================================
 * module:    hero
 * doel:      podium-hero — wisselende achtergrondbeelden (crossfade), tekstpaneel dat na
 *            elke beeldwissel geleidelijk infadet, pauzeknop [data-hero-pauze]
 * exports:   initPodiumHero
 * gebruikt:  kern/dom.js
 * INDEX
 *   initPodiumHero  [f1]
 * ============================================================ */

import { qa, maak } from "./kern/dom.js";

/** @type {WeakMap<Element, () => void>} */
const ACTIEF = new WeakMap();

/**
 * @param {ParentNode} [root]
 */
export function initPodiumHero(root = document) {
  for (const el of qa("[data-podium-hero]", root)) {
    if (!(el instanceof HTMLElement) || ACTIEF.has(el)) continue;

    const raw = el.dataset.podiumHeroBeelden ?? "";
    const beelden = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (!beelden.length) continue;

    el.classList.add("podium-hero");
    el.style.removeProperty("background-image");

    for (const src of beelden) {
      const img = new Image();
      img.src = src;
    }

    const laagA = maak("div", {
      class: "podium-hero__bg is-zichtbaar",
      "aria-hidden": "true",
      style: `background-image: url('${beelden[0].replace(/'/g, "%27")}'); background-size: cover; background-position: center`,
    });
    const laagB = maak("div", { class: "podium-hero__bg", "aria-hidden": "true" });

    el.prepend(laagB, laagA);

    const paneel = el.querySelector("[data-hero-paneel]");
    const zetPaneel = (i) => {
      if (!(paneel instanceof HTMLElement)) return;
      paneel.classList.remove("hero-paneel--0", "hero-paneel--1", "hero-paneel--2");
      paneel.classList.add(`hero-paneel--${i % 3}`);
    };
    zetPaneel(0);

    const leesMs = (naam, fallback, min = 1) => {
      const v = parseFloat(getComputedStyle(el).getPropertyValue(naam));
      return Number.isFinite(v) && v >= min ? v : fallback;
    };

    if (beelden.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      ACTIEF.set(el, () => {});
      continue;
    }

    // Tekstfade: tijden staan als --hero-tekst-… in scripts/campo.css (sectie 4a).
    //   voorloop:   zoveel ms vóór de beeldwissel begint het paneel uit te faden
    //   uit:        duur van het uitfaden
    //   vertraging: zoveel ms ná de beeldwissel begint het paneel in te faden
    //   in:         duur van het infaden (alleen CSS; JS hoeft die niet te kennen)
    // Het paneel springt naar zijn nieuwe plek/tekst zodra het uitfaden klaar is (nooit
    // eerder dan de beeldwissel), dus nooit zichtbaar.
    // Het paneel blijft in de toegankelijkheidsboom (alleen opacity), dus voorlezen werkt altijd.
    const tekstVoorloopMs = leesMs("--hero-tekst-voorloop-ms", 1250, 0);
    const tekstUitMs = leesMs("--hero-tekst-uit-ms", 800, 0);
    const tekstVertragingMs = leesMs("--hero-tekst-vertraging-ms", 500, 0);
    const springMs = Math.max(tekstVoorloopMs, tekstUitMs); // gerekend vanaf start uitfaden
    const inMs = Math.max(tekstVoorloopMs + tekstVertragingMs, springMs);
    /** @type {number[]} */
    let tekstTimers = [];
    const stopTekstTimers = () => {
      for (const t of tekstTimers) window.clearTimeout(t);
      tekstTimers = [];
    };

    // Eerste beeld: geen fade. Het paneel staat al op het scherm voordat dit script draait;
    // eerst verbergen en dan infaden zou een flits geven.

    let idx = 0;
    let boven = laagA;
    let onder = laagB;

    /** Beeldwissel (crossfade van de achtergrondlagen). */
    const wisselBeeld = () => {
      onder.style.backgroundImage = `url('${beelden[idx].replace(/'/g, "%27")}')`;
      onder.style.backgroundSize = "cover";
      onder.style.backgroundPosition = "center";
      onder.classList.add("is-zichtbaar");
      boven.classList.remove("is-zichtbaar");
      onder.style.zIndex = "1";
      boven.style.zIndex = "0";
      const tmp = boven;
      boven = onder;
      onder = tmp;
      onder.style.zIndex = "0";
    };

    /** Eén stap: tekst uit → (voorloop) beeld wisselt → tekst springt → (vertraging) tekst in. */
    const stap = () => {
      stopTekstTimers();
      idx = (idx + 1) % beelden.length;
      const i = idx;
      if (paneel instanceof HTMLElement) {
        paneel.classList.add("is-tekst-uit");
        tekstTimers.push(
          window.setTimeout(() => zetPaneel(i), springMs),
          window.setTimeout(() => paneel.classList.remove("is-tekst-uit"), inMs),
        );
      }
      tekstTimers.push(window.setTimeout(wisselBeeld, tekstVoorloopMs));
    };

    const wisselMs = leesMs("--hero-wissel-ms", 4000);
    /** @type {number | undefined} */
    let id = window.setInterval(stap, wisselMs);
    const stopWissel = () => {
      window.clearInterval(id);
      id = undefined;
    };
    ACTIEF.set(el, () => {
      stopWissel();
      stopTekstTimers();
    });

    // Pauzeknop (WCAG 2.2.2): wissel stoppen en hervatten. Een lopende tekstfade maakt
    // pauze bewust áf (anders blijft het paneel onzichtbaar); daarna beweegt er niets meer.
    // Afspelen = meteen een nieuwe wissel, met dezelfde tekstfade. De zichtbare tekst wisselt
    // ("Beelden pauzeren" ↔ "Beelden afspelen"), net als de voorleesknop: geen aria-pressed.
    const knop = el.querySelector("[data-hero-pauze]");
    if (knop instanceof HTMLButtonElement) {
      const zetKnop = (pauze) => {
        knop.toggleAttribute("data-pauze", pauze);
        for (const s of knop.querySelectorAll("[data-hero-pauze-als]")) {
          if (s instanceof HTMLElement) s.hidden = s.dataset.heroPauzeAls !== (pauze ? "pauze" : "loopt");
        }
      };
      zetKnop(false);
      knop.hidden = false;
      knop.addEventListener("click", () => {
        if (id === undefined) {
          stap();
          id = window.setInterval(stap, wisselMs);
          zetKnop(false);
        } else {
          stopWissel();
          zetKnop(true);
        }
      });
    }
  }
}
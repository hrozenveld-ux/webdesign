/* ============================================================
 * module:    hero
 * doel:      podium-hero — wisselende achtergrondbeelden (crossfade) + pauzeknop [data-hero-pauze]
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

    if (beelden.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      ACTIEF.set(el, () => {});
      continue;
    }

    let idx = 0;
    let boven = laagA;
    let onder = laagB;

    const leesMs = (naam, fallback) => {
      const v = parseFloat(getComputedStyle(el).getPropertyValue(naam));
      return Number.isFinite(v) && v > 0 ? v : fallback;
    };

    const stap = () => {
      idx = (idx + 1) % beelden.length;
      zetPaneel(idx);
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

    const wisselMs = leesMs("--hero-wissel-ms", 4000);
    /** @type {number | undefined} */
    let id = window.setInterval(stap, wisselMs);
    const stopWissel = () => {
      window.clearInterval(id);
      id = undefined;
    };
    ACTIEF.set(el, stopWissel);

    // Pauzeknop (WCAG 2.2.2): wissel stoppen en hervatten. De zichtbare tekst wisselt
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
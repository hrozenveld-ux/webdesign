/* ============================================================
 * module:    menubalk
 * doel:      menubalk--1: hamburger (portrait) + INFO-submenu
 * exports:   initMenubalk
 * gebruikt:  kern/dom.js
 * INDEX
 *   init   [f1]
 * ============================================================ */

import { qa } from "./kern/dom.js";

export function initMenubalk(root = document) {
  qa(".menubalk--1", root).forEach((balk) => {
    const ham = balk.querySelector(".menubalk__hamburger");
    const paneel = balk.querySelector(".menubalk__paneel");
    const infoMob = balk.querySelector(".menubalk__knop--info-mob");
    const subMob = balk.querySelector(".menubalk__sub-mob");

    if (ham && paneel) {
      ham.addEventListener("click", () => {
        const open = ham.getAttribute("aria-expanded") === "true";
        ham.setAttribute("aria-expanded", open ? "false" : "true");
        paneel.hidden = open;
        balk.classList.toggle("menubalk--open", !open);
      });
    }

    // Desktop-submenu's openen met CSS (hover/focus-within). Toegankelijkheid:
    // aria-expanded volgt de echte toestand (WCAG 4.1.2) en Esc sluit het submenu (WCAG 1.4.13).
    for (const groep of balk.querySelectorAll(".menubalk__groep--has-sub, .menubalk__groep--info")) {
      const knop = groep.querySelector(":scope > .menubalk__knop");
      const sub = groep.querySelector(":scope > .menubalk__sub");
      if (!knop || !sub) continue;
      const isKnop = knop instanceof HTMLButtonElement;
      const zet = () => {
        if (!isKnop) return;
        const open = getComputedStyle(sub).display !== "none" && getComputedStyle(sub).visibility !== "hidden";
        knop.setAttribute("aria-expanded", open ? "true" : "false");
      };
      if (isKnop) knop.setAttribute("aria-expanded", "false");
      const heropen = () => {
        groep.classList.remove("menubalk__groep--gesloten");
        requestAnimationFrame(zet);
      };
      groep.addEventListener("mouseenter", heropen);
      groep.addEventListener("focusin", (e) => {
        if (e.target === knop && groep.classList.contains("menubalk__groep--gesloten")) return;
        heropen();
      });
      groep.addEventListener("mouseleave", () => requestAnimationFrame(zet));
      groep.addEventListener("focusout", (e) => {
        if (groep.contains(/** @type {Node} */ (e.relatedTarget))) return;
        groep.classList.remove("menubalk__groep--gesloten");
        requestAnimationFrame(zet);
      });
      if (isKnop) {
        knop.addEventListener("click", heropen); // na Esc weer openen met Enter/klik
      }
      groep.addEventListener("keydown", (e) => {
        if (e.key !== "Escape" || groep.classList.contains("menubalk__groep--gesloten")) return;
        groep.classList.add("menubalk__groep--gesloten");
        knop.focus();
        requestAnimationFrame(zet);
      });
    }

    if (infoMob && subMob) {
      infoMob.addEventListener("click", () => {
        const open = infoMob.getAttribute("aria-expanded") === "true";
        infoMob.setAttribute("aria-expanded", open ? "false" : "true");
        subMob.hidden = open;
      });
    }
  });
}
/* ============================================================
 * module:    gallery/gallery
 * doel:      één of meer tegelwanden tekenen en kiezen
 * exports:   TEGELS, TEGELS_BEELD, initGallery
 * gebruikt:  kern/dom.js
 * INDEX
 *   initGallery  [f1]
 *     [f1.1] hoogte-token → data-hoogte
 *     [f1.2] tegels tekenen
 *     [f1.3] kiezen
 *     [f1.4] klik / openen
 *     [f1.5] toetsen
 * ============================================================ */

import { maak } from "../kern/dom.js";

export const TEGELS = [
  { id: "01", naam: "Haven", hue: 210 },
  { id: "02", naam: "Duin", hue: 32 },
  { id: "03", naam: "Bos", hue: 142 },
  { id: "04", naam: "Stad", hue: 262 },
  { id: "05", naam: "Meer", hue: 198 },
  { id: "06", naam: "Heide", hue: 18 },
  { id: "07", naam: "Kade", hue: 228 },
  { id: "08", naam: "Brug", hue: 348 }
];

export const TEGELS_BEELD = [
  { id: "b1", naam: "Kust", beeld: "../gallery/img/img-05.jpg" },
  { id: "b2", naam: "Pad", beeld: "../gallery/img/img-06.jpg" },
  { id: "b3", naam: "Hero", beeld: "../gallery/img/hero.jpg" },
  { id: "b4", naam: "Portret", beeld: "../gallery/img/people-1.jpg" },
  { id: "b5", naam: "Atelier", beeld: "../gallery/img/about.jpg" },
  { id: "b6", naam: "Groep", beeld: "../gallery/img/people-2.jpg" },
  { id: "b7", naam: "Rots", beeld: "../gallery/img/img-07.jpg" },
  { id: "b8", naam: "Licht", beeld: "../gallery/img/img-08.jpg" },
  { id: "b9", naam: "Brug", beeld: "../gallery/img/img-09.jpg" }
];

export function initGallery(bak, { tegels = TEGELS, onKies, onOpen } = {}) {
  // [f1.1]
  const root = getComputedStyle(document.documentElement);
  if (!bak.dataset.hoogte) {
    const h = root.getPropertyValue("--gallery-hoogte").trim();
    if (h === "beeld" || h === "verhouding") bak.dataset.hoogte = h;
  }
  const toonInfo = bak.dataset.info === "onder" || bak.dataset.info === "over";

  // [f1.2]
  // Toegankelijke naam (WCAG 2.5.3 / 4.1.2): de knop heet naar zijn zichtbare tekst. Tussen de
  // stukken staat een spatie, anders plakt de schermlezer "€ 27,50Dahliaboeket…" aan elkaar.
  bak.replaceChildren();
  const metSpaties = (stukken) => stukken.flatMap((st, i) => (i ? [" ", st] : [st]));
  const knoppen = tegels.map((t) => {
    const partner = t.soort === "partner";
    let delen;
    if (partner) {
      const img = t.beeld ? maak("img", { src: t.beeld, alt: "" }) : null;
      const laag = maak(
        "div",
        { class: "partner-tegel__laag" },
        ...metSpaties([
          maak("span", { class: "partner-tegel__naam" }, maak("span", { class: "partner-tegel__fit" }, t.naam)),
          maak("span", { class: "partner-tegel__regel" }, t.regel || ""),
          maak("span", { class: "sr-tekst" }, t.url ? "(partner, opent in een nieuw venster)" : "(partner)")
        ])
      );
      delen = [maak("div", { class: "partner-tegel" }, ...(img ? [img, laag] : [laag]))];
    } else {
      // Met zichtbare info is de foto versiering (alt=""): de naam staat er al als tekst.
      const img = t.beeld ? maak("img", { src: t.beeld, alt: toonInfo ? "" : t.naam }) : null;
      delen = img ? [img] : [];
      if (toonInfo) {
        const stukken = [];
        if (t.prijs) stukken.push(maak("span", { class: "gallery__prijs" }, t.prijs));
        stukken.push(maak("span", { class: "gallery__naam" }, t.naam));
        if (t.regel) stukken.push(maak("span", { class: "gallery__regel" }, t.regel));
        delen.push(maak("div", { class: "gallery__info" }, ...metSpaties(stukken)));
      }
    }
    return maak(
      "button",
      {
        type: "button",
        class: "gallery__tegel" + (partner ? " gallery__tegel--partner" : ""),
        "data-id": t.id,
        "data-soort": t.soort || "product",
        "data-thema": partner && t.thema ? t.thema : false,
        "aria-pressed": "false",
        style: `--tegel-h: ${t.hue ?? 210}`
      },
      ...delen
    );
  });
  bak.append(...knoppen);

  let actief = 0;

  // [f1.3]
  function kies(i, focus = true) {
    actief = (i + knoppen.length) % knoppen.length;
    knoppen.forEach((knop, n) => {
      knop.classList.toggle("is-actief", n === actief);
      knop.setAttribute("aria-pressed", n === actief ? "true" : "false");
    });
    if (focus) knoppen[actief].focus();
    onKies?.(tegels[actief], actief);
  }

  // [f1.4]
  knoppen.forEach((knop, i) =>
    knop.addEventListener("click", () => {
      kies(i);
      onOpen?.(tegels[i], i);
    })
  );

  // [f1.5]
  function aantalKolommen() {
    const cs = getComputedStyle(bak);
    const sporen = cs.gridTemplateColumns;
    if (sporen && sporen !== "none") {
      return sporen.split(" ").filter((s) => s && s !== "0px").length;
    }
    const n = Number.parseInt(cs.columnCount, 10);
    if (n > 0) return n;
    const tegel = knoppen[0];
    if (!tegel) return 2;
    const gap = Number.parseFloat(cs.columnGap) || 0;
    return Math.max(1, Math.round(bak.clientWidth / (tegel.getBoundingClientRect().width + gap)));
  }

  bak.addEventListener("keydown", (e) => {
    const kol = aantalKolommen();
    if (e.key === "ArrowRight") { e.preventDefault(); kies(actief + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); kies(actief - 1); }
    else if (e.key === "ArrowDown") { e.preventDefault(); kies(actief + kol); }
    else if (e.key === "ArrowUp") { e.preventDefault(); kies(actief - kol); }
  });

  if (knoppen.length) {
    knoppen[0].classList.add("is-actief");
    knoppen[0].setAttribute("aria-pressed", "true");
  }
  return { kies, knoppen };
}

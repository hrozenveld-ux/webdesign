/* ============================================================
 * module:    cam
 * doel:      gelaagde logobalk + navbalk — klonen sjabloon + scroll
 * exports:   initCam, stopCam, mountCamSjabloon, menuGlasLinkHtml
 * gebruikt:  .sectie, #cam-sjabloon (of #gelaagd-sjabloon)
 * ============================================================ */

/** @type {WeakMap<Document, { scrollEl: EventTarget; scroll: () => void; resize: () => void }>} */
const ACTIEF = new WeakMap();

function sjabloonVan(doc) {
  return doc.getElementById("cam-sjabloon") ?? doc.getElementById("gelaagd-sjabloon");
}

/** Scroll-container: preview-cel, anders podium-vulling. */
function scrollWortel(doc) {
  const eerste = doc.querySelector(".sectie");
  if (!eerste) return null;
  const preview = eerste.closest("#voorbeeld-inhoud");
  if (preview) return preview;
  return eerste.closest(".podium__vulling");
}

function sectiesInHost(doc) {
  const wortel = scrollWortel(doc);
  if (wortel) return [...wortel.querySelectorAll(":scope > .sectie")];
  return [...doc.querySelectorAll(".sectie")];
}

function scrollVat(wortel) {
  return wortel ? wortel.scrollTop : scrollY;
}

function stageRand(wortel) {
  if (wortel) {
    const r = wortel.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom };
  }
  return { top: 0, bottom: innerHeight };
}

import { catMenuGlasLinkHtml as menuGlasLinkHtml } from "./cat-glyphs.js?v=25";

export { catMenuGlasLinkHtml as menuGlasLinkHtml } from "./cat-glyphs.js?v=25";

/**
 * @param {Document} doc
 * @param {{ menuLabels?: string[], rowIds?: string[], nav?: 'tekst' | 'glas' }} [opts]
 */
function catRenderFromDoc(doc) {
  const fromOpts = doc.documentElement?.dataset?.catRender;
  if (fromOpts === "svg" || fromOpts === "css") return fromOpts;
  const v = getComputedStyle(doc.documentElement).getPropertyValue("--cat-render").trim();
  return v === "svg" ? "svg" : "css";
}

function labelsUitSjabloon(tpl) {
  const raw = String(tpl?.dataset?.menuLabels ?? "");
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function mountCamSjabloon(doc = document, opts = {}) {
  const tpl = sjabloonVan(doc);
  if (!tpl?.content) {
    console.warn("CAM: geen #cam-sjabloon in de pagina — menubalk niet gemount.");
    return;
  }
  const fromTpl = labelsUitSjabloon(tpl);
  const labels = opts.menuLabels ?? (fromTpl.length ? fromTpl : ["Home", "Gids", "Acties", "Contact"]);
  const rowIds = opts.rowIds ?? labels.map((_, i) => `s${i + 1}`);
  const nav = opts.nav ?? "tekst";
  const catRender = opts.catRender ?? catRenderFromDoc(doc);
  const ulTpl = tpl.content.querySelector(".navbalk ul");
  const vastNav = ulTpl?.getAttribute("data-slot") === "html" && ulTpl.innerHTML.trim() !== "";

  const host = sjabloonVan(doc)?.parentElement;
  const secties = host
    ? [...host.querySelectorAll(":scope > .sectie")]
    : sectiesInHost(doc);
  const navIds = secties.map((s) => s.id).filter(Boolean);
  const navLabels = navIds.map((id, i) => {
    const j = rowIds.indexOf(id);
    return j >= 0 ? labels[j] : labels[i] ?? id;
  });
  const navCount = Math.max(1, navIds.length);

  secties.forEach((s) => {
    const frag = tpl.content.cloneNode(true);
    const ul = frag.querySelector(".navbalk ul");
    if (ul && navIds.length && !vastNav) {
      if (nav === "glas") {
        ul.innerHTML = navLabels
          .map((lab, i) =>
            menuGlasLinkHtml(lab, i, `#${navIds[i]}`, navCount, {
              render: catRender,
              uppercase: true,
            }),
          )
          .join("\n");
      } else {
        ul.innerHTML = navLabels
          .map((lab, i) => {
            const esc = lab.replace(/&/g, "&amp;").replace(/</g, "&lt;");
            return `<li><a href="#${navIds[i]}" class="rijz rijz--tekst" style="--i: ${i}">${esc}</a></li>`;
          })
          .join("\n");
      }
    }
    s.prepend(frag);
  });
}

/**
 * @param {Document} doc
 * @param {{ autoRevealFirst?: boolean, sjabloonSelector?: string }} [opts]
 */
export function initCam(doc = document, opts = {}) {
  stopCam(doc);
  const { autoRevealFirst = false } = opts;

  const sjabloon = sjabloonVan(doc);
  const lijst = sectiesInHost(doc);
  if (sjabloon && !lijst.some((s) => s.querySelector(".logobalk"))) {
    lijst.forEach((s) => s.prepend(sjabloon.content.cloneNode(true)));
  }
  if (!lijst.length) {
    console.warn("CAM: geen .sectie gevonden — initCam stopt.");
    return;
  }

  const wortel = scrollWortel(doc);
  const scrollEl = wortel ?? doc.defaultView;

  let eersteKeer = true;
  let vorigeY = scrollVat(wortel);
  let richting = "omlaag";

  const fadeMs =
    (parseFloat(getComputedStyle(doc.documentElement).getPropertyValue("--duur-fade")) || 0.6) *
      1000 +
    100;

  const balkenVan = (sectie) => ({
    logo: sectie.querySelector(".logobalk"),
    nav: sectie.querySelector(".navbalk"),
  });

  const zetOp = (sectie, direct) => {
    const { logo, nav } = balkenVan(sectie);
    if (!logo || logo.classList.contains("is-up")) return;
    [logo, nav].forEach((b) => {
      if (!b) return;
      if (direct) {
        b.classList.add("fade");
        clearTimeout(b._t);
        b._t = setTimeout(() => b.classList.remove("fade"), fadeMs);
      }
      b.classList.add("is-up");
      b.inert = false;
    });
  };

  const zetNeer = (sectie) => {
    const { logo, nav } = balkenVan(sectie);
    if (!logo?.classList.contains("is-up")) return;
    [logo, nav].forEach((b) => {
      if (!b) return;
      clearTimeout(b._t);
      b.classList.add("direct");
      b.classList.remove("is-up", "fade");
      b.inert = true;
      void b.offsetWidth;
      b.classList.remove("direct");
    });
  };

  const bezet = (behalve) =>
    lijst.some((s) => {
      if (s === behalve) return false;
      return s.querySelector(".logobalk")?.classList.contains("is-up");
    });

  const bijwerken = () => {
    const stage = stageRand(wortel);
    const y = scrollVat(wortel);
    if (y > vorigeY) richting = "omlaag";
    else if (y < vorigeY) richting = "omhoog";
    vorigeY = y;

    const metingen = lijst.map((s) => ({ sectie: s, r: s.getBoundingClientRect() }));
    const inBeeld = (r) => r.bottom > stage.top && r.top < stage.bottom;

    metingen.forEach(({ sectie, r }, i) => {
      if (!inBeeld(r)) {
        zetNeer(sectie);
        return;
      }
      if (richting === "omhoog" && r.top > stage.top + 2 && i > 0) zetNeer(sectie);
    });

    metingen.forEach(({ sectie, r }) => {
      const logo = sectie.querySelector(".logobalk");
      if (!inBeeld(r) || logo?.classList.contains("is-up")) return;

      const zichtHoogte = Math.min(r.bottom, stage.bottom) - Math.max(r.top, stage.top);
      const stageH = stage.bottom - stage.top;
      const volledig = zichtHoogte >= Math.min(r.height, stageH) * 0.98;

      if (richting === "omlaag") {
        if (volledig && !bezet(sectie)) {
          zetOp(sectie, false);
          if (eersteKeer) {
            eersteKeer = false;
            doc.documentElement.style.setProperty("--start", "0s");
            setTimeout(() => doc.documentElement.style.setProperty("--start", "0s"), 100);
          }
        }
      } else if (volledig || r.top < -2) {
        if (!bezet(sectie)) zetOp(sectie, true);
      }
    });
  };

  let gepland = false;
  const plan = () => {
    if (gepland) return;
    gepland = true;
    requestAnimationFrame(() => {
      gepland = false;
      bijwerken();
    });
  };

  scrollEl?.addEventListener("scroll", plan, { passive: true });
  doc.defaultView?.addEventListener("resize", plan);
  bijwerken();

  const heroKop = lijst[0]?.classList.contains("sectie--hero-kop");
  if (autoRevealFirst && lijst[0]) {
    zetOp(lijst[0], false);
    eersteKeer = false;
    doc.documentElement.style.setProperty("--start", "0s");
  } else if (heroKop && lijst[0]) {
    zetOp(lijst[0], true);
    eersteKeer = false;
    doc.documentElement.style.setProperty("--start", "0s");
  }

  ACTIEF.set(doc, { scrollEl, scroll: plan, resize: plan });
}

/** @param {Document} [doc] */
export function stopCam(doc = document) {
  const h = ACTIEF.get(doc);
  if (!h) return;
  h.scrollEl?.removeEventListener("scroll", h.scroll);
  doc.defaultView?.removeEventListener("resize", h.resize);
  ACTIEF.delete(doc);
}
/* ============================================================
 * module:    menubalk-sectie
 * doel:      sticky menu per sectie; logo + nav; rijzen op scroll
 * exports:   initMenubalkSectie, stopMenubalkSectie
 * gebruikt:  —
 * INDEX
 *   initMenubalkSectie   [f1]
 *   stopMenubalkSectie   [f2]
 *   wisPlak            [f3]
 *   syncPlak           [f4]
 * ============================================================ */

/** @type {WeakMap<Document, { scrollEl: EventTarget; scroll: () => void; resize: () => void }>} */
const ACTIEF = new WeakMap();

function scrollWortel(doc) {
  const vulling = doc.querySelector(".podium__vulling");
  if (vulling?.querySelector(".sectie--menu")) return vulling;
  if (vulling && vulling.scrollHeight > vulling.clientHeight + 2) return vulling;
  return null;
}

function scrollVat(wortel) {
  return wortel ? wortel.scrollTop : window.scrollY;
}

function stageRand(wortel) {
  if (wortel) {
    const r = wortel.getBoundingClientRect();
    return { top: r.top, left: r.left, width: r.width, bottom: r.bottom };
  }
  return {
    top: 0,
    left: 0,
    width: document.documentElement.clientWidth,
    bottom: window.innerHeight,
  };
}

function sectieInStage(sr, stage) {
  return sr.bottom > stage.top && sr.top < stage.bottom;
}

/**
 * @param {HTMLElement} menu
 * @param {HTMLElement | null} sectie
 */
function wisPlak(menu, sectie) {
  menu.classList.remove("menubalk-sectie--geplakt", "menubalk-sectie--staart");
  menu.style.cssText = "";
  sectie?.querySelector(".menubalk-sectie__spacer")?.remove();
}

/**
 * @param {HTMLElement} sectie
 * @param {HTMLElement} menu
 * @param {HTMLElement | null} wortel
 */
function syncPlak(sectie, menu, wortel) {
  if (!menu.classList.contains("is-up")) {
    wisPlak(menu, sectie);
    return;
  }

  const mh = menu.offsetHeight;
  if (mh < 1) return;

  const sr = sectie.getBoundingClientRect();
  const stage = stageRand(wortel);
  const pinBodem = stage.top + mh;

  const scrollInSectie = wortel ? wortel.scrollTop - sectie.offsetTop : window.scrollY;

  if (scrollInSectie <= 2) {
    wisPlak(menu, sectie);
    return;
  }

  let sp = sectie.querySelector(".menubalk-sectie__spacer");
  if (!sp) {
    sp = document.createElement("div");
    sp.className = "menubalk-sectie__spacer";
    sp.setAttribute("aria-hidden", "true");
    menu.insertAdjacentElement("afterend", sp);
  }
  sp.style.height = `${mh}px`;

  if (sr.bottom <= pinBodem + 0.5) {
    menu.classList.remove("menubalk-sectie--geplakt");
    menu.classList.add("menubalk-sectie--staart");
    menu.style.position = "absolute";
    menu.style.top = "auto";
    menu.style.bottom = "0";
    menu.style.left = "0";
    menu.style.right = "0";
    menu.style.width = "";
    menu.style.zIndex = "10";
    return;
  }

  menu.classList.remove("menubalk-sectie--staart");
  menu.classList.add("menubalk-sectie--geplakt");
  menu.style.position = "fixed";
  menu.style.top = `${stage.top}px`;
  menu.style.left = `${stage.left}px`;
  menu.style.width = `${stage.width}px`;
  menu.style.right = "";
  menu.style.bottom = "";
  menu.style.zIndex = "10";
}

/**
 * @param {Document | Element} [scope]
 */
export function stopMenubalkSectie(scope = document) {
  const doc = scope instanceof Document ? scope : scope.ownerDocument ?? document;
  const staat = ACTIEF.get(doc);
  if (!staat) return;
  staat.scrollEl.removeEventListener("scroll", staat.scroll);
  window.removeEventListener("resize", staat.resize);
  ACTIEF.delete(doc);
  doc.querySelectorAll(".menubalk-sectie").forEach((menu) => {
    wisPlak(menu, menu.closest(".sectie--menu"));
  });
}

/**
 * @param {Document | Element} [scope]
 */
export function initMenubalkSectie(scope = document) {
  const doc = scope instanceof Document ? scope : scope.ownerDocument ?? document;
  const sjabloon = doc.getElementById("menu-sjabloon");
  const secties = doc.querySelectorAll(".sectie--menu");
  if (!sjabloon || !secties.length) {
    stopMenubalkSectie(doc);
    return;
  }

  stopMenubalkSectie(doc);

  secties.forEach((s) => {
    if (!s.querySelector(".menubalk-sectie")) {
      s.prepend(sjabloon.content.cloneNode(true));
    }
  });

  const lijst = [...secties];
  const wortel = scrollWortel(doc);
  const scrollEl = wortel ?? window;
  const tokenHost = doc.documentElement;

  let eersteKeer = true;
  let vorigeY = scrollVat(wortel);
  let richting = "omlaag";

  const fadeMs =
    (parseFloat(getComputedStyle(tokenHost).getPropertyValue("--menubalk-sectie-duur-fade")) || 1.2) * 1000 + 100;

  const zetOp = (menu, direct) => {
    if (menu.classList.contains("is-up")) return;
    if (direct) {
      menu.classList.add("fade");
      clearTimeout(menu._t);
      menu._t = setTimeout(() => menu.classList.remove("fade"), fadeMs);
    }
    menu.classList.add("is-up");
    menu.inert = false;
  };

  const zetNeer = (menu) => {
    if (!menu.classList.contains("is-up")) return;
    clearTimeout(menu._t);
    menu.classList.add("direct");
    menu.classList.remove("is-up", "fade");
    menu.inert = true;
    wisPlak(menu, menu.closest(".sectie--menu"));
    void menu.offsetWidth;
    menu.classList.remove("direct");
  };

  const bezet = (behalve) =>
    lijst.some((s) => {
      const m = s.querySelector(".menubalk-sectie");
      return m !== behalve && m?.classList.contains("is-up");
    });

  const bijwerken = () => {
    const stage = stageRand(wortel);
    const y = scrollVat(wortel);
    if (y > vorigeY) richting = "omlaag";
    else if (y < vorigeY) richting = "omhoog";
    vorigeY = y;

    const metingen = lijst.map((s) => ({
      sectie: s,
      menu: s.querySelector(".menubalk-sectie"),
      r: s.getBoundingClientRect(),
    }));

    metingen.forEach(({ menu, r }, i) => {
      if (!menu) return;
      if (!sectieInStage(r, stage)) {
        zetNeer(menu);
        return;
      }
      if (richting === "omhoog" && r.top > stage.top + 2 && i > 0) zetNeer(menu);
    });

    metingen.forEach(({ menu, r }) => {
      if (!menu || !sectieInStage(r, stage) || menu.classList.contains("is-up")) return;

      const zichtHoogte = Math.min(r.bottom, stage.bottom) - Math.max(r.top, stage.top);
      const sectieHoogte = r.height;
      const volledig = zichtHoogte >= Math.min(sectieHoogte, stage.bottom - stage.top) * 0.98;

      if (richting === "omlaag") {
        if (volledig && !bezet(menu)) {
          zetOp(menu, false);
          if (eersteKeer) {
            eersteKeer = false;
            setTimeout(() => tokenHost.style.setProperty("--menubalk-sectie-start", "0s"), 100);
          }
        }
      } else if (volledig || r.top < stage.top - 2) {
        if (!bezet(menu)) zetOp(menu, true);
      }
    });

    lijst.forEach((sectie) => {
      const menu = sectie.querySelector(".menubalk-sectie");
      if (menu) syncPlak(sectie, menu, wortel);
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

  const opResize = () => plan();
  scrollEl.addEventListener("scroll", plan, { passive: true });
  window.addEventListener("resize", opResize);
  ACTIEF.set(doc, { scrollEl, scroll: plan, resize: opResize });
  bijwerken();

  doc.querySelectorAll('.menubalk-sectie a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href")?.slice(1);
      if (!id) return;
      const doel = doc.getElementById(id);
      if (!doel) return;
      e.preventDefault();
      if (wortel) {
        const vr = wortel.getBoundingClientRect();
        const dr = doel.getBoundingClientRect();
        wortel.scrollTo({ top: wortel.scrollTop + (dr.top - vr.top), behavior: "smooth" });
      } else {
        doel.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });
}
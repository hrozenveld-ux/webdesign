/* ============================================================
 * module:    parallax
 * doel:      langzamere achtergrondlaag op scroll in .podium__vulling
 * exports:   initParallax, stopParallax
 * gebruikt:  —
 * INDEX
 *   initParallax  [f1]
 *   stopParallax  [f2]
 * ============================================================ */

/** @type {WeakMap<Element, { scroll: () => void; resize: ResizeObserver }>} */
const ACTIEF = new WeakMap();

function leesSnelheid(podium) {
  const raw = getComputedStyle(podium).getPropertyValue("--parallax-snelheid").trim();
  const n = parseFloat(raw);
  return Number.isFinite(n) ? n : 0.42;
}

function syncBeeld(podium, bg) {
  const beeld = podium.dataset.parallaxBeeld?.trim();
  if (beeld) bg.style.backgroundImage = `url("${beeld}")`;
  else bg.style.removeProperty("background-image");
}

function syncHoogte(vulling, bg) {
  const extra = Math.max(vulling.scrollHeight - vulling.clientHeight, 0) * 0.55 + vulling.clientHeight * 0.15;
  bg.style.height = `${vulling.clientHeight + extra}px`;
}

function werk(vulling, podium, bg) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    bg.style.transform = "";
    return;
  }
  const y = vulling.scrollTop * leesSnelheid(podium);
  bg.style.transform = `translate3d(0, ${y}px, 0)`;
}

/**
 * @param {Document | Element} [scope]
 */
export function stopParallax(scope = document) {
  const vulling =
    scope.querySelector?.(".podium__vulling") ?? document.querySelector(".podium__vulling");
  if (!vulling) return;
  const staat = ACTIEF.get(vulling);
  if (!staat) return;
  vulling.removeEventListener("scroll", staat.scroll);
  staat.resize.disconnect();
  ACTIEF.delete(vulling);
  const bg = vulling.querySelector(".podium__parallax-bg");
  if (bg) bg.remove();
}

/**
 * @param {Document | Element} [scope]
 */
export function initParallax(scope = document) {
  const doc = scope instanceof Document ? scope : scope.ownerDocument ?? document;
  const podium = doc.querySelector(".podium--parallax");
  const vulling = doc.querySelector(".podium__vulling");
  if (!podium || !vulling) {
    stopParallax(scope);
    return;
  }

  stopParallax(scope);

  let bg = vulling.querySelector(".podium__parallax-bg");
  if (!bg) {
    bg = document.createElement("div");
    bg.className = "podium__parallax-bg";
    bg.setAttribute("aria-hidden", "true");
    vulling.insertBefore(bg, vulling.firstChild);
  }
  syncBeeld(podium, bg);

  const teken = () => {
    syncHoogte(vulling, bg);
    werk(vulling, podium, bg);
  };

  let tick = false;
  const onScroll = () => {
    if (tick) return;
    tick = true;
    requestAnimationFrame(() => {
      tick = false;
      werk(vulling, podium, bg);
    });
  };

  const resize = new ResizeObserver(teken);
  resize.observe(vulling);
  for (const kind of vulling.children) {
    if (kind !== bg) resize.observe(kind);
  }

  vulling.addEventListener("scroll", onScroll, { passive: true });
  ACTIEF.set(vulling, { scroll: onScroll, resize });
  teken();
}
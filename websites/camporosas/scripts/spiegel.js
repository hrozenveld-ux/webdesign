/* ============================================================
 * module:    spiegel
 * doel:      letterbox-randen spiegelen stage-inhoud (fade)
 * exports:   initSpiegel, stopSpiegel, refreshSpiegel
 * gebruikt:  —
 * INDEX
 *   initSpiegel     [f1]
 *   stopSpiegel     [f2]
 *   refreshSpiegel  [f3]
 * ============================================================ */

/** @type {WeakMap<Element, {
 *   scroll: () => void;
 *   resize: ResizeObserver;
 *   mutatie: MutationObserver;
 *   cellen: HTMLElement[];
 * }>} */
const ACTIEF = new WeakMap();

const KANTEN = /** @type {const} */ (["links", "rechts", "boven", "onder"]);
const MIN_PX = 2;
let refreshBezig = false;

/**
 * @param {Element} podium
 * @returns {{ vulling: HTMLElement; cellen: Record<typeof KANTEN[number], HTMLElement> } | null}
 */
function leesStructuur(podium) {
  const kinderen = [...podium.children];
  if (kinderen.length < 3) return null;
  const links = /** @type {HTMLElement} */ (kinderen[0]);
  const midden = kinderen[1];
  const rechts = /** @type {HTMLElement} */ (kinderen[kinderen.length - 1]);
  if (!midden?.classList.contains("podium__midden")) return null;
  const rijen = [...midden.children];
  if (rijen.length < 3) return null;
  const boven = /** @type {HTMLElement} */ (rijen[0]);
  const vulling = /** @type {HTMLElement} */ (rijen[1]);
  const onder = /** @type {HTMLElement} */ (rijen[rijen.length - 1]);
  if (!vulling?.classList.contains("podium__vulling")) return null;
  return {
    vulling,
    cellen: { links, rechts, boven, onder },
  };
}

/** @param {HTMLElement} cel @param {typeof KANTEN[number]} kant */
function markeerCel(cel, kant) {
  cel.classList.add("podium__spiegel", `podium__spiegel--${kant}`);
  cel.setAttribute("aria-hidden", "true");
  cel.setAttribute("inert", "");
}

/** @param {HTMLElement} bron */
function maakKopie(bron) {
  const kopie = /** @type {HTMLElement} */ (bron.cloneNode(true));
  kopie.classList.remove("podium__vulling");
  kopie.classList.add("podium__spiegel-kopie");
  kopie.removeAttribute("id");

  for (const el of kopie.querySelectorAll("*")) {
    el.removeAttribute("id");
    for (const attr of [...el.attributes]) {
      if (attr.name.startsWith("data-")) el.removeAttribute(attr.name);
    }
  }

  for (const el of kopie.querySelectorAll("a, button, input, select, textarea, summary")) {
    el.setAttribute("tabindex", "-1");
    if (el instanceof HTMLAnchorElement) el.removeAttribute("href");
    if ("disabled" in el) /** @type {HTMLButtonElement} */ (el).disabled = true;
  }

  for (const video of kopie.querySelectorAll("video")) {
    video.removeAttribute("autoplay");
    video.preload = "none";
    video.removeAttribute("src");
    video.replaceChildren();
  }

  for (const media of kopie.querySelectorAll("iframe, canvas, object, embed")) {
    const plaatshouder = document.createElement("div");
    plaatshouder.style.width = media.clientWidth ? `${media.clientWidth}px` : "100%";
    plaatshouder.style.height = media.clientHeight ? `${media.clientHeight}px` : "100%";
    plaatshouder.style.background = "var(--vlak-donker)";
    media.replaceWith(plaatshouder);
  }

  return kopie;
}

/**
 * @param {HTMLElement} cel
 * @param {typeof KANTEN[number]} kant
 * @param {HTMLElement} vulling
 * @param {{ herbouw?: boolean }} [opt]
 */
function vulCel(cel, kant, vulling, opt = {}) {
  const herbouw = opt.herbouw !== false;
  markeerCel(cel, kant);
  const box = cel.getBoundingClientRect();
  if (box.width < MIN_PX || box.height < MIN_PX) {
    cel.replaceChildren();
    cel.style.removeProperty("--spiegel-zicht");
    return;
  }

  const zicht = kant === "links" || kant === "rechts" ? box.width : box.height;
  cel.style.setProperty("--spiegel-zicht", `${Math.ceil(zicht)}px`);

  let frame = cel.querySelector(":scope > .podium__spiegel-frame");
  if (!frame) {
    frame = document.createElement("div");
    frame.className = "podium__spiegel-frame";
    cel.append(frame);
  }

  if (herbouw || !frame.querySelector(":scope > .podium__spiegel-kopie")) {
    frame.replaceChildren(maakKopie(vulling));
  }
}

/** @param {HTMLElement} vulling */
function syncScroll(vulling) {
  const top = vulling.scrollTop;
  const left = vulling.scrollLeft;
  const podium = vulling.closest(".podium");
  if (!podium) return;
  for (const kopie of podium.querySelectorAll(".podium__spiegel-kopie")) {
    if (kopie.scrollTop !== top) kopie.scrollTop = top;
    if (kopie.scrollLeft !== left) kopie.scrollLeft = left;
  }
}

/**
 * @param {Document | Element} [scope]
 * @param {{ herbouw?: boolean }} [opt]
 */
function werkSpiegel(scope = document, opt = {}) {
  if (refreshBezig) return;
  const doc = scope instanceof Document ? scope : scope.ownerDocument ?? document;
  const podium =
    (scope instanceof Element && scope.classList?.contains("podium") ? scope : null) ??
    scope.querySelector?.(".podium") ??
    doc.querySelector(".podium");
  if (!podium) return;
  const structuur = leesStructuur(podium);
  if (!structuur || !ACTIEF.has(structuur.vulling)) return;

  refreshBezig = true;
  try {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (const kant of KANTEN) {
        const cel = structuur.cellen[kant];
        markeerCel(cel, kant);
        cel.replaceChildren();
        cel.style.removeProperty("--spiegel-zicht");
      }
      return;
    }

    for (const kant of KANTEN) {
      vulCel(structuur.cellen[kant], kant, structuur.vulling, opt);
    }
    syncScroll(structuur.vulling);
  } finally {
    refreshBezig = false;
  }
}

/**
 * @param {Document | Element} [scope]
 */
export function stopSpiegel(scope = document) {
  // [f2]
  const doc = scope instanceof Document ? scope : scope.ownerDocument ?? document;
  const podium =
    (scope instanceof Element && scope.classList?.contains("podium") ? scope : null) ??
    scope.querySelector?.(".podium") ??
    doc.querySelector(".podium");
  if (!podium) return;
  const structuur = leesStructuur(podium);
  if (!structuur) return;
  const staat = ACTIEF.get(structuur.vulling);
  if (!staat) return;
  structuur.vulling.removeEventListener("scroll", staat.scroll);
  staat.resize.disconnect();
  staat.mutatie.disconnect();
  ACTIEF.delete(structuur.vulling);
  for (const cel of staat.cellen) {
    cel.replaceChildren();
    cel.removeAttribute("aria-hidden");
    cel.removeAttribute("inert");
    cel.style.removeProperty("--spiegel-zicht");
    cel.classList.remove(
      "podium__spiegel",
      "podium__spiegel--links",
      "podium__spiegel--rechts",
      "podium__spiegel--boven",
      "podium__spiegel--onder",
    );
  }
}

/**
 * @param {Document | Element} [scope]
 */
export function refreshSpiegel(scope = document) {
  // [f3]
  werkSpiegel(scope, { herbouw: true });
}

/**
 * @param {Document | Element} [scope]
 */
export function initSpiegel(scope = document) {
  // [f1]
  const doc = scope instanceof Document ? scope : scope.ownerDocument ?? document;
  const podium =
    (scope instanceof Element && scope.classList?.contains("podium") ? scope : null) ??
    scope.querySelector?.(".podium") ??
    doc.querySelector(".podium");
  if (!podium) return;

  const structuur = leesStructuur(podium);
  if (!structuur) return;

  stopSpiegel(podium);

  const { vulling, cellen } = structuur;
  const celLijst = KANTEN.map((kant) => cellen[kant]);

  let tickScroll = false;
  const onScroll = () => {
    if (tickScroll) return;
    tickScroll = true;
    requestAnimationFrame(() => {
      tickScroll = false;
      syncScroll(vulling);
    });
  };

  let tickLayout = false;
  const planLayout = () => {
    if (tickLayout) return;
    tickLayout = true;
    requestAnimationFrame(() => {
      tickLayout = false;
      werkSpiegel(podium, { herbouw: false });
    });
  };

  let mutDebounce = 0;
  const mutatie = new MutationObserver(() => {
    clearTimeout(mutDebounce);
    mutDebounce = window.setTimeout(() => werkSpiegel(podium, { herbouw: true }), 120);
  });
  mutatie.observe(vulling, { childList: true, subtree: true });

  const resize = new ResizeObserver(planLayout);
  resize.observe(podium);
  for (const cel of celLijst) resize.observe(cel);

  vulling.addEventListener("scroll", onScroll, { passive: true });
  ACTIEF.set(vulling, { scroll: onScroll, resize, mutatie, cellen: celLijst });

  refreshSpiegel(podium);
}

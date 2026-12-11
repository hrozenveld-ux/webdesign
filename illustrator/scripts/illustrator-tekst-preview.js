/* ============================================================
 * module:    illustrator-tekst-preview
 * doel:      live preview #tekst-sjabloon in #illustrator-preview (geen site-inject)
 * exports:   initTekstTemplatePreview
 * ============================================================ */

import { tekstTemplateById, TEKST_PLACEHOLDER, primaireTekstSlots } from "./illustrator-panelen.js";
import { initPanelUi } from "./panel-ui.js";
import {
  applyPreviewPropsToElement,
  findPropsTarget,
  DEFAULT_PREVIEW_PROPS,
} from "./illustrator-preview-props.js";
import { PODIUM_ROW_REF_W, derivePodiumRowMetrics } from "./illustrator-podium-row-refs.js";
import {
  laadPodiumRijInhoud,
  absoluteSiteAssetUrl,
} from "./illustrator-preview-row-content.js";
import {
  prepareRowContentForShadow,
  initRowPreviewRuntime,
} from "./illustrator-preview-row-hydrate.js";
import { ILLUSTRATOR_VOORBEELD_ROW_CSS } from "./illustrator-preview-row-voorbeeld.js";
import { illustratorUrl, siteBase as siteBasePad } from "./illustrator-url.js";
import { getRightPaneMode } from "./illustrator-right-pane.js";
const PREVIEW_SCOPE_CSS = `
.illustrator-preview__canvas {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  min-height: calc(var(--xw) * 80);
  padding: calc(var(--xw) * 8);
  box-sizing: border-box;
  background: transparent;
}
.illustrator-preview__podium-row {
  position: relative;
  width: 100%;
  flex: 0 0 auto;
  box-sizing: border-box;
  border: 1px dashed var(--lijn, #cbd5e1);
  min-height: 0;
  height: auto;
  overflow: hidden;
}
.illustrator-preview__podium-row[data-row-fill="zwart"] {
  border-color: #475569;
}
.illustrator-preview__row-fill {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background: var(--preview-row-fill, #fff);
}
.illustrator-preview__podium-row[data-row-fill="zwart"] .illustrator-preview__row-fill {
  background: #0a0a0a;
}
.illustrator-preview__podium-row[data-row-fill="wit"] .illustrator-preview__row-fill {
  background: #fff;
}
.illustrator-preview__row-content {
  position: relative;
  z-index: 1;
  pointer-events: none;
  width: 100%;
  height: auto;
  box-sizing: border-box;
  overflow: visible;
}
.illustrator-preview__row-scale {
  width: 100%;
  box-sizing: border-box;
}
.illustrator-preview__row-content img,
.illustrator-preview__row-content picture {
  max-width: 100%;
  height: auto;
}
${ILLUSTRATOR_VOORBEELD_ROW_CSS}
.illustrator-inject-slot {
  min-height: calc(var(--xw) * 10);
  margin: calc(var(--xw) * 4) 0;
  border: 1px dashed rgb(148 163 184 / 0.45);
  border-radius: calc(var(--xw) * 2);
  background: rgb(248 250 252 / 0.5);
}
.illustrator-preview__podium-row[data-row-fill="zwart"] .illustrator-inject-slot {
  border-color: rgb(100 116 139 / 0.55);
  background: rgb(15 23 42 / 0.35);
}
.illustrator-preview__snippet {
  position: absolute;
  z-index: 2;
  top: calc(var(--xw) * var(--overlay-top-mil, 0));
  left: calc(var(--xw) * var(--overlay-links-mil, 0));
  box-sizing: border-box;
  background: transparent;
  border: none;
  box-shadow: none;
  padding: 0;
  margin: 0;
  width: auto;
  min-height: 0;
  opacity: 1;
  backdrop-filter: none;
  cursor: grab;
  touch-action: none;
}
.illustrator-preview__snippet--drag {
  cursor: grabbing;
}
.illustrator-preview__props-target {
  box-sizing: border-box;
  width: calc(var(--xw) * var(--preview-w-xw, 0));
  min-width: 0;
  min-height: calc(var(--xw) * var(--preview-h-xw, 0));
  height: calc(var(--xw) * var(--preview-h-xw, 0));
  padding: calc(var(--xw) * var(--preview-pad-xw, 0));
  border-radius: calc(var(--xw) * var(--preview-radius-mil, 8));
  opacity: 1;
  background: var(--preview-bg, #fff);
  border: calc(var(--xw) * var(--preview-border-mil, 0)) solid var(--preview-border-color, #cbd5e1);
  box-shadow: 0 calc(var(--xw) * var(--preview-shadow-xw, 0)) calc(var(--xw) * 8) rgb(15 23 42 / 0.12);
  backdrop-filter: blur(calc(var(--xw) * var(--preview-blur-xw, 0)));
  color: var(--tekst, #1a1a1a);
}
.illustrator-preview__snippet .panel-ui__overlay-tekst.illustrator-preview__props-target {
  max-width: min(calc(var(--xw) * var(--preview-w-xw, 480)), 100%);
}
:host(.illustrator-preview--overlay) .illustrator-preview__snippet {
  top: 0;
  left: 0;
  width: 100%;
  min-height: calc(var(--xw) * var(--preview-h-xw, 0));
  cursor: default;
}
:host(.illustrator-preview--overlay) .panel-ui--overlay {
  min-height: calc(var(--xw) * var(--preview-h-xw, 0));
  height: calc(var(--xw) * var(--preview-h-xw, 0));
}
/* panel-ui defaults na inject — props-sliders mogen tot 0 */
.illustrator-preview__snippet .panel-ui__knop.illustrator-preview__props-target,
.illustrator-preview__snippet .panel-ui__venster.illustrator-preview__props-target,
.illustrator-preview__snippet aside.panel-ui.illustrator-preview__props-target,
.illustrator-preview__snippet .panel-ui--overlay.illustrator-preview__props-target {
  width: calc(var(--xw) * var(--preview-w-xw, 0));
  min-width: 0;
  min-height: calc(var(--xw) * var(--preview-h-xw, 0)) !important;
  height: calc(var(--xw) * var(--preview-h-xw, 0));
  padding: calc(var(--xw) * var(--preview-pad-xw, 0)) !important;
  box-sizing: border-box;
  overflow: hidden;
}
`;

function kopieerSchaalTokens(host) {
  const bron = getComputedStyle(document.documentElement);
  for (const naam of ["--xw", "--yh", "--fh", "--hr", "--tekst", "--tekst-zacht", "--lijn"]) {
    const v = bron.getPropertyValue(naam);
    if (v) host.style.setProperty(naam, v);
  }
}

/** @param {string} html @param {string} templateId */
function htmlVoorPreview(html, templateId) {
  const raw = String(html ?? "").trim();
  if (!raw) return raw;
  const doc = new DOMParser().parseFromString(raw, "text/html");
  for (const el of doc.querySelectorAll(".tekst-div[data-role], [data-role='txt']")) {
    el.textContent = "";
  }
  const primair = primaireTekstSlots(doc, templateId);
  if (templateId === "tekst-modal-shell") {
    const body = doc.querySelector("#tpl-tekst-modal-shell-tekst");
    if (body instanceof HTMLElement) body.textContent = TEKST_PLACEHOLDER;
  } else {
    for (const el of primair) {
      el.textContent = TEKST_PLACEHOLDER;
    }
  }
  if (templateId === "tekst-modal-shell") {
    const venster = doc.querySelector(".panel-ui__venster");
    return venster ? venster.outerHTML : raw;
  }
  if (templateId === "tekst-knop") {
    const knop = doc.querySelector(".panel-ui__knop");
    return knop ? knop.outerHTML : raw;
  }
  if (templateId === "tekst-knoppen-2") {
    const wrap = doc.querySelector(".panel-ui__knopen, [data-tekst-knoppen]");
    return wrap ? wrap.outerHTML : raw;
  }
  if (templateId === "tekst-overlay") {
    const overlay = doc.querySelector(".panel-ui--overlay");
    return overlay ? overlay.outerHTML : raw;
  }
  const inline = doc.querySelector(".panel-ui--inline, aside.panel-ui");
  return inline ? inline.outerHTML : raw;
}

/** @typedef {'wit'|'zwart'} PreviewPaneBg */

/**
 * @param {HTMLElement|null} previewRoot
 * @param {{
 *   getPickerState?: () => { siteId: string, target: { kind: string, id?: string, label: string }|null },
 *   onPositionChange?: (topMil: number, linksMil: number) => void,
 * }} [opts]
 */
export function initTekstTemplatePreview(previewRoot, opts = {}) {
  const getPickerState =
    typeof opts.getPickerState === "function"
      ? opts.getPickerState
      : () => ({ siteId: "", target: null });
  const onPositionChange =
    typeof opts.onPositionChange === "function" ? opts.onPositionChange : () => {};
  if (!previewRoot) {
    console.warn("illustrator-tekst-preview: #illustrator-preview ontbreekt");
    return { ververs: async () => {}, applyProps: () => {}, setPropsActive: () => {} };
  }

  /** @type {PreviewPaneBg} */
  let rowFill = "wit";
  let rowLoadGen = 0;
  let drag = null;

  /** @type {HTMLButtonElement|null} */
  let bgToggle = previewRoot.querySelector("#illustrator-preview-bg-toggle");
  if (!bgToggle) {
    bgToggle = document.createElement("button");
    bgToggle.type = "button";
    bgToggle.id = "illustrator-preview-bg-toggle";
    bgToggle.className = "illustrator-preview__bg-toggle";
    bgToggle.setAttribute("aria-label", "Podiumrij achtergrond: wit of zwart");
    bgToggle.addEventListener("click", () => {
      rowFill = rowFill === "wit" ? "zwart" : "wit";
      syncPodiumRowChrome();
    });
    previewRoot.append(bgToggle);
  }

  const placeholder = previewRoot.querySelector(".illustrator-preview__placeholder");
  const host = document.createElement("div");
  host.className = "illustrator-preview__host";
  host.hidden = true;
  previewRoot.append(host);

  const shadow = host.attachShadow({ mode: "open" });
  const styleEl = document.createElement("style");
  styleEl.textContent = PREVIEW_SCOPE_CSS;
  shadow.append(styleEl);
  const cssMount = document.createElement("div");
  cssMount.setAttribute("data-preview-css", "");
  shadow.append(cssMount);

  const canvas = document.createElement("div");
  canvas.className = "illustrator-preview__canvas";
  const podiumRow = document.createElement("div");
  podiumRow.id = "illustrator-preview-podium-row";
  podiumRow.className = "illustrator-preview__podium-row";
  podiumRow.hidden = true;
  const rowFillEl = document.createElement("div");
  rowFillEl.className = "illustrator-preview__row-fill";
  rowFillEl.setAttribute("aria-hidden", "true");
  const rowContent = document.createElement("div");
  rowContent.className = "illustrator-preview__row-content";
  rowContent.id = "illustrator-preview-row-content";
  const snippet = document.createElement("div");
  snippet.className = "illustrator-preview__snippet";
  podiumRow.append(rowFillEl, rowContent, snippet);
  canvas.append(podiumRow);
  shadow.append(canvas);

  /** @type {Set<string>} */
  const geladenCss = new Set();
  /** @type {import("./illustrator-podium-row-refs.js").PodiumRowMetrics|null} */
  let rowMetrics = null;

  async function injectSiteCss(hrefs, siteBase) {
    for (const href of hrefs) {
      let abs = href;
      if (href.startsWith("http")) abs = href;
      else if (href.startsWith("scripts/") && !href.startsWith("websites/") && !href.startsWith("../")) abs = illustratorUrl(href).href;
      else abs = absoluteSiteAssetUrl(href, siteBase);
      if (geladenCss.has(abs)) continue;
      geladenCss.add(abs);
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = abs;
      shadow.append(link);
    }
  }

  /** @type {import("./illustrator-preview-props.js").PreviewProps} */
  let lastProps = { ...DEFAULT_PREVIEW_PROPS };
  let lastTemplateId = "";
  /** @type {HTMLElement|null} */
  let propsTarget = null;
  let panelTeardown = () => {};

  async function laadRijInhoud() {
    const gen = ++rowLoadGen;
    const { siteId, target } = getPickerState();
    if (!siteId || !target) {
      rowContent.replaceChildren();
      rowMetrics = null;
      return;
    }
    const siteBase = siteBasePad(siteId);
    const payload = await laadPodiumRijInhoud(siteId, target);
    if (gen !== rowLoadGen) return;
    const html = payload?.html ?? "";
    rowMetrics = derivePodiumRowMetrics(target.kind, html);
    const voorbeeldHost = prepareRowContentForShadow({
      shadow,
      rowContent,
      podiumRow,
      siteBase: payload?.siteBase ?? siteBase,
      html,
      metrics: rowMetrics,
    });
    await initRowPreviewRuntime(voorbeeldHost);
    if (payload?.css?.length) await injectSiteCss(payload.css, siteBase);
    else {
      await injectSiteCss(
        [`../websites/${siteId}/scripts/standaard.css`, `../websites/${siteId}/scripts/cam.css`, "scripts/standaard.css"],
        siteBase,
      );
    }
    kopieerSchaalTokens(host);
  }

  function syncPodiumRowChrome() {
    const { siteId, target } = getPickerState();
    const hasRow = Boolean(siteId && target);
    previewRoot.classList.toggle("illustrator-preview--has-row", hasRow);
    previewRoot.style.background = "#fff";

    if (bgToggle) {
      bgToggle.hidden = !hasRow;
      bgToggle.setAttribute("aria-pressed", rowFill === "zwart" ? "true" : "false");
      bgToggle.title = rowFill === "wit" ? "Podiumrij zwart" : "Podiumrij wit";
      bgToggle.dataset.previewBg = rowFill;
      previewRoot.classList.remove("illustrator-preview--bg-wit", "illustrator-preview--bg-zwart");
      previewRoot.classList.add(rowFill === "wit" ? "illustrator-preview--bg-wit" : "illustrator-preview--bg-zwart");
    }

    if (!hasRow || !target) {
      podiumRow.hidden = true;
      rowContent.replaceChildren();
      return;
    }

    podiumRow.hidden = false;
    podiumRow.dataset.rowKind = target.kind;
    podiumRow.dataset.rowFill = rowFill;
    podiumRow.setAttribute("aria-label", `Podiumrij ${target.label}`);
    void laadRijInhoud();
  }

  function clampPos(topMil, linksMil) {
    const refH = rowMetrics?.refHPx ?? 400;
    return {
      topMil: Math.min(Math.max(0, topMil), Math.max(0, refH - lastProps.hXw)),
      linksMil: Math.min(Math.max(0, linksMil), Math.max(0, PODIUM_ROW_REF_W - lastProps.wXw)),
    };
  }

  function syncPropsToTarget() {
    const { topMil, linksMil } = clampPos(lastProps.topMil, lastProps.linksMil);
    snippet.style.setProperty("--overlay-top-mil", String(topMil));
    snippet.style.setProperty("--overlay-links-mil", String(linksMil));

    if (lastTemplateId === "tekst-overlay") {
      const overlay = snippet.querySelector(".panel-ui--overlay");
      if (overlay instanceof HTMLElement) {
        overlay.style.setProperty("--overlay-top-mil", String(topMil));
        overlay.style.setProperty("--overlay-links-mil", String(linksMil));
      }
    }
    if (propsTarget) {
      applyPreviewPropsToElement(propsTarget, { ...lastProps, topMil, linksMil });
    }
  }

  function applyProps(props) {
    lastProps = { ...DEFAULT_PREVIEW_PROPS, ...props };
    syncPropsToTarget();
  }

  snippet.addEventListener("pointerdown", (ev) => {
    if (lastTemplateId === "tekst-overlay" || ev.button !== 0) return;
    drag = {
      pid: ev.pointerId,
      startX: ev.clientX,
      startY: ev.clientY,
      origTop: lastProps.topMil,
      origLinks: lastProps.linksMil,
    };
    snippet.setPointerCapture(ev.pointerId);
    snippet.classList.add("illustrator-preview__snippet--drag");
    ev.preventDefault();
  });

  snippet.addEventListener("pointermove", (ev) => {
    if (!drag || drag.pid !== ev.pointerId) return;
    const rect = podiumRow.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const refH = rowMetrics?.refHPx ?? 400;
    const dLinks = ((ev.clientX - drag.startX) / rect.width) * PODIUM_ROW_REF_W;
    const dTop = ((ev.clientY - drag.startY) / rect.height) * refH;
    const p = clampPos(drag.origTop + dTop, drag.origLinks + dLinks);
    onPositionChange(p.topMil, p.linksMil);
  });

  function endDrag(ev) {
    if (!drag || ev.pointerId !== drag.pid) return;
    snippet.releasePointerCapture(ev.pointerId);
    snippet.classList.remove("illustrator-preview__snippet--drag");
    drag = null;
  }
  snippet.addEventListener("pointerup", endDrag);
  snippet.addEventListener("pointercancel", endDrag);

  async function ververs(templateId) {
    const id = String(templateId ?? "").trim();
    lastTemplateId = id;
    host.classList.toggle("illustrator-preview--overlay", id === "tekst-overlay");

    if (!id) {
      host.hidden = true;
      panelTeardown();
      panelTeardown = () => {};
      propsTarget = null;
      snippet.replaceChildren();
      if (placeholder) placeholder.hidden = false;
      syncPodiumRowChrome();
      return;
    }

    const tpl = tekstTemplateById(id);
    if (!tpl) {
      host.hidden = true;
      if (placeholder) placeholder.hidden = false;
      syncPodiumRowChrome();
      return;
    }

    kopieerSchaalTokens(host);
    snippet.innerHTML = htmlVoorPreview(tpl.html, tpl.id);
    propsTarget = findPropsTarget(snippet, tpl.id);
    syncPropsToTarget();
    syncPodiumRowChrome();

    panelTeardown();
    panelTeardown = tpl.id === "tekst-modal-shell" ? () => {} : initPanelUi(snippet);

    if (placeholder) placeholder.hidden = true;
    host.hidden = false;
  }

  window.addEventListener("illustrator:picker", () => {
    if (getRightPaneMode() !== "tekst") return;
    syncPodiumRowChrome();
  });

  return {
    ververs,
    applyProps,
    setPropsActive() {},
    hasTemplate: () => !host.hidden,
    syncPodiumRow: syncPodiumRowChrome,
  };
}
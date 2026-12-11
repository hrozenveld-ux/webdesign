/* ============================================================
 * module:    illustrator-layout-preview
 * doel:      visuele preview van #sjabloon (layout-template) in shadow DOM
 * exports:   initLayoutPreview → { ververs }
 * ============================================================ */

import { shellEl } from "./illustrator-dom.js";
import { illustratorAssetUrl } from "./illustrator-url.js";
import { sjabloonById } from "./illustrator-sjablonen.js";
import { getRightPaneMode } from "./illustrator-right-pane.js";
import { applyLayoutPropsToHtml, getLayoutProps } from "./illustrator-layout-props.js";

export function initLayoutPreview() {
  const host = shellEl("illustrator-layout-preview");
  if (!host) throw new Error("illustrator-layout-preview: #illustrator-layout-preview ontbreekt");

  const canvas = document.createElement("div");
  canvas.className = "illustrator-layout-preview__canvas";
  const shadow = canvas.attachShadow({ mode: "open" });
  const stage = document.createElement("div");
  stage.className = "illustrator-layout-preview__stage";
  shadow.append(stage);
  host.append(canvas);

  const linkStandaard = document.createElement("link");
  linkStandaard.rel = "stylesheet";
  linkStandaard.href = illustratorAssetUrl("scripts/standaard.css").href;
  shadow.append(linkStandaard);
  const linkLayout = document.createElement("link");
  linkLayout.rel = "stylesheet";
  linkLayout.href = illustratorAssetUrl("scripts/illustrator-layout-preview.css").href;
  shadow.append(linkLayout);

  function kopieerTokens() {
    const bron = getComputedStyle(document.documentElement);
    for (const naam of ["--xw", "--yh", "--fh", "--hr", "--lijn", "--tekst"]) {
      const v = bron.getPropertyValue(naam);
      if (v) canvas.style.setProperty(naam, v);
    }
  }

  function ververs() {
    if (getRightPaneMode() !== "layout") return;
    const { props, sjabloonId } = getLayoutProps();
    const sj = sjabloonById(sjabloonId);
    kopieerTokens();
    if (!sj) {
      stage.replaceChildren();
      return;
    }
    let stageH = props.podiumRijHoogteMil ?? props.stapelHoogteMil ?? 400;
    if (sjabloonId === "menubalk--1") stageH = props.menubalkHoogteMil ?? 40;
    else if (sjabloonId === "geen-footer") stageH = props.footerHoogteMil ?? 100;
    stage.style.setProperty("--layout-podium-rij-h-mil", String(stageH));
    const html = applyLayoutPropsToHtml(sj.html, sjabloonId, props);
    stage.innerHTML = html;
  }

  window.addEventListener("illustrator:right-pane", (ev) => {
    const m = /** @type {CustomEvent} */ (ev).detail?.mode;
    if (m === "layout") ververs();
    else stage.replaceChildren();
  });

  kopieerTokens();
  return { ververs };
}
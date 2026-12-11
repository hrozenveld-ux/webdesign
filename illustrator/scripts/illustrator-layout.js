/* ============================================================
 * module:    illustrator-layout
 * doel:      layout-paneel (data-pane="layout", #sjabloon): sliders + preview koppelen
 * exports:   initLayoutPane
 * ============================================================ */

import { shellEl } from "./illustrator-dom.js";
import { initLayoutProps } from "./illustrator-layout-props.js";
import { initLayoutPreview } from "./illustrator-layout-preview.js";

export function initLayoutPane() {
  /** @type {{ ververs: () => void } | null} */
  let preview = null;
  initLayoutProps(shellEl("illustrator-layout-props"), { onChange: () => preview?.ververs() });
  preview = initLayoutPreview();
}

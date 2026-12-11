/* ============================================================
 * module:    panel-ui
 * doel:      modale shells uit tekst-templates (data-panel-open/close)
 * exports:   initPanelUi
 * ============================================================ */

/**
 * @param {ParentNode} [root]
 * @returns {() => void}
 */
export function initPanelUi(root = document) {
  const scope = /** @type {ParentNode} */ (root);

  /** @param {string} ref */
  function vindModal(ref) {
    if (!ref) return null;
    return (
      scope.querySelector(`[data-panel-modal="${ref}"]`) || document.getElementById(ref)
    );
  }

  /** @param {Event} ev */
  function opOpen(ev) {
    const btn = ev.currentTarget;
    if (!(btn instanceof HTMLElement)) return;
    const ref = btn.getAttribute("data-panel-open") || "";
    const modal = vindModal(ref);
    if (modal instanceof HTMLElement) modal.hidden = false;
  }

  /** @param {Event} ev */
  function opClose(ev) {
    const el = ev.currentTarget;
    if (!(el instanceof HTMLElement)) return;
    const modal = el.closest("[data-panel-modal]");
    if (modal instanceof HTMLElement) modal.hidden = true;
  }

  const opens = scope.querySelectorAll("[data-panel-open]");
  const closes = scope.querySelectorAll("[data-panel-close]");
  opens.forEach((n) => n.addEventListener("click", opOpen));
  closes.forEach((n) => n.addEventListener("click", opClose));

  return () => {
    opens.forEach((n) => n.removeEventListener("click", opOpen));
    closes.forEach((n) => n.removeEventListener("click", opClose));
  };
}
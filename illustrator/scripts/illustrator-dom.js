/* ============================================================
 * module:    illustrator-dom
 * doel:      shell-elementen van illustrator.html — alleen binnen .podium__vulling
 *            (spiegel-kopieën in de letterbox-cellen zijn nooit een doel)
 * exports:   shellEl
 * ============================================================ */

/**
 * @param {string} id — element-id in illustrator.html, zonder #
 * @returns {HTMLElement | null}
 */
export function shellEl(id) {
  return document.querySelector(`.podium__vulling #${CSS.escape(id)}`);
}

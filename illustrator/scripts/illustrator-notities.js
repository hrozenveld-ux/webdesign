/* ============================================================
 * module:    illustrator-notities
 * doel:      notitie-veld links onder de keuzelijsten — per website,
 *            vastgelegd in websites/<site>/notities.txt (via
 *            illustrator-notities.php). Site-wissel: eerst pending
 *            opslag flushen, dan notities van de nieuwe site laden.
 * exports:   initNotities
 * events:    luistert op illustrator:picker (detail.siteId)
 * ============================================================ */

import { illustratorUrl } from "./illustrator-url.js";
import { getPickerState } from "./illustrator-picker.js";

/** Debounce: pas opslaan als de gebruiker even stopt met typen. */
function debounce(fn, ms) {
  let timer = 0;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

export function initNotities() {
  const veld = /** @type {HTMLTextAreaElement | null} */ (
    document.getElementById("illustrator-notities-veld")
  );
  if (!veld) return;

  /** Site waarvan de notities nu in het veld staan ("" = geen site). */
  let getoondeSite = "";
  /** Geplande opslag die nog niet verstuurd is. */
  let pending = null;
  let laadGen = 0;

  /** @param {string} site @param {string} tekst */
  async function bewaar(site, tekst) {
    try {
      await fetch(illustratorUrl("illustrator-notities.php").href, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ site, notities: tekst }),
      });
    } catch {
      /* Server even onbereikbaar: volgende site-wissel of input probeert opnieuw. */
    }
  }

  const bewaarDebounced = debounce(() => {
    if (!getoondeSite || pending === null) return;
    const tekst = pending;
    pending = null;
    void bewaar(getoondeSite, tekst);
  }, 400);

  /** Verstuurt een lopende wijziging direct (vóór site-wissel / afsluiten). */
  function flush() {
    if (getoondeSite && pending !== null) {
      const tekst = pending;
      pending = null;
      void bewaar(getoondeSite, tekst);
    }
  }

  /** @param {string} site */
  async function laadVoor(site) {
    const gen = ++laadGen;
    veld.value = "";
    veld.disabled = !site;
    if (!site) {
      getoondeSite = "";
      return;
    }
    try {
      const r = await fetch(
        `${illustratorUrl("illustrator-notities.php").href}?site=${encodeURIComponent(site)}`,
        { cache: "no-store" },
      );
      if (!r.ok) return;
      const data = await r.json();
      if (gen !== laadGen || data?.ok !== true) return;
      veld.value = String(data.notities ?? "");
      getoondeSite = site;
    } catch {
      if (gen === laadGen) getoondeSite = site;
    }
  }

  veld.addEventListener("input", () => {
    if (!getoondeSite) return;
    pending = veld.value;
    bewaarDebounced();
  });

  window.addEventListener("beforeunload", flush);

  window.addEventListener("illustrator:picker", (ev) => {
    const siteId = String(/** @type {CustomEvent} */ (ev).detail?.siteId ?? "");
    if (siteId === getoondeSite) return;
    flush();
    void laadVoor(siteId);
  });

  /* Start: initiele state van de picker (event kan al geweest zijn). */
  void laadVoor(String(getPickerState().siteId ?? ""));
}

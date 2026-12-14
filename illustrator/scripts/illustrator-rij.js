/* ============================================================
 * module:    illustrator-rij
 * doel:      paneel "rij" (data-pane="rij" op #onderdeel): getrouwe preview
 *            van de gekozen podiumrij; klik op een element → instellingen
 *            erboven; wijzigingen live in de preview, Opslaan schrijft ze via
 *            illustrator-rij-patch.php in de site-index.
 * exports:   initRijPaneel
 * events:    luistert op illustrator:right-pane, illustrator:picker
 * ============================================================ */

import { shellEl } from "./illustrator-dom.js";
import { illustratorUrl } from "./illustrator-url.js";
import { getPickerState } from "./illustrator-picker.js";
import { getRightPaneMode } from "./illustrator-right-pane.js";
import { meldSiteIndexGewijzigd } from "./illustrator-sites.js";
import { createRijPreview } from "./illustrator-rij-preview.js";
import { renderRijProps, cssVoorDecl } from "./illustrator-rij-props.js";

/** @typedef {import("./illustrator-rij-props.js").Decls} Decls */

export function initRijPaneel() {
  const propsMount = shellEl("illustrator-rij-props");
  const previewMount = shellEl("illustrator-rij-preview");
  if (!propsMount || !previewMount) {
    throw new Error("illustrator-rij: #illustrator-rij-props en #illustrator-rij-preview vereist");
  }

  /* ---- vaste kop: hint/broodkruimel, Opslaan, Herstel, status ---- */
  const kop = document.createElement("div");
  kop.className = "illustrator-rij-props__kop";
  const kruimel = document.createElement("nav");
  kruimel.className = "illustrator-rij-props__kruimel";
  kruimel.setAttribute("aria-label", "Geselecteerd element");
  const knoppen = document.createElement("div");
  knoppen.className = "illustrator-rij-props__knoppen";
  const opslaan = document.createElement("button");
  opslaan.type = "button";
  opslaan.className = "voorbeeld-meta__code-knop";
  const herstel = document.createElement("button");
  herstel.type = "button";
  herstel.className = "voorbeeld-meta__code-knop";
  herstel.textContent = "Herstel";
  herstel.title = "Niet-opgeslagen wijzigingen weggooien";
  knoppen.append(opslaan, herstel);
  const status = document.createElement("p");
  status.className = "illustrator-rij-props__status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  kop.append(kruimel, knoppen, status);
  const velden = document.createElement("div");
  velden.className = "illustrator-rij-props__velden";
  propsMount.replaceChildren(kop, velden);

  /** Niet-opgeslagen: n → { tag, decls } @type {Map<number, { tag: string, decls: Decls }>} */
  const pending = new Map();
  /** @type {string} site+rij waar pending bij hoort */
  let pendingSleutel = "";
  let bezig = false;

  const preview = createRijPreview(previewMount, {
    onSelect: () => toonSelectie(),
    onGeladen: ({ selecteerbaar, fout }) => {
      herpasPending();
      toonSelectie();
      if (fout) {
        zetStatus("Het voorbeeld kon niet geladen worden — zie de melding hieronder.", { fout: true });
      } else if (!selecteerbaar && getPickerState().target) {
        const kind = getPickerState().target?.kind;
        zetStatus(kind === "rij" ? "Deze rij kan niet geselecteerd worden (niet gevonden in de bron)." : "Menubalk en footer: alleen voorbeeld; selecteren kan in podiumrijen.");
      }
    },
  });

  function sleutel() {
    const { siteId, target } = getPickerState();
    return `${siteId}|${target?.kind ?? ""}|${target?.id ?? ""}`;
  }

  /** @param {string} tekst @param {{ fout?: boolean }} [o] */
  function zetStatus(tekst, o = {}) {
    status.textContent = tekst;
    status.hidden = !tekst;
    status.classList.toggle("illustrator-rij-props__status--fout", Boolean(o.fout));
  }

  function aantalPending() {
    let n = 0;
    for (const p of pending.values()) n += Object.keys(p.decls).length;
    return n;
  }

  function syncKnoppen() {
    const n = aantalPending();
    opslaan.textContent = n ? `Opslaan (${n})` : "Opslaan";
    opslaan.disabled = !n || bezig;
    herstel.disabled = !n || bezig;
    propsMount.classList.toggle("illustrator-rij-props--gewijzigd", n > 0);
  }

  /** Pending opnieuw op de (her)geladen preview zetten. */
  function herpasPending() {
    for (const [n, p] of pending) {
      const el = preview.vindEl(n);
      if (el) pasToe(el, p.decls);
    }
  }

  /** @param {HTMLElement} el @param {Decls} decls */
  function pasToe(el, decls) {
    for (const [prop, v] of Object.entries(decls)) {
      const css = cssVoorDecl(prop, v);
      if (css === null) el.style.removeProperty(prop);
      else el.style.setProperty(prop, css);
    }
    preview.hertekenBoxen();
  }

  function toonSelectie() {
    const sel = preview.geselecteerd;
    kruimel.replaceChildren();
    velden.replaceChildren();
    if (!sel) {
      const hint = document.createElement("span");
      hint.className = "illustrator-rij-props__hint";
      hint.textContent = preview.selecteerbaar
        ? "Klik op een element in het voorbeeld om het in te stellen (Alt-klik = bovenliggend, Esc = loslaten)."
        : "—";
      kruimel.append(hint);
      syncKnoppen();
      return;
    }
    preview.keten(sel.el).forEach((node, i, alle) => {
      if (i) kruimel.append(Object.assign(document.createElement("span"), { textContent: "›", className: "illustrator-rij-props__sep" }));
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = node.label;
      if (i === alle.length - 1) b.setAttribute("aria-current", "true");
      b.addEventListener("click", () => preview.selecteer(node.n));
      kruimel.append(b);
    });
    renderVelden();
    syncKnoppen();
  }

  function renderVelden() {
    const sel = preview.geselecteerd;
    if (!sel) return;
    renderRijProps(velden, {
      el: sel.el,
      xwPx: preview.xwPx(),
      pending: pending.get(sel.n)?.decls ?? {},
      onDecl: (decls) => wijzig(sel.n, sel.tag, sel.el, decls),
    });
  }

  /** @param {number} n @param {string} tag @param {HTMLElement} el @param {Decls} decls */
  function wijzig(n, tag, el, decls) {
    pendingSleutel = sleutel();
    const p = pending.get(n) ?? { tag, decls: {} };
    Object.assign(p.decls, decls);
    pending.set(n, p);

    // "Vrij" heeft een gepositioneerde ouder nodig
    if (decls.position === "absolute" && el.parentElement) {
      const ouder = el.parentElement.closest("[data-ill-pad]");
      if (ouder instanceof HTMLElement && getComputedStyle(ouder).position === "static") {
        const on = Number((ouder.dataset.illPad ?? "").split(":").pop());
        const po = pending.get(on) ?? { tag: ouder.tagName.toLowerCase(), decls: {} };
        po.decls.position = "relative";
        pending.set(on, po);
        pasToe(ouder, { position: "relative" });
      }
    }

    pasToe(el, decls);
    zetStatus("");
    syncKnoppen();
    // Velden opnieuw opbouwen alleen bij keuzes/wissen (schuiven laat de focus staan)
    const herbouw = Object.values(decls).some((v) => v === null || typeof v === "string");
    if (herbouw) renderVelden();
  }

  async function bewaar() {
    const { siteId } = getPickerState();
    if (!pending.size || !siteId || !preview.rijId) return;
    bezig = true;
    syncKnoppen();
    zetStatus("Bezig met opslaan…");
    const wijzigingen = [...pending].map(([n, p]) => ({ n, tag: p.tag, decls: p.decls }));
    let data = null;
    let httpStatus = 0;
    try {
      const r = await fetch(illustratorUrl("illustrator-rij-patch.php").href, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ site: siteId, rij: preview.rijId, hash: preview.hash, wijzigingen }),
      });
      httpStatus = r.status;
      data = await r.json().catch(() => null);
    } catch {
      data = null;
    }
    const selN = preview.geselecteerd?.n ?? null;
    if (data?.ok) {
      pending.clear();
      zetStatus(`Opgeslagen in de site${data.backup ? " · vorige versie bewaard" : ""}.`);
      meldSiteIndexGewijzigd(siteId); // bezig=true: eigen listener slaat over
      bezig = false;
      await herlaad(selN);
      return;
    }
    bezig = false;
    if (data?.conflict || httpStatus === 409) {
      pending.clear();
      zetStatus(data?.error ?? "De index is intussen gewijzigd; opnieuw geladen.", { fout: true });
      await herlaad(selN);
      return;
    }
    zetStatus(data?.error ?? "Opslaan mislukt — PHP-backend bereikbaar?", { fout: true });
    syncKnoppen();
  }

  /** @param {number|null} selN */
  async function herlaad(selN) {
    geladenSleutel = sleutel();
    await preview.laad(getPickerState());
    if (selN !== null) preview.selecteer(selN);
    syncKnoppen();
  }

  opslaan.addEventListener("click", () => void bewaar());
  herstel.addEventListener("click", () => {
    pending.clear();
    zetStatus("Wijzigingen weggegooid.");
    void herlaad(preview.geselecteerd?.n ?? null);
  });

  /* ---- paneel-levenscyclus ---- */
  let geladenSleutel = "";
  async function laadVoorPicker() {
    const nu = sleutel();
    if (nu === geladenSleutel) return; // zelfde onderdeel: niets te doen
    geladenSleutel = nu;
    if (pending.size && pendingSleutel !== nu) {
      const n = aantalPending();
      pending.clear();
      zetStatus(`${n} niet-opgeslagen wijziging(en) vervallen door wissel van onderdeel.`, { fout: true });
    }
    await preview.laad(getPickerState());
    syncKnoppen();
  }

  window.addEventListener("illustrator:right-pane", (ev) => {
    if (/** @type {CustomEvent} */ (ev).detail?.mode === "rij") void laadVoorPicker();
  });
  // Index elders gewijzigd (Toevoegen, font-role): bij volgende activering opnieuw laden
  window.addEventListener("illustrator:site-index", () => {
    if (bezig) return; // eigen opslag herlaadt zelf
    geladenSleutel = "";
    if (getRightPaneMode() === "rij" && !pending.size) void laadVoorPicker();
  });
  window.addEventListener("illustrator:picker", () => {
    if (getRightPaneMode() === "rij") void laadVoorPicker();
  });
  window.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape" || getRightPaneMode() !== "rij" || !preview.geselecteerd) return;
    const t = ev.target;
    if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return;
    preview.selecteer(null);
  });
  // Waarschuwen bij sluiten met niet-opgeslagen wijzigingen (browser-eigen melding)
  window.addEventListener("beforeunload", (ev) => {
    if (pending.size) ev.preventDefault();
  });

  syncKnoppen();
  zetStatus("");
}

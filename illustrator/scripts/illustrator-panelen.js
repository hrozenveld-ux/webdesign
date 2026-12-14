/* ============================================================
 * module:    illustrator-panelen
 * doel:      UI sub-onderdelen (paneel/modal/knop/overlay); slots data-role=txt
 *            géén sectielayout — zie illustrator-sjablonen.js
 * exports:   ILLUSTRATOR_TEKST_TEMPLATES, tekstTemplateById, vulTekstTemplateSelect,
 *            registreerPanelAddHook, voegPanelToe
 * niet:      examples.js, features-registry
 * ============================================================ */

/** @typedef {{ id: string, label: string, html: string, paths: string[], css: string[], inits: string[] }} IllTekstTemplate */

const DEPLOY_BASIS = {
  paths: [
    "scripts/standaard.css",
    "scripts/kern/dom.js",
    "scripts/speech-lang-prefs.js",
    "scripts/speech-listener.js",
    "scripts/text-roles.js",
  ],
  css: ["scripts/standaard.css"],
  inits: ["initSpeechListener"],
};

const DEPLOY_PANEL = {
  paths: [
    ...DEPLOY_BASIS.paths,
    "scripts/panel-ui.css",
    "scripts/panel-ui.js",
  ],
  css: [...DEPLOY_BASIS.css, "scripts/panel-ui.css"],
  inits: [...DEPLOY_BASIS.inits, "initPanelUi"],
};

/** Placeholder: één zichtbare tekst per paneel/knop (secundaire slots leeg). */
export const TEKST_PLACEHOLDER = "Test";

/** Vaste volgorde #tekst-sjabloon — géén typografie-rollen als catalogusitems. */
export const TEKST_SJABLOON_IDS = [
  "tekst-inline-panel",
  "tekst-modal-shell",
  "tekst-knop",
  "tekst-knoppen-2",
  "tekst-overlay",
];

/** @type {IllTekstTemplate[]} */
export const ILLUSTRATOR_TEKST_TEMPLATES = [
  {
    id: "tekst-inline-panel",
    label: "Paneel — inline",
    html: `<aside id="tpl-tekst-inline-panel-shell" class="panel-ui panel-ui--inline" data-tekst-panel data-tekst-for="tpl-tekst-inline-panel-tekst">
  <p id="tpl-tekst-inline-panel-tekst" class="panel-ui__tekst tekst-div" data-role="txt" data-panel-for="tpl-tekst-inline-panel-shell" data-speech-hover>${TEKST_PLACEHOLDER}</p>
</aside>`,
    ...DEPLOY_PANEL,
  },
  {
    id: "tekst-modal-shell",
    label: "Paneel — modaal",
    html: `<button type="button" id="tpl-tekst-modal-shell-open" class="panel-ui__knop" data-panel-open="tekst-modal" data-tekst-for="tpl-tekst-modal-shell-open-tekst" data-speech-click>
  <span id="tpl-tekst-modal-shell-open-tekst" class="tekst-div" data-role="txt" data-panel-for="tpl-tekst-modal-shell-open" data-speech-hover>${TEKST_PLACEHOLDER}</span>
</button>
<div id="tpl-tekst-modal-shell-shell" class="panel-ui panel-ui--modal" data-panel-modal="tekst-modal" data-tekst-for="tpl-tekst-modal-shell-titel" hidden>
  <button type="button" class="panel-ui__backdrop" data-panel-close aria-label="Sluiten"></button>
  <div class="panel-ui__venster" role="dialog" aria-modal="true" aria-labelledby="tpl-tekst-modal-shell-tekst">
    <button type="button" class="panel-ui__sluit" data-panel-close data-speech-click aria-label="Sluiten"></button>
    <p id="tpl-tekst-modal-shell-titel" class="panel-ui__tekst tekst-div" data-panel-title data-role="txt" data-panel-for="tpl-tekst-modal-shell-shell" data-speech-hover></p>
    <p id="tpl-tekst-modal-shell-tekst" class="panel-ui__tekst tekst-div" data-role="txt" data-panel-for="tpl-tekst-modal-shell-shell" data-speech-hover>${TEKST_PLACEHOLDER}</p>
  </div>
</div>`,
    ...DEPLOY_PANEL,
  },
  {
    id: "tekst-knop",
    label: "Knop — enkel",
    html: `<button type="button" id="tpl-tekst-knop-shell" class="panel-ui__knop" data-knop="primair" data-tekst-for="tpl-tekst-knop-tekst">
  <span id="tpl-tekst-knop-tekst" class="tekst-div" data-role="txt" data-panel-for="tpl-tekst-knop-shell" data-speech-hover>${TEKST_PLACEHOLDER}</span>
</button>`,
    ...DEPLOY_PANEL,
  },
  {
    id: "tekst-knoppen-2",
    label: "Knoppen — duo",
    html: `<div id="tpl-tekst-knoppen-2-shell" class="panel-ui__knopen" data-tekst-knoppen>
  <button type="button" id="tpl-tekst-knoppen-2-knop-0" class="panel-ui__knop" data-knop="primair" data-tekst-for="tpl-tekst-knoppen-2-tekst-0">
    <span id="tpl-tekst-knoppen-2-tekst-0" class="tekst-div" data-role="txt" data-panel-for="tpl-tekst-knoppen-2-knop-0" data-speech-hover>${TEKST_PLACEHOLDER}</span>
  </button>
  <button type="button" id="tpl-tekst-knoppen-2-knop-1" class="panel-ui__knop panel-ui__knop--sec" data-knop="primair" data-tekst-for="tpl-tekst-knoppen-2-tekst-1">
    <span id="tpl-tekst-knoppen-2-tekst-1" class="tekst-div" data-role="txt" data-panel-for="tpl-tekst-knoppen-2-knop-1" data-speech-hover>${TEKST_PLACEHOLDER}</span>
  </button>
</div>`,
    ...DEPLOY_PANEL,
  },
  {
    id: "tekst-overlay",
    label: "Overlay — tekst",
    html: `<div id="tpl-tekst-overlay-shell" class="panel-ui panel-ui--overlay" data-tekst-overlay data-tekst-for="tpl-tekst-overlay-tekst" style="--overlay-top-mil: 80; --overlay-links-mil: 48">
  <p id="tpl-tekst-overlay-tekst" class="panel-ui__overlay-tekst tekst-div" data-role="txt" data-panel-for="tpl-tekst-overlay-shell" data-speech-hover>${TEKST_PLACEHOLDER}</p>
</div>`,
    ...DEPLOY_PANEL,
  },
];

/** Achterwaarts compatibel alias */
export const ILLUSTRATOR_PANELEN = ILLUSTRATOR_TEKST_TEMPLATES;

/** @type {Set<(detail: { panel: IllTekstTemplate, html: string }) => void | Promise<void>>} */
const addHooks = new Set();

/** @param {string} id */
export function tekstTemplateById(id) {
  return ILLUSTRATOR_TEKST_TEMPLATES.find((p) => p.id === id) ?? null;
}

/**
 * Primaire zichtbare tekstslot(s) per sjabloon (één per paneel; duo = één per knop).
 * @param {ParentNode} root
 * @param {string} templateId
 * @returns {HTMLElement[]}
 */
export function primaireTekstSlots(root, templateId) {
  const q = (sel) => root.querySelector(sel);
  /** @type {HTMLElement[]} */
  let nodes = [];
  switch (templateId) {
    case "tekst-inline-panel":
      nodes = [q("#tpl-tekst-inline-panel-tekst")];
      break;
    case "tekst-modal-shell":
      nodes = [q("#tpl-tekst-modal-shell-open-tekst"), q("#tpl-tekst-modal-shell-tekst")];
      break;
    case "tekst-knop":
      nodes = [q("#tpl-tekst-knop-tekst")];
      break;
    case "tekst-knoppen-2":
      nodes = [q("#tpl-tekst-knoppen-2-tekst-0"), q("#tpl-tekst-knoppen-2-tekst-1")];
      break;
    case "tekst-overlay":
      nodes = [q("#tpl-tekst-overlay-tekst")];
      break;
    default:
      nodes = [...root.querySelectorAll(".tekst-div[data-role='txt']")];
  }
  return nodes.filter((n) => n instanceof HTMLElement);
}

/** @param {string} id */
export function panelById(id) {
  return tekstTemplateById(id);
}

/** @param {HTMLSelectElement | null} sel */
export function vulTekstTemplateSelect(sel) {
  if (!sel) return;
  sel.replaceChildren();
  const leeg = document.createElement("option");
  leeg.value = "";
  leeg.textContent = "— tekst —";
  sel.append(leeg);
  const byId = new Map(ILLUSTRATOR_TEKST_TEMPLATES.map((p) => [p.id, p]));
  for (const id of TEKST_SJABLOON_IDS) {
    const p = byId.get(id);
    if (!p) continue;
    const o = document.createElement("option");
    o.value = p.id;
    o.textContent = p.label;
    sel.append(o);
  }
  sel.dataset.catalog = TEKST_SJABLOON_IDS.join(",");
}

/** @param {HTMLSelectElement | null} sel */
export function vulPanelSelect(sel) {
  vulTekstTemplateSelect(sel);
}

/**
 * @param {(detail: { panel: IllTekstTemplate, html: string }) => void | Promise<void>} fn
 * @returns {() => void}
 */
export function registreerPanelAddHook(fn) {
  if (typeof fn !== "function") return () => {};
  addHooks.add(fn);
  return () => addHooks.delete(fn);
}

/** @param {string} panelId */
export async function voegPanelToe(panelId) {
  const panel = tekstTemplateById(panelId);
  if (!panel) return false;
  const html = String(panel.html ?? "").trim();
  const detail = { panel, html };
  for (const hook of addHooks) {
    await hook(detail);
  }
  window.dispatchEvent(new CustomEvent("illustrator:panel-add", { detail }));
  return true;
}
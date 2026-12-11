/* ============================================================
 * module:    illustrator-font-role-select
 * doel:      linker Data-role: #font-role + #font-role-tekst — enige schrijver
 *            van de voorbeeldtekst. Presets/rechts-paneel schrijven hier nooit.
 *            Rollen = standaard + custom uit index.php. Tekst hydrateert uit
 *            site [data-role] bij rol/onderdeel-wissel; user-input blijft tot dan.
 * exports:   initFontRoleSelect, getFontRoleChoice, FONT_ROLE_TEKST_DEFAULT
 * events:    illustrator:font-role { siteId, role, tekst, reden }
 *            reden: site | rol | onderdeel | tekst | index
 * ============================================================ */

import { mergeStandardDataRoles } from "./font-role-standaard.js";
import { shellEl } from "./illustrator-dom.js";
import { getPickerState, pasSelectBreedte } from "./illustrator-picker.js";
import { collectFontRolesFromHtml, laadSiteIndexHtml } from "./illustrator-sites.js";
import { siteBase } from "./illustrator-url.js";
import { readTextForDataRoleFromHtml } from "./illustrator-font-role-site-sync.js";
import { extractRowPreviewFromIndexHtml } from "./illustrator-row-preview-extract.js";

export const FONT_ROLE_TEKST_DEFAULT = "Voorbeeld tekst 357";

const KIES_ROL = "— data-role —";
const EERST_WEBSITE = "— eerst website —";

let siteId = "";
let onderdeelKey = "";
/** index.php van `siteId`, leeg zolang die laadt */
let indexHtml = "";
let laadGen = 0;

/** @returns {HTMLSelectElement | null} */
function selectEl() {
  return /** @type {HTMLSelectElement | null} */ (shellEl("font-role"));
}

/** @returns {HTMLInputElement | null} */
function tekstEl() {
  return /** @type {HTMLInputElement | null} */ (shellEl("font-role-tekst"));
}

/** @param {{ kind?: string, id?: string } | null | undefined} target */
function keyVoorOnderdeel(target) {
  return target ? `${target.kind ?? ""}:${target.id ?? ""}` : "";
}

/** Huidige keuze links — altijd uit de DOM, nooit een kopie. */
export function getFontRoleChoice() {
  return {
    siteId,
    role: String(selectEl()?.value ?? "").trim(),
    tekst: String(tekstEl()?.value ?? ""),
  };
}

/** @param {string} reden */
function meld(reden) {
  window.dispatchEvent(
    new CustomEvent("illustrator:font-role", { detail: { ...getFontRoleChoice(), reden } }),
  );
}

/**
 * @param {string[]} roles
 * @param {string} voorkeur — rol die blijft staan als hij in `roles` zit
 */
function vulOpties(roles, voorkeur) {
  const sel = selectEl();
  if (!sel) return;
  const metSite = Boolean(siteId);
  sel.replaceChildren(new Option(metSite ? KIES_ROL : EERST_WEBSITE, ""));
  for (const role of roles) sel.append(new Option(role, role));
  sel.value = metSite && roles.includes(voorkeur) ? voorkeur : "";
  sel.disabled = !metSite;
  const invoer = tekstEl();
  if (invoer) invoer.disabled = !metSite;
  pasSelectBreedte(sel);
}

/** Zet de standaardtekst voor de gekozen rol uit het gekozen onderdeel (of de hele index). */
function hydrateTekst() {
  const invoer = tekstEl();
  const role = getFontRoleChoice().role;
  if (!invoer || !role || !indexHtml) return;
  const { target } = getPickerState();
  let scoped = "";
  if (target) {
    scoped = extractRowPreviewFromIndexHtml(indexHtml, target, siteBase(siteId)).html;
  }
  const tekst =
    (scoped && readTextForDataRoleFromHtml(scoped, role)) ||
    readTextForDataRoleFromHtml(indexHtml, role);
  if (tekst) invoer.value = tekst;
}

/** @returns {HTMLAnchorElement | null} */
function i18nLinkEl() {
  return document.querySelector("#illustrator-i18n-link");
}

/** i18n-sheets van de gekozen site: ../websites/<site>/i18n/home.nl.html */
function syncI18nLink() {
  const a = i18nLinkEl();
  if (!a) return;
  a.href = siteId ? `../websites/${siteId}/i18n/home.nl.html` : "../websites/";
}

/**
 * @param {string} nieuweSite
 * @param {{ hydrate?: boolean, reden?: string }} [opts]
 */
async function laadRollen(nieuweSite, opts = {}) {
  const gen = ++laadGen;
  const vorigeRol = getFontRoleChoice().role;
  const zelfdeSite = Boolean(indexHtml) && nieuweSite === siteId;
  siteId = nieuweSite;
  syncI18nLink();
  if (!zelfdeSite) {
    indexHtml = "";
    vulOpties(siteId ? mergeStandardDataRoles() : [], vorigeRol);
  }
  if (!siteId) {
    meld(opts.reden ?? "site");
    return;
  }
  const html = await laadSiteIndexHtml(siteId);
  if (gen !== laadGen) return;
  indexHtml = html ?? "";
  vulOpties(collectFontRolesFromHtml(indexHtml), getFontRoleChoice().role || vorigeRol);
  if (opts.hydrate !== false) hydrateTekst();
  meld(opts.reden ?? "site");
}

export function initFontRoleSelect() {
  const sel = selectEl();
  const invoer = tekstEl();
  if (!sel || !invoer) {
    throw new Error("illustrator-font-role-select: #font-role en #font-role-tekst vereist");
  }

  sel.addEventListener("change", () => {
    pasSelectBreedte(sel);
    hydrateTekst();
    meld("rol");
  });
  invoer.addEventListener("input", () => meld("tekst"));

  window.addEventListener("illustrator:picker", (ev) => {
    const state = /** @type {CustomEvent} */ (ev).detail ?? getPickerState();
    const nieuweSite = String(state.siteId ?? "");
    const key = keyVoorOnderdeel(state.target);
    if (nieuweSite !== siteId) {
      onderdeelKey = key;
      void laadRollen(nieuweSite);
      return;
    }
    if (key !== onderdeelKey) {
      onderdeelKey = key;
      if (!indexHtml) return;
      hydrateTekst();
      meld("onderdeel");
    }
  });

  window.addEventListener("illustrator:site-index", (ev) => {
    const gewijzigd = String(/** @type {CustomEvent} */ (ev).detail?.siteId ?? "");
    if (gewijzigd && gewijzigd === siteId) {
      void laadRollen(siteId, { hydrate: false, reden: "index" });
    }
  });

  const start = getPickerState();
  onderdeelKey = keyVoorOnderdeel(start.target);
  syncI18nLink();
  void laadRollen(String(start.siteId ?? ""));
}

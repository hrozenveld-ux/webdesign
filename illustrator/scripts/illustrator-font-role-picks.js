/* ============================================================
 * module:    illustrator-font-role-picks
 * doel:      fontart-presets + achtergrond — font-role props (rechts)
 * exports:   initFontRolePicks, paintFontRolePreviewBg, getFontRoleCatPreset, getFontRoleBgChoice
 * ============================================================ */

import { loadPodiumRows, loadPodiumRowsForSite, ROW_BG } from "./cat-rows.js";
import { getPickerState } from "./illustrator-picker.js";
import { illustratorUrl } from "./illustrator-url.js";
import { FONTART_PRESET_OPTIONS, isFontRoleCatPreset } from "./illustrator-font-role-preset-catalog.js";

export const FONT_ROLE_BG_WIT = "wit";
export const FONT_ROLE_BG_ZWART = "zwart";

/** @type {string} */
let catPreset = "";
/** @type {string} */
let bgChoice = FONT_ROLE_BG_WIT;
let klaar = false;

/** @param {HTMLElement} el */
function clearRijTokens(el) {
  for (const k of ["--rij-bg", "--rij-eind", "--rij-inhoud", "--rij-beeld"]) {
    el.style.removeProperty(k);
  }
}

/** @param {HTMLElement} el @param {string} color */
function paintEffen(el, color) {
  clearRijTokens(el);
  el.style.backgroundImage = "none";
  el.style.backgroundSize = "";
  el.style.backgroundPosition = "";
  el.style.backgroundColor = color;
}

/**
 * @param {HTMLElement} el
 * @param {string} choice — wit | zwart | #rrggbb (site) | rij-N
 */
export function paintFontRolePreviewBg(el, choice) {
  if (!el) return;
  const c = String(choice ?? FONT_ROLE_BG_WIT);
  if (c === FONT_ROLE_BG_WIT) {
    paintEffen(el, "#fff");
    return;
  }
  if (c === FONT_ROLE_BG_ZWART) {
    paintEffen(el, "#0a0a0a");
    return;
  }
  /* Site-achtergrond (bv. Campo menubalk #f0e8e0). */
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c)) {
    paintEffen(el, c.toLowerCase());
    return;
  }
  const rowMatch = /^rij-(\d+)$/.exec(c);
  const rowIndex = rowMatch ? Number(rowMatch[1]) : NaN;
  if (!Number.isFinite(rowIndex)) {
    paintEffen(el, "#fff");
    return;
  }
  const preset = ROW_BG[rowIndex];
  if (!preset) {
    paintEffen(el, "#fff");
    return;
  }
  for (const [k, v] of Object.entries(preset.rij ?? {})) {
    if (typeof v === "string") el.style.setProperty(k, v);
  }
  if (preset.foto) {
    const url = illustratorUrl(String(preset.foto).replace(/^\.\.\//, "")).href;
    const overlay = preset.fotoOverlay ?? "rgb(0 0 0 / 0.35)";
    if (preset.rij["--rij-bg"]) el.style.backgroundColor = preset.rij["--rij-bg"];
    el.style.backgroundImage = `linear-gradient(${overlay}, ${overlay}), url("${url}")`;
    el.style.backgroundSize = "cover";
    el.style.backgroundPosition = "center";
  } else if (preset.rij["--rij-beeld"]) {
    if (preset.rij["--rij-bg"]) el.style.backgroundColor = preset.rij["--rij-bg"];
    el.style.backgroundImage = preset.rij["--rij-beeld"];
    el.style.backgroundSize = "cover";
    el.style.backgroundPosition = "center";
  } else {
    el.style.backgroundImage = preset.rij["--rij-bg"] ? "none" : "";
    if (preset.rij["--rij-bg"]) el.style.backgroundColor = preset.rij["--rij-bg"];
  }
}

export function getFontRoleCatPreset() {
  return catPreset;
}

export function getFontRoleBgChoice() {
  if (typeof document !== "undefined") {
    const sel = document.getElementById("illustrator-font-role-bg");
    if (sel instanceof HTMLSelectElement && sel.value) {
      bgChoice = sel.value;
    }
  }
  return bgChoice;
}

/** @deprecated gebruik getFontRoleBgChoice */
export function getFontRoleBgRowIndex() {
  return bgChoice;
}

/**
 * @param {HTMLElement|null} mount
 * @param {{
 *   onPresetChange?: (slug: string) => void,
 *   onBackgroundChange?: (choice: string) => void,
 * }} [hooks]
 */
export function initFontRolePicks(mount, hooks = {}) {
  const onPresetChange =
    typeof hooks.onPresetChange === "function" ? hooks.onPresetChange : () => {};
  const onBackgroundChange =
    typeof hooks.onBackgroundChange === "function" ? hooks.onBackgroundChange : () => {};

  /** @type {HTMLSelectElement | null} */
  let presetSel = null;
  /** @type {HTMLSelectElement | null} */
  let bgSel = null;
  let suppress = false;

  function vulAchtergrondSelect() {
    if (!bgSel) return;
    bgSel.replaceChildren();
    const wit = document.createElement("option");
    wit.value = FONT_ROLE_BG_WIT;
    wit.textContent = "Wit";
    bgSel.append(wit);
    const zwart = document.createElement("option");
    zwart.value = FONT_ROLE_BG_ZWART;
    zwart.textContent = "Zwart";
    bgSel.append(zwart);
    ROW_BG.forEach((row, i) => {
      const o = document.createElement("option");
      o.value = `rij-${i}`;
      o.textContent = row.tabLabel ?? row.label ?? row.id;
      bgSel.append(o);
    });
    /* Behoud site-hex (bv. #f0e8e0) als extra optie. */
    if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(bgChoice)) {
      const hex = bgChoice.toLowerCase();
      if (![...bgSel.options].some((o) => o.value === hex)) {
        const o = document.createElement("option");
        o.value = hex;
        o.textContent = `Site (${hex})`;
        bgSel.insertBefore(o, bgSel.options[2] ?? null);
      }
      bgSel.value = hex;
      bgChoice = hex;
      return;
    }
    const allowed = new Set([FONT_ROLE_BG_WIT, FONT_ROLE_BG_ZWART, ...ROW_BG.map((_, i) => `rij-${i}`)]);
    if (!allowed.has(bgChoice)) bgChoice = FONT_ROLE_BG_WIT;
    bgSel.value = bgChoice;
  }

  function vulPresetSelect() {
    if (!presetSel) return;
    presetSel.replaceChildren();
    for (const { value, label } of FONTART_PRESET_OPTIONS) {
      const o = document.createElement("option");
      o.value = value;
      o.textContent = label;
      presetSel.append(o);
    }
    const match = FONTART_PRESET_OPTIONS.some((p) => p.value === catPreset);
    presetSel.value = match ? catPreset : "";
    catPreset = presetSel.value;
  }

  /** @type {Promise<void> | null} */
  let readyPromise = null;
  /* Presets zijn statisch (direct); alleen de rij-achtergronden wachten op podium-rows. */
  async function bootstrap() {
    vulPresetSelect();
    vulAchtergrondSelect();
    await laadRijenVoorSite(getPickerState().siteId);
    klaar = true;
    vulAchtergrondSelect();
  }

  /* Rij-achtergronden van de gekozen website (websites/<id>/podium-rows.json);
     zonder website de demo-rijen van de illustrator. */
  let rijenSite = "";
  /** @param {string} siteId */
  async function laadRijenVoorSite(siteId) {
    rijenSite = siteId || "";
    if (rijenSite) await loadPodiumRowsForSite(rijenSite);
    else await loadPodiumRows();
  }
  window.addEventListener("illustrator:picker", (ev) => {
    const siteId = /** @type {CustomEvent} */ (ev).detail?.siteId ?? "";
    if (siteId === rijenSite) return;
    void laadRijenVoorSite(siteId).then(() => {
      if (siteId === rijenSite) vulAchtergrondSelect();
    });
  });

  if (mount) {
    mount.replaceChildren();
    const presetRij = document.createElement("div");
    presetRij.className = "illustrator-font-role-props__pick-rij";
    const presetLab = document.createElement("label");
    presetLab.className = "illustrator-preview-props__label";
    presetLab.htmlFor = "illustrator-font-role-cat-preset";
    presetLab.textContent = "Preset";
    presetSel = document.createElement("select");
    presetSel.id = "illustrator-font-role-cat-preset";
    presetSel.setAttribute("aria-label", "Preset");
    presetSel.addEventListener("change", () => {
      if (suppress) return;
      catPreset = presetSel?.value ?? "";
      onPresetChange(catPreset);
    });
    presetRij.append(presetLab, presetSel);

    const bgRij = document.createElement("div");
    bgRij.className = "illustrator-font-role-props__pick-rij";
    const bgLab = document.createElement("label");
    bgLab.className = "illustrator-preview-props__label";
    bgLab.htmlFor = "illustrator-font-role-bg";
    bgLab.textContent = "Achtergrond";
    bgSel = document.createElement("select");
    bgSel.id = "illustrator-font-role-bg";
    bgSel.setAttribute("aria-label", "Achtergrond");
    bgSel.addEventListener("change", () => {
      if (suppress) return;
      bgChoice = bgSel?.value ?? FONT_ROLE_BG_WIT;
      onBackgroundChange(bgChoice);
    });
    bgRij.append(bgLab, bgSel);

    mount.append(presetRij, bgRij);
    readyPromise = bootstrap().catch((err) => {
      console.warn("illustrator-font-role-picks: bootstrap", err);
      klaar = true;
      vulPresetSelect();
      vulAchtergrondSelect();
    });
  }

  return {
    /** @param {string} slug */
    setPreset(slug) {
      const s = String(slug ?? "");
      catPreset = FONTART_PRESET_OPTIONS.some((p) => p.value === s) ? s : "";
      if (!presetSel) return;
      suppress = true;
      presetSel.value = catPreset;
      suppress = false;
    },
    /** @param {string} choice */
    setBgChoice(choice) {
      const c = String(choice ?? FONT_ROLE_BG_WIT);
      bgChoice = c;
      if (!bgSel) return;
      suppress = true;
      if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c)) {
        const hex = c.toLowerCase();
        if (![...bgSel.options].some((o) => o.value === hex)) {
          const o = document.createElement("option");
          o.value = hex;
          o.textContent = `Site (${hex})`;
          bgSel.insertBefore(o, bgSel.options[2] ?? null);
        }
        bgSel.value = hex;
        bgChoice = hex;
        suppress = false;
        return;
      }
      const allowed = new Set([FONT_ROLE_BG_WIT, FONT_ROLE_BG_ZWART, ...ROW_BG.map((_, i) => `rij-${i}`)]);
      bgSel.value = allowed.has(c) ? c : FONT_ROLE_BG_WIT;
      bgChoice = bgSel.value;
      suppress = false;
    },
    /** @param {number} index @deprecated */
    setBgRow(index) {
      this.setBgChoice(`rij-${Math.max(0, index)}`);
    },
    whenReady() {
      return readyPromise ?? Promise.resolve();
    },
    get isReady() {
      return klaar;
    },
  };
}
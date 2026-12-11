/* ============================================================
 * module:    illustrator-font-role-colors
 * doel:      kleurvelden (font-generator / fontart CAT + rij-koppeling) — font-role props
 * exports:   mountFontRoleColorControls, resolveRijLinkedColors, colorInputValue, …
 * ============================================================ */

import { ROW_BG } from "./cat-rows.js";
import { normalizePreviewHexColor } from "./illustrator-preview-props.js";

/** @typedef {{ key: string, label: string, default: string }} FontRoleColorField */

/** @typedef {{ title?: string, fields: FontRoleColorField[] }} FontRoleColorSection */

/** Basis + kristal/lichtband — zelfde keys als font-generator lab-* / CAT typography. */
export const FONT_ROLE_CAT_COLOR_SECTIONS = /** @type {FontRoleColorSection[]} */ ([
  {
    fields: [
      { key: "edgeColor", label: "Contour", default: "#000000" },
      { key: "glowColor", label: "Gloed", default: "#b8edff" },
      { key: "fillColor", label: "Letter", default: "#ffffff" },
      { key: "edgeLight", label: "Halo / shimmer", default: "#ffffff" },
      { key: "reflectColor", label: "Lichtband", default: "#ffffff" },
    ],
  },
]);

/** @deprecated flat list — gebruik FONT_ROLE_CAT_COLOR_SECTIONS */
export const FONT_ROLE_CAT_COLOR_FIELDS = FONT_ROLE_CAT_COLOR_SECTIONS.flatMap((s) => s.fields);

export const FONT_ROLE_PLAIN_COLOR_FIELDS = /** @type {FontRoleColorField[]} */ ([
  { key: "fillColor", label: "Letterkleur", default: "#000000" },
]);

/** Zelfde als font-generator #lab-rij-fill / #lab-rij-glow */
export const FONT_ROLE_RIJ_COLOR_TOGGLES = /** @type {{ key: string, label: string }[]} */ ([
  { key: "useRijFill", label: "Letter = rij-eind" },
  { key: "useRijGlow", label: "Gloed = rij-eind" },
]);

/**
 * @param {unknown} raw
 * @param {string} fallback
 */
export function colorInputValue(raw, fallback) {
  return normalizePreviewHexColor(raw) ?? normalizePreviewHexColor(fallback) ?? fallback;
}

/**
 * @param {string} bgChoice — wit | zwart | rij-N
 * @returns {number}
 */
function rowIndexFromBgChoice(bgChoice) {
  const c = String(bgChoice ?? "").trim();
  const m = /^rij-(\d+)$/.exec(c);
  if (m) return Math.max(0, Number(m[1]) || 0);
  return 0;
}

/**
 * Past fill/glow aan per cat-merge (podium --rij-eind).
 * @param {Record<string, unknown>} typo
 * @param {string} bgChoice
 */
export function resolveRijLinkedColors(typo, bgChoice) {
  const out = { ...typo };
  const row = ROW_BG[rowIndexFromBgChoice(bgChoice)];
  const eind = row?.rij?.["--rij-eind"];
  if (!eind) return out;
  if (out.useRijFill) out.fillColor = eind;
  if (out.useRijGlow) out.glowColor = eind;
  return out;
}

/**
 * @param {HTMLElement} host
 * @param {{
 *   sections?: FontRoleColorSection[],
 *   fields?: FontRoleColorField[],
 *   rijToggles?: { key: string, label: string }[],
 *   state: Record<string, unknown>,
 *   onPick: (key: string, hex: string) => void,
 *   onToggle?: (key: string, checked: boolean) => void,
 *   idPrefix?: string,
 * }} opts
 */
export function mountFontRoleColorControls(host, opts) {
  const { state, onPick, onToggle } = opts;
  const idPrefix = opts.idPrefix ?? "illustrator-font-role";
  const sections = opts.sections?.length
    ? opts.sections
    : opts.fields?.length
      ? [{ fields: opts.fields }]
      : [];
  const root = document.createElement("div");
  root.className = "illustrator-font-role-props__colors";

  /** @param {FontRoleColorField} field */
  function appendColorRow(parent, field) {
    const { key, label, default: def } = field;
    const row = document.createElement("label");
    row.className = "illustrator-preview-props__rij illustrator-font-role-props__color-rij";
    const lab = document.createElement("span");
    lab.className = "illustrator-preview-props__label";
    lab.textContent = label;
    const pickerId = `${idPrefix}-color-${key}`;
    const hexNorm = colorInputValue(state[key], def);
    const kleurRij = document.createElement("div");
    kleurRij.className = "illustrator-preview-props__kleur";
    const picker = document.createElement("input");
    picker.type = "color";
    picker.id = pickerId;
    picker.value = hexNorm;
    picker.setAttribute("aria-label", `${label} — kleurkiezer`);
    const hexInp = document.createElement("input");
    hexInp.type = "text";
    hexInp.id = `${pickerId}-hex`;
    hexInp.className = "illustrator-preview-props__hex";
    hexInp.setAttribute("aria-label", `${label} — hex`);
    hexInp.setAttribute("autocomplete", "off");
    hexInp.setAttribute("spellcheck", "false");
    hexInp.inputMode = "text";
    hexInp.placeholder = "#ffffff";
    hexInp.value = hexNorm;

    const emit = (hex) => {
      const norm = colorInputValue(hex, def);
      picker.value = norm;
      hexInp.value = norm;
      onPick(key, norm);
    };

    picker.addEventListener("input", () => {
      const norm = normalizePreviewHexColor(picker.value);
      if (!norm) return;
      hexInp.value = norm;
      onPick(key, norm);
    });
    const fromHexField = () => {
      const norm = normalizePreviewHexColor(hexInp.value);
      if (!norm) return false;
      picker.value = norm;
      hexInp.value = norm;
      onPick(key, norm);
      return true;
    };
    hexInp.addEventListener("input", () => {
      fromHexField();
    });
    hexInp.addEventListener("change", () => {
      fromHexField();
    });
    hexInp.addEventListener("blur", () => {
      if (!fromHexField()) hexInp.value = picker.value;
    });

    kleurRij.append(picker, hexInp);
    row.append(lab, kleurRij);
    parent.append(row);
  }

  for (const section of sections) {
    const hasTitle = section.title != null && section.title !== "";
    const block = hasTitle ? document.createElement("fieldset") : document.createElement("div");
    block.className = hasTitle
      ? "illustrator-font-role-props__color-sectie"
      : "illustrator-font-role-props__color-sectie illustrator-font-role-props__color-grid";
    if (block instanceof HTMLFieldSetElement && hasTitle) {
      const leg = document.createElement("legend");
      leg.className = "illustrator-font-role-props__color-legend";
      leg.textContent = section.title;
      block.append(leg);
    }
    const gridParent = hasTitle ? document.createElement("div") : block;
    if (hasTitle) {
      gridParent.className = "illustrator-font-role-props__color-grid";
      for (const field of section.fields) {
        appendColorRow(gridParent, field);
      }
      block.append(gridParent);
    } else {
      for (const field of section.fields) {
        appendColorRow(block, field);
      }
    }
    root.append(block);
  }

  const toggles = opts.rijToggles ?? [];
  if (toggles.length && typeof onToggle === "function") {
    const toggleWrap = document.createElement("div");
    toggleWrap.className = "illustrator-font-role-props__color-toggles";
    for (const { key, label } of toggles) {
      const row = document.createElement("label");
      row.className =
        "illustrator-preview-props__rij illustrator-preview-props__rij--check illustrator-font-role-props__color-toggle";
      const inp = document.createElement("input");
      inp.type = "checkbox";
      inp.id = `${idPrefix}-toggle-${key}`;
      inp.checked = Boolean(state[key]);
      inp.addEventListener("change", () => onToggle(key, inp.checked));
      row.append(inp, document.createTextNode(` ${label}`));
      toggleWrap.append(row);
    }
    root.append(toggleWrap);
  }

  host.append(root);
}
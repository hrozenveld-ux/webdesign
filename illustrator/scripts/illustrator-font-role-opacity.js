/* ============================================================
 * module:    illustrator-font-role-opacity
 * doel:      dekking/transparantie (fontart fa-* / font-generator lab-* ) — font-role props
 * exports:   FONT_ROLE_CAT_OPACITY_SECTIONS, mountFontRoleOpacityControls
 * ============================================================ */

/** @typedef {{ key: string, label: string, min: number, max: number, step: number, default: number }} FontRoleOpacityField */

/** @typedef {{ title?: string, fields: FontRoleOpacityField[] }} FontRoleOpacitySection */

/** CAT: zelfde semantiek als font-generator + fontart vul/glas/facet/reflect. */
export const FONT_ROLE_CAT_OPACITY_SECTIONS = /** @type {FontRoleOpacitySection[]} */ ([
  {
    fields: [
      { key: "fontOpacity", label: "Font dekking", min: 0, max: 1, step: 0.01, default: 1 },
      { key: "fillOpacity", label: "Vuldekking", min: 0, max: 0.85, step: 0.01, default: 0 },
      { key: "edgeOpacity", label: "Contourdekking", min: 0, max: 1, step: 0.01, default: 0.55 },
      { key: "glassOpacity", label: "Glasdekking", min: 0, max: 1, step: 0.01, default: 0 },
      { key: "glassBlur", label: "Glasvervaging", min: 0, max: 12, step: 1, default: 0 },
      { key: "facetOpacity", label: "Facet", min: 0, max: 1, step: 0.01, default: 0.36 },
      { key: "reflectStrength", label: "Lichtband", min: 0, max: 1, step: 0.01, default: 0 },
      { key: "mistOpacity", label: "Mist", min: 0, max: 1, step: 0.01, default: 0.22 },
      { key: "haloStrength", label: "Halo", min: 0, max: 1, step: 0.05, default: 0.55 },
      { key: "glowStrength", label: "Gloed", min: 0, max: 1, step: 0.05, default: 0.7 },
    ],
  },
]);

export const FONT_ROLE_PLAIN_OPACITY_FIELDS = /** @type {FontRoleOpacityField[]} */ ([
  { key: "fontOpacity", label: "Totale letterdekking", min: 0, max: 1, step: 0.01, default: 1 },
]);

/** Eerste rij sliders: grootte + vul/font-dekking (font-role props). */
export const FONT_ROLE_FONT_ROW_OPACITY_KEYS = /** @type {const} */ ([
  "fillOpacity",
  "fontOpacity",
]);

/**
 * @param {FontRoleOpacityField[]} fields
 * @param {readonly string[]} keys
 */
export function pickFontRoleOpacityFields(fields, keys) {
  const set = new Set(keys);
  return fields.filter((f) => set.has(f.key));
}

/**
 * @param {FontRoleOpacityField[]} fields
 * @param {readonly string[]} omitKeys
 */
export function omitFontRoleOpacityFields(fields, omitKeys) {
  const set = new Set(omitKeys);
  return fields.filter((f) => !set.has(f.key));
}

/**
 * @param {HTMLElement} host
 * @param {{
 *   sections?: FontRoleOpacitySection[],
 *   fields?: FontRoleOpacityField[],
 *   state: Record<string, unknown>,
 *   onInput: (key: string, value: number) => void,
 *   idPrefix?: string,
 *   compact?: boolean,
 * }} opts
 */
export function mountFontRoleOpacityControls(host, opts) {
  const { state, onInput } = opts;
  const idPrefix = opts.idPrefix ?? "illustrator-font-role";
  const compact = Boolean(opts.compact);
  const sections = opts.sections?.length
    ? opts.sections
    : opts.fields?.length
      ? [{ fields: opts.fields }]
      : [];
  const root = document.createElement("div");
  root.className = compact
    ? "illustrator-font-role-props__font-opacity"
    : "illustrator-font-role-props__opacity";

  /** @param {FontRoleOpacityField} field */
  function appendSlider(parent, field) {
    const { key, label, min, max, step, default: def } = field;
    const row = document.createElement("label");
    row.className = compact
      ? "illustrator-preview-props__rij illustrator-font-role-props__font-slider illustrator-font-role-props__opacity-rij"
      : "illustrator-preview-props__rij illustrator-font-role-props__opacity-rij";
    const lab = document.createElement("span");
    lab.className = "illustrator-preview-props__label";
    lab.textContent = label;
    const inp = document.createElement("input");
    inp.type = "range";
    inp.id = `${idPrefix}-opacity-${key}`;
    inp.min = String(min);
    inp.max = String(max);
    inp.step = String(step);
    const raw = state[key];
    const n = Number(raw);
    inp.value = String(Number.isFinite(n) ? n : def);
    inp.addEventListener("input", () => onInput(key, Number(inp.value)));
    row.append(lab, inp);
    parent.append(row);
  }

  for (const section of sections) {
    if (compact) {
      for (const field of section.fields) {
        appendSlider(root, field);
      }
      continue;
    }
    const block =
      section.title != null && section.title !== ""
        ? document.createElement("fieldset")
        : document.createElement("div");
    block.className = "illustrator-font-role-props__opacity-sectie";
    if (block instanceof HTMLFieldSetElement && section.title) {
      const leg = document.createElement("legend");
      leg.className = "illustrator-font-role-props__opacity-legend";
      leg.textContent = section.title;
      block.append(leg);
    }
    const grid = document.createElement("div");
    grid.className = "illustrator-font-role-props__opacity-grid";
    for (const field of section.fields) {
      appendSlider(grid, field);
    }
    block.append(grid);
    root.append(block);
  }

  if (compact) {
    host.append(...root.children);
    return;
  }

  host.append(root);
}

/**
 * @param {Record<string, unknown>} overrides
 */
export function fontRoleOpacityCss(overrides) {
  const o = Number(overrides.fontOpacity);
  if (!Number.isFinite(o)) return null;
  return String(Math.min(1, Math.max(0, o)));
}
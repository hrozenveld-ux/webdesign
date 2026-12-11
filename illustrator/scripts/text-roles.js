/* ============================================================
 * module:    text-roles
 * doel:      bron-HTML markeren met data-role="kop|sub|txt" → KOP / SubKOP / TXT-stijl
 * gebruik:   <h1 data-role="kop">…</h1> <p data-role="sub">…</p> <p data-role="txt">…</p>
 *            Zonder data-role blijft tekst ongemoeid.
 * exports:   normalizeRole, collectTextRoles, applyTextRoles
 * ============================================================ */

import { labVarsFromTypography } from "./cat-tokens.js";

/** Alleen sub/subkop zijn aliasen; elke andere data-role (incl. site-customs zoals ptxt/mtxt) telt als eigen rol. */
function normalizeRoleRaw(raw) {
  const r = String(raw ?? "").trim().toLowerCase();
  if (r === "subkop") return "sub";
  return r || null;
}

/** @param {string | null | undefined} raw — styleRoles-sleutel of null */
export function normalizeRole(raw) {
  return normalizeRoleRaw(raw);
}


/** @param {string | null | undefined} raw — data-role attribuut (case-insensitive) */
export function dataRoleMatches(raw, want) {
  return String(raw ?? "").trim().toLowerCase() === String(want ?? "").trim().toLowerCase();
}

/**
 * Eerste gemarkeerde tekst per rol, bv. { kop: "Campo Rosas", subkop: "…", txt: "…" }.
 * @param {ParentNode} root
 */
export function collectTextRoles(root) {
  const out = {};
  root.querySelectorAll("[data-role]").forEach((el) => {
    const role = normalizeRole(el.getAttribute("data-role"));
    const text = el.textContent?.trim();
    if (role && text && !(role in out)) out[role] = text;
  });
  return out;
}

/**
 * Eerste tekst voor exacte data-role (case-insensitive), bv. menu / Bedrijfsnaam.
 * @param {ParentNode} root
 * @param {string} dataRole — waarde van data-role attribuut
 */
export function collectTextForDataRole(root, dataRole) {
  const want = String(dataRole ?? "").trim();
  if (!want) return "";
  for (const el of root.querySelectorAll("[data-role]")) {
    if (!dataRoleMatches(el.getAttribute("data-role"), want)) continue;
    const text = el.textContent?.trim();
    if (text) return text;
  }
  return "";
}

/**
 * Zet de lab-stijl van elke rol (config.styleRoles) op alle gemarkeerde elementen.
 * @param {ParentNode} root
 * @param {{ styleRoles?: Record<string, object>, font?: { family?: string, weight?: number } }} config — lab/CAT-export
 */
export function applyTextRoles(root, config) {
  const roles = config?.styleRoles;
  if (!roles) return;
  root.querySelectorAll("[data-role]").forEach((el) => {
    const role = normalizeRole(el.getAttribute("data-role"));
    const typo = role && roles[role];
    if (!typo) return;
    for (const [k, v] of Object.entries(labVarsFromTypography(typo, config.font ?? {}))) {
      el.style.setProperty(k, v);
    }
    el.classList.add(`fontlab-deel--${role}`);
  });
}

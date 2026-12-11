/* ============================================================
 * module:    font-role-standaard
 * doel:      vaste data-role keuzes (illustrator #font-role, i18n)
 * exports:   DEFAULT_DATA_ROLE, STANDARD_DATA_ROLES, sortDataRoles, mergeStandardDataRoles
 * ============================================================ */

/** Standaard data-role voor tekstblokken (div.tekst-div; span alleen inline). */
export const DEFAULT_DATA_ROLE = "txt";

/** Altijd in keuzelijsten (afspraak); site-customs komen via mergeStandardDataRoles. */
export const STANDARD_DATA_ROLES = Object.freeze([
  "kop",
  "sub",
  "txt",
  "bedrijfsnaam",
  "menu",
]);

/** Sort-prio: standaard eerst; subkop e.d. blijven sorteerbaar als site ze levert. */
const PRIO = Object.freeze([
  "kop",
  "sub",
  "subkop",
  "txt",
  "bedrijfsnaam",
  "menu",
]);

/** @param {Iterable<string>} roles */
export function sortDataRoles(roles) {
  const uniq = [...new Set(roles)].filter(Boolean);
  return uniq.sort((a, b) => {
    const al = a.toLowerCase();
    const bl = b.toLowerCase();
    const ia = PRIO.indexOf(al);
    const ib = PRIO.indexOf(bl);
    if (ia >= 0 && ib >= 0) return ia - ib;
    if (ia >= 0) return -1;
    if (ib >= 0) return 1;
    return a.localeCompare(b, "nl");
  });
}

/**
 * Standaard + site-rollen, hoofdletter-ongevoelig ontdubbeld; de schrijfwijze uit de
 * site wint (bv. "Bedrijfsnaam"), zodat de keuzelijst toont wat er in index.php staat.
 * @param {string[]} [found]
 */
export function mergeStandardDataRoles(found = []) {
  /** @type {Map<string, string>} */
  const opLower = new Map();
  for (const r of found) {
    const n = String(r ?? "").trim();
    if (n && !opLower.has(n.toLowerCase())) opLower.set(n.toLowerCase(), n);
  }
  for (const r of STANDARD_DATA_ROLES) if (!opLower.has(r)) opLower.set(r, r);
  return sortDataRoles(opLower.values());
}
/* ============================================================
 * module:    illustrator-kleur-veld
 * doel:      kleurkiezer + hex-invoerveld die met elkaar meelopen.
 *            Het hex-veld accepteert #rgb en #rrggbb (met of zonder #),
 *            meldt alleen geldige waarden door en markeert ongeldige invoer
 *            (aria-invalid). Bij verlaten van een ongeldig veld komt de
 *            laatste geldige kleur terug.
 * exports:   maakKleurVeld, normaliseerHex
 * ============================================================ */

/**
 * "#abc" / "abc" / "#aabbcc" / "aabbcc" → "#aabbcc"; anders null.
 * @param {string} raw @returns {string|null}
 */
export function normaliseerHex(raw) {
  const s = String(raw ?? "").trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{6}$/.test(s)) return `#${s}`;
  if (/^[0-9a-f]{3}$/.test(s)) return `#${[...s].map((c) => c + c).join("")}`;
  return null;
}

/**
 * @param {{ label: string, waarde: string, onKleur: (hex: string) => void, className?: string }} o
 * @returns {{ el: HTMLElement, picker: HTMLInputElement, hex: HTMLInputElement, waarde: () => string, zet: (hex: string) => void, uitschakelen: (uit: boolean) => void }}
 */
export function maakKleurVeld({ label, waarde, onKleur, className = "illustrator-kleur-veld" }) {
  let huidig = normaliseerHex(waarde) ?? "#000000";
  const el = document.createElement("span");
  el.className = className;

  const picker = document.createElement("input");
  picker.type = "color";
  picker.value = huidig;
  picker.setAttribute("aria-label", label);

  const hex = document.createElement("input");
  hex.type = "text";
  hex.className = `${className}__hex`;
  hex.value = huidig;
  hex.maxLength = 7;
  hex.size = 7;
  hex.spellcheck = false;
  hex.autocomplete = "off";
  hex.inputMode = "text";
  hex.pattern = "#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})";
  hex.title = "Hexkleur, bv. #ffffff";
  hex.setAttribute("aria-label", `${label} (hex)`);

  /** @param {string} h */
  function neem(h) {
    huidig = h;
    picker.value = h;
    onKleur(h);
  }

  picker.addEventListener("input", () => {
    hex.value = picker.value.toLowerCase();
    hex.removeAttribute("aria-invalid");
    neem(picker.value.toLowerCase());
  });
  hex.addEventListener("input", () => {
    const h = normaliseerHex(hex.value);
    if (h) {
      hex.removeAttribute("aria-invalid");
      if (h !== huidig) neem(h);
    } else {
      hex.setAttribute("aria-invalid", "true");
    }
  });
  hex.addEventListener("change", () => {
    hex.value = normaliseerHex(hex.value) ?? huidig;
    hex.removeAttribute("aria-invalid");
  });

  el.append(picker, hex);
  return {
    el,
    picker,
    hex,
    waarde: () => huidig,
    zet: (h) => {
      const n = normaliseerHex(h);
      if (!n) return;
      huidig = n;
      picker.value = n;
      hex.value = n;
      hex.removeAttribute("aria-invalid");
    },
    uitschakelen: (uit) => {
      picker.disabled = uit;
      hex.disabled = uit;
    },
  };
}

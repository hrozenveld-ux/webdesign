/* ============================================================
 * module:    cat-tokens
 * doel:      lab/CAT — ruwe params → --lab-* custom properties
 * exports:   strokeColor, labVarsFromTypography
 * ============================================================ */

export function hexToRgb(hex) {
  const h = hex.replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const v = Number.parseInt(n, 16);
  return { r: (v >> 16) & 255, g: (v >> 8) & 255, b: v & 255 };
}

export function strokeColor(hex, opacity) {
  const { r, g, b } = hexToRgb(hex);
  return `rgb(${r} ${g} ${b} / ${Math.min(1, Math.max(0, opacity))})`;
}

/**
 * @param {object} p — typography params (fh, edgeW, …)
 * @param {{ family?: string, weight?: number }} font
 * @returns {Record<string, string>}
 */
/**
 * Alleen vars die .fontlab-sier leest (geen CAT-strokes — sierletter-pad).
 * @param {object} p
 * @param {{ family?: string, weight?: number }} font
 */
export function labVarsForSierTypography(p, font = {}) {
  const family = font.family ?? "system-ui";
  const weight = font.weight ?? 400;
  const spacing = Number(p.letterSpacingEm ?? 0.05);
  return {
    "--lab-font-family": `"${family}", system-ui, sans-serif`,
    "--lab-font-weight": String(weight),
    "--lab-fh": String(p.fh ?? 30),
    "--lab-letter-spacing": `${Number.isFinite(spacing) ? spacing : 0.05}em`,
    "--lab-text-transform": p.uppercase !== false ? "uppercase" : "none",
  };
}

export function labVarsFromTypography(p, font = {}) {
  const family = font.family ?? "system-ui";
  const weight = font.weight ?? 400;
  const halo = Math.min(1, p.haloStrength ?? p.mistOpacity ?? 0.5);
  const spark = Math.min(1, Math.max(0, p.sparkStrength ?? 0));
  const sparkDur = Math.min(40, Math.max(4, Number(p.sparkDur ?? 12)));
  const glintDur = Math.min(48, Math.max(6, Number(p.glintDur ?? sparkDur * 1.33)));
  const prism = Math.min(1, Math.max(0, p.prismStrength ?? 0));
  const glint = Math.min(1, Math.max(0, p.glintStrength ?? 0));
  const bloom = Math.min(1, Math.max(0, p.bloomStrength ?? 0));
  return {
    "--lab-font-family": `"${family}", system-ui, sans-serif`,
    "--lab-font-weight": String(weight),
    "--lab-fh": String(p.fh),
    "--lab-edge-w": String(p.edgeW),
    "--lab-edge-stroke": strokeColor(p.edgeColor, p.edgeOpacity),
    "--lab-halo-strength": String(halo),
    "--lab-edge-light-stroke": strokeColor(p.edgeLight, halo * 0.85),
    "--lab-mist-stroke": strokeColor(p.edgeLight, Math.min(1, halo * 1.1)),
    "--lab-fill-color": p.fillColor,
    "--lab-fill-opacity": String(p.fillOpacity),
    "--lab-mist-w": String(p.mistW),
    "--lab-mist-blur": String(p.mistBlur ?? 3.2),
    "--lab-glow-r": String(p.glowR),
    "--lab-glow-strength": String(p.glowStrength),
    "--lab-glow-color": strokeColor(p.glowColor, Math.max(0.1, p.glowStrength * 0.32)),
    "--lab-glow-color-zacht": strokeColor(
      p.glowColor,
      Math.max(0.05, p.glowStrength * 0.22)
    ),
    "--lab-letter-spacing": `${p.letterSpacingEm}em`,
    "--lab-text-transform": p.uppercase ? "uppercase" : "none",
    "--lab-spark-strength": String(spark),
    "--lab-spark-dur": `${sparkDur}s`,
    "--cat-sheen-cycle": `${sparkDur}s`,
    "--cat-glint-cycle": `${glintDur}s`,
    "--cat-ridge-cycle": `${(sparkDur * 1.2).toFixed(2)}s`,
    "--lab-spark-core": strokeColor(p.edgeLight ?? "#ffffff", Math.min(1, 0.16 + spark * 0.38)),
    "--lab-spark-stroke": strokeColor(p.edgeLight ?? "#ffffff", Math.min(1, 0.07 + spark * 0.18)),
    "--lab-prism-strength": String(prism),
    "--lab-glint-strength": String(glint),
    "--lab-bloom-strength": String(bloom),
  };
}
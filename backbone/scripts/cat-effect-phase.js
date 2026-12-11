/* Lichtgewicht fase per menulink + kanaal (shimmer / glint / prisma / mist) */

export const CAT_EFFECT = {
  SHIMMER: 0,
  GLINT: 1,
  PRISMA: 2,
  MIST: 3,
};

const CHANNEL_BIAS = [0, 0.43, 0.71, 0.22];

/**
 * @param {string} text
 * @param {number} [index]
 * @param {number} [count]
 * @param {number} [channel] — CAT_EFFECT.*
 * @returns {number} 0..1
 */
export function computeCatEffectPhase(text, index = 0, count = 1, channel = 0) {
  const spread = count > 1 ? index / count : 0;
  let h = spread * 0.88 + index * (0.09 + channel * 0.041) + (CHANNEL_BIAS[channel] ?? 0);
  const t = String(text);
  for (let i = 0; i < t.length; i++) {
    h += ((t.charCodeAt(i) + channel * 29) % 71) * 0.0061;
  }
  return h - Math.floor(h);
}

/** @deprecated alias — shimmer-kanaal */
export function computeCatSvgPhase(text, index = 0, count = 1) {
  return computeCatEffectPhase(text, index, count, CAT_EFFECT.SHIMMER);
}

/**
 * Sparkle per woord: 3/4/5 lijnen, vaste hoek + lichte maatspreiding.
 * @param {string} text
 * @param {number} [index]
 */
export function catSparkleSpec(text, index = 0) {
  const gl = computeCatEffectPhase(text, index, 7, CAT_EFFECT.GLINT);
  const pr = computeCatEffectPhase(text, index, 7, CAT_EFFECT.PRISMA);
  const mi = computeCatEffectPhase(text, index, 7, CAT_EFFECT.MIST);
  return {
    arms: 3 + (Math.floor(gl * 97) % 3),
    rot: pr * 180,
    len: 2.25 + mi * 1.15,
    core: 0.32 + gl * 0.22,
    scale: 0.88 + pr * 0.18,
    along: 0.22 + pr * 0.56,
    bottom: mi > 0.5,
  };
}

/** @param {{ arms: number, len: number }} spec */
export function catSparklePathD(spec) {
  const { arms, len } = spec;
  const bits = [];
  for (let i = 0; i < arms; i++) {
    const a = (Math.PI * i) / arms;
    const x = Math.sin(a) * len;
    const y = -Math.cos(a) * len;
    bits.push(`M${(-x).toFixed(2)} ${(-y).toFixed(2)}L${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return bits.join("");
}

/**
 * @param {string} text
 * @param {number} index
 * @param {number} count
 * @param {{ sheenCycle?: number, glintCycle?: number }} [cycles]
 */
export function catEffectPhaseStyle(text, index, count, cycles = {}) {
  const sh = computeCatEffectPhase(text, index, count, CAT_EFFECT.SHIMMER);
  const gl = computeCatEffectPhase(text, index, count, CAT_EFFECT.GLINT);
  const pr = computeCatEffectPhase(text, index, count, CAT_EFFECT.PRISMA);
  const mi = computeCatEffectPhase(text, index, count, CAT_EFFECT.MIST);
  const spark = catSparkleSpec(text, index);
  const sheenBase = Math.max(4, Number(cycles.sheenCycle) || 12);
  const glintBase = Math.max(6, Number(cycles.glintCycle) || 16);
  return [
    `--cat-effect-phase-shimmer:${sh.toFixed(4)}`,
    `--cat-effect-phase-glint:${gl.toFixed(4)}`,
    `--cat-effect-phase-prisma:${pr.toFixed(4)}`,
    `--cat-effect-phase-mist:${mi.toFixed(4)}`,
    `--cat-svg-phase:${sh.toFixed(4)}`,
    `--cat-sheen-dur:${(sheenBase * (0.82 + sh * 0.22)).toFixed(2)}s`,
    `--cat-glint-dur:${(glintBase * (0.85 + gl * 0.28)).toFixed(2)}s`,
    `--cat-sheen-at:${(18 + sh * 64).toFixed(1)}%`,
    `--cat-flare-rot:${spark.rot.toFixed(1)}deg`,
    `--cat-flare-scale:${spark.scale.toFixed(3)}`,
  ].join(";");
}
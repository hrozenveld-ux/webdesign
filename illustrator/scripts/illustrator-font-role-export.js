/* ============================================================
 * module:    illustrator-font-role-export
 * doel:      CSS/JSON-export per data-role (font-generator / fontart-stijl)
 * exports:   buildFontRoleExportCss, buildFontRoleExportJson, buildFontRoleExportBundle
 * ============================================================ */

import { labVarsVoorRol } from "./illustrator-font-role-typo.js";
import { normalizeRole } from "./text-roles.js";

/**
 * @param {string} role
 * @param {Record<string, unknown>} typo
 * @param {{ family?: string, weight?: number, style?: string } | null} font
 */
export function buildFontRoleExportCss(role, typo, font = null) {
  const r = String(role ?? "").trim() || "txt";
  const vars = labVarsVoorRol(typo, font ?? {});
  const lines = [
    `/* Illustrator font-role — data-role="${r}" · glyphs: scripts/cat.css */`,
    `[data-role="${r}"] {`,
  ];
  for (const [k, v] of Object.entries(vars)) {
    if (v == null || v === "") continue;
    lines.push(`  ${k}: ${v};`);
  }
  lines.push("}");
  return lines.join("\n");
}

/**
 * @param {{
 *   role: string,
 *   tekst: string,
 *   preset?: string,
 *   font?: object | null,
 *   overrides?: Record<string, unknown>,
 *   config?: object | null,
 * }} ctx
 */
export function buildFontRoleExportJson(ctx) {
  const role = String(ctx.role ?? "").trim() || "txt";
  const nr = normalizeRole(role) ?? role;
  const overrides = { ...(ctx.overrides ?? {}) };
  const payload = {
    version: 1,
    dataRole: role,
    normalizedRole: nr,
    tekst: String(ctx.tekst ?? ""),
    preset: String(ctx.preset ?? "").trim() || null,
    font: ctx.font ?? null,
    styleRoles: { [nr]: overrides },
    global: ctx.config?.global ?? null,
  };
  return JSON.stringify(payload, null, 2);
}

/** @param {Parameters<typeof buildFontRoleExportJson>[0]} ctx */
export function buildFontRoleExportBundle(ctx) {
  const role = String(ctx.role ?? "").trim() || "txt";
  const nr = normalizeRole(role) ?? role;
  const overrides = { ...(ctx.overrides ?? {}) };
  const css = buildFontRoleExportCss(role, overrides, ctx.font ?? null);
  const json = buildFontRoleExportJson(ctx);
  const combined = `${css}\n\n/* JSON · styleRoles.${nr} */\n${json}`;
  return { css, json, combined };
}
/* ============================================================
 * module:    illustrator-preview-row-hydrate
 * doel:      shadow row — URLs, hero, voorbeeld-layout (examples-pattern)
 * exports:   prepareRowContentForShadow, initRowPreviewRuntime
 * ============================================================ */

import { illustratorUrl } from "./illustrator-url.js";
import { herschrijfSiteUrl } from "./illustrator-row-preview-extract.js";
import { podiumRowStageTokenVars } from "./illustrator-podium-row-refs.js";

/** @typedef {import("./illustrator-podium-row-refs.js").PodiumRowMetrics} PodiumRowMetrics */

/**
 * @param {string} rel @param {string} siteBase
 */
export function absoluteSiteResourceUrl(rel, siteBase) {
  const u = herschrijfSiteUrl(rel, siteBase);
  if (/^https?:\/\//i.test(u) || u.startsWith("data:")) return u;
  return illustratorUrl(u.replace(/^\//, "")).href;
}

/**
 * @param {HTMLElement} container
 * @param {string} siteBase
 */
export function absolutizeRowAssets(container, siteBase) {
  for (const img of container.querySelectorAll("img[src]")) {
    const src = img.getAttribute("src");
    if (src) img.setAttribute("src", absoluteSiteResourceUrl(src, siteBase));
  }
  for (const el of container.querySelectorAll("[srcset]")) {
    const set = el.getAttribute("srcset") || "";
    const next = set
      .split(",")
      .map((part) => {
        const bit = part.trim().split(/\s+/);
        if (!bit[0]) return part;
        return [absoluteSiteResourceUrl(bit[0], siteBase), ...bit.slice(1)].join(" ");
      })
      .join(", ");
    el.setAttribute("srcset", next);
  }
  for (const el of container.querySelectorAll("[style]")) {
    const st = el.getAttribute("style") || "";
    el.setAttribute(
      "style",
      st.replace(/url\(\s*['"]?([^'")]+)['"]?\s*\)/gi, (_m, raw) =>
        `url("${absoluteSiteResourceUrl(raw, siteBase).replace(/"/g, "%22")}")`,
      ),
    );
  }
  for (const el of container.querySelectorAll("[data-podium-hero-beelden]")) {
    const raw = el.getAttribute("data-podium-hero-beelden") || "";
    const urls = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((u) => absoluteSiteResourceUrl(u, siteBase));
    if (urls.length) el.setAttribute("data-podium-hero-beelden", urls.join(","));
  }
}

/**
 * @param {HTMLElement} container
 * @param {string} siteBase
 */
export function hydrateHeroBeelden(container, siteBase) {
  for (const el of container.querySelectorAll("[data-podium-hero-beelden], [data-podium-hero]")) {
    if (!(el instanceof HTMLElement)) continue;
    const raw = el.getAttribute("data-podium-hero-beelden") || "";
    const beelden = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((u) => absoluteSiteResourceUrl(u, siteBase));
    if (!beelden.length) continue;

    el.classList.add("podium-hero");
    if (el.querySelector(".podium-hero__bg")) continue;

    const bg = document.createElement("div");
    bg.className = "podium-hero__bg is-zichtbaar";
    bg.setAttribute("aria-hidden", "true");
    const url = beelden[0].replace(/'/g, "%27");
    bg.style.backgroundImage = `url('${url}')`;
    bg.style.backgroundSize = "cover";
    bg.style.backgroundPosition = "center";
    el.prepend(bg);
  }
}

/**
 * @param {ParentNode} root
 */
export async function initRowPreviewRuntime(root) {
  try {
    const { initPodiumHero } = await import("./hero.js");
    initPodiumHero(root);
  } catch (err) {
    console.warn("illustrator-preview-row: hero.js", err);
  }
}

/**
 * @param {ShadowRoot} shadow
 * @param {string} siteBase
 */
export function ensureShadowSiteBase(shadow, siteBase) {
  let base = shadow.querySelector("base[data-illustrator-site]");
  const href = illustratorUrl(siteBase.replace(/^\//, "")).href;
  if (!base) {
    base = document.createElement("base");
    base.dataset.illustratorSite = "1";
    shadow.insertBefore(base, shadow.firstChild);
  }
  base.href = href;
}

/**
 * @param {HTMLElement} el
 * @param {PodiumRowMetrics} metrics
 */
export function applyPodiumRowTemplateTokens(el) {
  const vars = podiumRowStageTokenVars();
  for (const [k, v] of Object.entries(vars)) {
    el.style.setProperty(k, v);
  }
}

/**
 * @param {object} opts
 * @param {ShadowRoot} opts.shadow
 * @param {HTMLElement} opts.rowContent
 * @param {HTMLElement} opts.podiumRow
 * @param {string} opts.siteBase
 * @param {string} opts.html
 * @param {PodiumRowMetrics} opts.metrics
 * @returns {HTMLElement} voorbeeld-host
 */
export function prepareRowContentForShadow({ shadow, rowContent, podiumRow, siteBase, html, metrics }) {
  ensureShadowSiteBase(shadow, siteBase);

  podiumRow.style.removeProperty("aspect-ratio");
  podiumRow.style.removeProperty("--preview-row-aspect");
  podiumRow.style.height = "auto";
  podiumRow.style.minHeight = "0";

  const wrap = document.createElement("div");
  wrap.className = "illustrator-preview__row-scale";
  const voorbeeld = document.createElement("div");
  voorbeeld.className = "illustrator-preview__voorbeeld-inhoud voorbeeld-inhoud--site";
  voorbeeld.innerHTML = html;

  applyPodiumRowTemplateTokens(voorbeeld);
  absolutizeRowAssets(voorbeeld, siteBase);
  hydrateHeroBeelden(voorbeeld, siteBase);

  wrap.append(voorbeeld);
  rowContent.replaceChildren(wrap);

  return voorbeeld;
}
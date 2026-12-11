/* Site-start: CAM-menubalk op podium (na examples → Naar site). */

import { mountCamSjabloon, initCam } from "./cam.js?v=27";
import { initCat } from "./cat-config.js";
import { applyPodiumRowsData, getMenuLabels, getPodiumRows, loadPodiumRows } from "./cat-rows.js";

const PODIUM_FALLBACK = {
  menuLabels: ["Home", "Gids", "Acties", "Contact"],
  rows: [
    { id: "s1", rijTokens: { "--rij-bg": "#1c1f26", "--rij-eind": "#f5c542", "--rij-inhoud": "#c8cdd6" } },
    { id: "s2", rijTokens: { "--rij-bg": "#f3efe6", "--rij-eind": "#1a1510", "--rij-inhoud": "#3d342c" } },
    { id: "s3", rijTokens: { "--rij-bg": "#062848", "--rij-eind": "#f3efe6", "--rij-inhoud": "#e8ecf2" } },
    { id: "s4", rijTokens: { "--rij-bg": "#ebe6dc", "--rij-eind": "#1a1510", "--rij-inhoud": "#3d342c" } },
  ],
};

async function laadPodium() {
  await loadPodiumRows().catch(() => applyPodiumRowsData(PODIUM_FALLBACK));
}

/** Uit &lt;meta name="cat-preset"&gt; (examples → Naar site) of fallback kristal. */
export function catConfigUrlFromDocument(doc = document) {
  const raw = doc.querySelector('meta[name="cat-preset"]')?.getAttribute("content") ?? "kristal";
  const slug = String(raw)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 32);
  const safe = /^[a-z0-9]/.test(slug) ? slug : "kristal";
  return new URL(`./cat-config.${safe}.json`, import.meta.url);
}

function sectieIds(doc = document) {
  const host = doc.getElementById("cam-sjabloon")?.parentElement;
  return [...(host ?? doc).querySelectorAll(host ? ":scope > .sectie" : ".sectie")]
    .map((s) => s.id)
    .filter(Boolean);
}

function menuLabelsUitPagina(doc = document) {
  const tpl = doc.getElementById("cam-sjabloon") ?? doc.getElementById("gelaagd-sjabloon");
  const fromTpl = String(tpl?.dataset?.menuLabels ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return fromTpl.length ? fromTpl : getMenuLabels();
}

/** Stapel/collectie/reels als CAM-sectie zodat het menu per rij opnieuw rijst. */
export function wrapPodiumRijenAlsSecties(doc = document) {
  const host = doc.getElementById("cam-sjabloon")?.parentElement;
  if (!host) return;
  const used = new Set();
  for (const s of host.querySelectorAll(":scope > .sectie[id]")) {
    const m = /^s(\d+)$/.exec(s.id);
    if (m) used.add(Number(m[1]));
  }
  let n = 2;
  const nextId = () => {
    while (used.has(n)) n += 1;
    used.add(n);
    return `s${n++}`;
  };
  for (const el of [...host.children]) {
    if (el.tagName === "TEMPLATE" || el.classList.contains("sectie")) continue;
    if (el.hasAttribute("data-podium-hero")) continue;
    if (el.classList.contains("geen-footer") || el.tagName === "FOOTER") continue;
    if (el.classList.contains("gridshell--voorbeeld")) continue;
    const rij =
      el.classList.contains("gridshell") ||
      el.classList.contains("stapel-wrap") ||
      el.classList.contains("reels") ||
      el.classList.contains("collectie");
    if (!rij) continue;
    const s = doc.createElement("section");
    s.className = "sectie";
    s.id = nextId();
    el.replaceWith(s);
    s.append(el);
  }
}

/** Alleen logobalk (geen nav) + sectietokens */
export async function initCamMenuLogoOnly() {
  if (!document.getElementById("cam-sjabloon") || !document.querySelector(".sectie")) {
    return;
  }
  wrapPodiumRijenAlsSecties(document);
  await laadPodium();
  await initCat(document, { configUrl: catConfigUrlFromDocument(document) });
  initCam(document, { autoRevealFirst: true });
}

/** Logobalk + nav (tekst), CAT rij-tokens kristal */
export async function initCamMenuGelaagd() {
  if (!document.getElementById("cam-sjabloon") || !document.querySelector(".sectie")) {
    return;
  }
  wrapPodiumRijenAlsSecties(document);
  await laadPodium();
  const rowIds = sectieIds();
  mountCamSjabloon(document, {
    menuLabels: menuLabelsUitPagina(),
    rowIds: rowIds.length ? rowIds : getPodiumRows().map((r) => r.id),
    nav: "tekst",
  });
  await initCat(document, { configUrl: catConfigUrlFromDocument(document) });
  initCam(document, { autoRevealFirst: true });
}

/** Gelaagd + glas-fonts (preset kristal-helder) */
export async function initCamMenuGlas() {
  if (!document.getElementById("cam-sjabloon") || !document.querySelector(".sectie")) {
    return;
  }
  wrapPodiumRijenAlsSecties(document);
  const { initCamCat } = await import("./cat-config.js");
  const { ensureCatSvgDefs } = await import("./cat-svg.js");
  const { catPlaceSvgFlares } = await import("./cat-glyphs.js");
  document.body.classList.add("cam--cat-nav");
  document.documentElement.style.setProperty("--cat-render", "svg");
  ensureCatSvgDefs(document);
  await laadPodium();
  const rowIds = sectieIds();
  mountCamSjabloon(document, {
    menuLabels: menuLabelsUitPagina(),
    rowIds: rowIds.length ? rowIds : getPodiumRows().map((r) => r.id),
    nav: "glas",
    catRender: "svg",
  });
  await initCamCat(document, {
    autoRevealFirst: true,
    configUrl: catConfigUrlFromDocument(document),
  });
  catPlaceSvgFlares(document);
}
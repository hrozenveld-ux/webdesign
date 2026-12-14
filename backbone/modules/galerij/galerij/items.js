/* ============================================================
 * module:    galerij/items
 * doel:      items laden (PHP of JSON) en naar gallery-tegels
 * exports:   GALERIJ, haalItems, itemsNaarTegels, itemById
 * gebruikt:  php/galerij.php, data/items.json
 * ============================================================ */

export const GALERIJ = {
  titel: "Galerij",
  hoogte: "beeld",
  info: "onder",
  items: [],
};

const PHP = new URL("php/galerij.php?doen=lijst", import.meta.url);
const JSON_FALLBACK = new URL("data/items.json", import.meta.url);

export async function haalItems() {
  let data = null;
  try {
    data = await leesLijst(PHP);
  } catch {
    data = await leesLijst(JSON_FALLBACK);
  }
  GALERIJ.titel = data.titel || "Galerij";
  GALERIJ.hoogte = data.hoogte === "verhouding" ? "verhouding" : "beeld";
  GALERIJ.info = data.info === "over" ? "over" : "onder";
  GALERIJ.items = Array.isArray(data.items) ? data.items : [];
  return GALERIJ;
}

async function leesLijst(url) {
  const res = await fetch(url);
  const tekst = await res.text();
  let data;
  try {
    data = JSON.parse(tekst);
  } catch {
    throw new Error("geen json");
  }
  if (!res.ok || data?.fout) throw new Error(data?.fout || "lijst");
  if ((data.version | 0) !== 1) throw new Error("versie");
  if (!Array.isArray(data.items)) throw new Error("items");
  return data;
}

/** @param {object} galerij */
export function itemsNaarTegels(galerij = GALERIJ) {
  return galerij.items.map((it) => ({
    id: it.id,
    naam: it.naam || it.id,
    regel: it.regel || "",
    beeld: it.beeld || "",
    hue: Number(it.hue) || 210,
    omschrijving: it.omschrijving || "",
  }));
}

export function itemById(id) {
  return GALERIJ.items.find((x) => x.id === id) ?? null;
}
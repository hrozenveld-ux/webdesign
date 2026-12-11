/* ============================================================
 * module:    webshop/producten
 * doel:      publieke catalogus (sqlite via php, json-fallback)
 * exports:   WINKEL, haalCatalogus, euro, productById
 * gebruikt:  php/webshop.php?doen=catalogus, artikelen/catalogus.json
 * ============================================================ */

export const WINKEL = {
  titel: "Winkel",
  hoogte: "beeld",
  info: "onder",
  categorieen: [{ id: "alles", naam: "Alles" }],
  producten: [],
  partners: [],
  /** @type {{ kostenCent: number, gratisVanafCent: number|null } | null} null = onbekend (geen PHP) */
  verzending: null
};

const PHP = new URL("php/webshop.php?doen=catalogus", import.meta.url);
const JSON_FALLBACK = new URL("artikelen/catalogus.json", import.meta.url);

export async function haalCatalogus() {
  let data = null;
  try {
    data = await leesCatalogus(PHP);
  } catch {
    data = await leesCatalogus(JSON_FALLBACK);
  }
  WINKEL.titel = data.titel || "Winkel";
  WINKEL.hoogte = data.hoogte || "beeld";
  WINKEL.info = data.info || "onder";
  WINKEL.categorieen = Array.isArray(data.categorieen) ? data.categorieen : [{ id: "alles", naam: "Alles" }];
  WINKEL.producten = Array.isArray(data.producten) ? data.producten : [];
  WINKEL.partners = Array.isArray(data.partners) ? data.partners : [];
  WINKEL.verzending = data.verzending && typeof data.verzending === "object" ? data.verzending : null;
  return WINKEL;
}

async function leesCatalogus(url) {
  const res = await fetch(url);
  const tekst = await res.text();
  let data;
  try {
    data = JSON.parse(tekst);
  } catch {
    throw new Error("geen json");
  }
  if (!res.ok || data?.fout) throw new Error(data?.fout || "catalogus");
  if (!Array.isArray(data.producten)) throw new Error("catalogus");
  return data;
}

export function euro(centen) {
  return new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(
    (Number(centen) || 0) / 100
  );
}

/** Verzendkosten bij dit subtotaal (centen), of null als de winkel ze niet kent. */
export function verzendCent(subtotaal) {
  const v = WINKEL.verzending;
  if (!v) return null;
  if (v.gratisVanafCent != null && subtotaal >= v.gratisVanafCent) return 0;
  return Number(v.kostenCent) || 0;
}

export function productById(id) {
  return WINKEL.producten.find((p) => p.id === id) ?? null;
}

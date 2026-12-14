/* ============================================================
 * module:    webshop/partners
 * doel:      partnertegels één keer tussen artikelen (niet eerst, niet naast elkaar)
 * exports:   mengPartners, pasPartnerTitels
 * gebruikt:  —
 * INDEX
 *   mengPartners     [f1]
 *   pasPartnerTitels [f2]
 * ============================================================ */

export function mengPartners(productTegels, partners) {
  // [f1]
  const producten = productTegels ?? [];
  const bron = (partners ?? []).filter((p) => p?.naam && p?.url);
  if (!producten.length || !bron.length) return producten;

  const gekozen = schud(bron).slice(0, producten.length);
  const gaten = schud([...producten.keys()]).slice(0, gekozen.length);
  const na = new Map(gaten.map((i, n) => [i, gekozen[n]]));

  const uit = [];
  producten.forEach((p, i) => {
    uit.push(p);
    const partner = na.get(i);
    if (partner) uit.push(partnerTegel(partner));
  });
  return uit;
}

function partnerTegel(p) {
  return {
    id: "partner:" + p.id,
    soort: "partner",
    thema: p.thema || "",
    naam: p.naam,
    regel: p.regel || "",
    beeld: p.beeld,
    url: p.url
  };
}

function schud(lijst) {
  const a = lijst.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pasPartnerTitels(bak) {
  // [f2]
  const run = () => {
    for (const vak of bak.querySelectorAll(".partner-tegel__naam")) pasTitel(vak);
  };
  run();
  if (document.fonts?.ready) document.fonts.ready.then(run);
  if (bak._partnerFit) bak._partnerFit.disconnect();
  bak._partnerFit = new ResizeObserver(run);
  bak._partnerFit.observe(bak);
}

function pasTitel(vak) {
  const regel = vak.querySelector(".partner-tegel__fit");
  if (!regel) return;
  regel.style.transform = "none";
  const maxW = vak.clientWidth;
  const maxH = vak.clientHeight * 0.82;
  const w = regel.scrollWidth;
  const h = regel.scrollHeight || 1;
  if (maxW < 8 || w < 1) return;
  const s = Math.min(1, maxW / w, maxH > 8 ? maxH / h : 1);
  regel.style.transform = `scale(${s})`;
}

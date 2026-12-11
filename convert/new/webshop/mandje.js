/* ============================================================
 * module:    webshop/mandje
 * doel:      mandje (localStorage), badge, overlay, afrekenen
 * exports:   initMandje, voegToe, toonMandje, toonTerug
 * gebruikt:  overlay.js, producten.js, kern/dom.js
 * INDEX
 *   initMandje  [f1]
 *   voegToe     [f2]
 *   toonMandje  [f3]
 *   toonTerug   [f4]
 * ============================================================ */

import { q, maak } from "../scripts/kern/dom.js";
import { openOverlay, sluitOverlay } from "./overlay.js";
import { euro, productById } from "./producten.js";

const SLEUTEL = "webshop-mandje";
const PHP = new URL("php/webshop.php", import.meta.url);

export function initMandje() {
  // [f1]
  bewaar(laad().filter((r) => productById(r.id)));
  q("[data-mandje-open]")?.addEventListener("click", toonMandje);
}

export function voegToe(id, aantal = 1) {
  // [f2]
  const p = productById(id);
  if (!p) return;
  const regels = laad();
  const bestaand = regels.find((r) => r.id === id);
  if (bestaand) bestaand.aantal = Math.min(99, bestaand.aantal + aantal);
  else regels.push({ id, aantal: Math.min(99, aantal) });
  bewaar(regels);
}

export function toonMandje() {
  // [f3]
  openOverlay((blad) => tekenMandje(blad), { soort: "mandje" });
}

export async function toonTerug(bestelling) {
  // [f4]
  let status = "onbekend";
  let fout = "";
  try {
    const res = await fetch(`${PHP}?doen=status&bestelling=${encodeURIComponent(bestelling)}`);
    const data = await leesJson(res);
    status = data.status ?? "onbekend";
    fout = data.fout ?? "";
    if (status === "paid") bewaar([]);
  } catch (err) {
    fout = err.message;
  }
  openOverlay((blad) => tekenStatus(blad, status, fout), { soort: "mandje" });
  history.replaceState({}, "", location.pathname);
}

function laad() {
  try {
    const ruw = JSON.parse(localStorage.getItem(SLEUTEL) || "[]");
    return Array.isArray(ruw) ? ruw.filter((r) => r?.id && r.aantal > 0) : [];
  } catch {
    return [];
  }
}

function bewaar(regels) {
  localStorage.setItem(SLEUTEL, JSON.stringify(regels));
  tekenBadge();
}

function tekenBadge() {
  const el = q("[data-mandje-aantal]");
  if (!el) return;
  const n = laad().reduce((som, r) => som + r.aantal, 0);
  el.textContent = String(n);
  el.toggleAttribute("hidden", n === 0);
  q("[data-mandje-open]")?.setAttribute("aria-label", n ? `Winkelmandje, ${n} stuks` : "Winkelmandje");
}

function regelsMetProduct() {
  return laad()
    .map((r) => {
      const p = productById(r.id);
      return p ? { ...r, product: p } : null;
    })
    .filter(Boolean);
}

function totaalCent() {
  return regelsMetProduct().reduce((som, r) => som + r.product.prijsCent * r.aantal, 0);
}

function tekenMandje(blad) {
  const regels = regelsMetProduct();
  const kop = maak(
    "div",
    { class: "overlay__kop" },
    maak("h2", { id: "mandje-titel" }, "Winkelmandje"),
    maak("button", { type: "button", class: "knop knop--stil", "data-overlay-focus": "" }, "Sluiten")
  );
  kop.lastChild.addEventListener("click", sluitOverlay);

  const lijst = maak("ul", { class: "paneel__lijst" });
  if (!regels.length) {
    lijst.append(maak("li", { class: "mandje-regel__leeg" }, "Nog niets gekozen"));
  } else {
    for (const r of regels) lijst.append(tekenRegel(r));
  }

  const voet = maak("div", { class: "paneel__voet" });
  if (regels.length) {
    voet.append(
      maak("div", { class: "mandje__totaal" }, maak("span", {}, "Totaal"), maak("span", {}, euro(totaalCent())))
    );
    const form = maak("div", { class: "mandje__form" });
    const naam = veld("Naam", "naam", "text");
    const email = veld("E-mail", "email", "email");
    const fout = maak("p", { class: "mandje__fout", hidden: "" });
    const knop = maak("button", { type: "button", class: "knop" }, "Afrekenen");
    knop.addEventListener("click", () => stuurBetaling(naam.input, email.input, knop, fout));
    form.append(naam.wrap, email.wrap, fout, knop);
    voet.append(form);
  }

  blad.setAttribute("role", "dialog");
  blad.setAttribute("aria-modal", "true");
  blad.setAttribute("aria-labelledby", "mandje-titel");
  blad.append(maak("div", { class: "paneel mandje" }, kop, lijst, voet));
}

function tekenRegel(r) {
  const p = r.product;
  const img = p.beeld ? maak("img", { src: p.beeld, alt: "" }) : maak("div");
  const min = maak("button", { type: "button", "aria-label": "Minder" }, "−");
  const plus = maak("button", { type: "button", "aria-label": "Meer" }, "+");
  const weg = maak("button", { type: "button", class: "knop knop--stil" }, "Weg");
  min.addEventListener("click", () => zetAantal(p.id, r.aantal - 1));
  plus.addEventListener("click", () => zetAantal(p.id, r.aantal + 1));
  weg.addEventListener("click", () => zetAantal(p.id, 0));
  return maak(
    "li",
    { class: "mandje-regel" },
    img,
    maak("div", {}, maak("div", { class: "mandje-regel__naam" }, p.naam), maak("div", { class: "mandje-regel__prijs" }, euro(p.prijsCent))),
    maak("div", { class: "stepper" }, min, maak("span", {}, String(r.aantal)), plus, weg)
  );
}

function zetAantal(id, aantal) {
  let regels = laad();
  if (aantal < 1) regels = regels.filter((r) => r.id !== id);
  else {
    const r = regels.find((x) => x.id === id);
    if (r) r.aantal = Math.min(99, aantal);
  }
  bewaar(regels);
  openOverlay((blad) => tekenMandje(blad), { focus: false, soort: "mandje" });
}

function veld(label, name, type) {
  const input = maak("input", { id: `mandje-${name}`, name, type, required: "", autocomplete: name === "email" ? "email" : "name" });
  const wrap = maak("label", { class: "veld" }, maak("span", {}, label), input);
  return { wrap, input };
}

function tekenStatus(blad, status, fout) {
  const titel = status === "paid" ? "Bedankt" : "Betaling";
  const tekst =
    status === "paid"
      ? "De betaling is gelukt. Je mandje is leeg."
      : status === "open" || status === "pending"
        ? "Betaling wordt verwerkt. Even geduld, of kijk later in je mail."
        : fout || "Betaling niet afgerond.";
  const kop = maak(
    "div",
    { class: "overlay__kop" },
    maak("h2", { id: "mandje-titel" }, titel),
    maak("button", { type: "button", class: "knop knop--stil", "data-overlay-focus": "" }, "Sluiten")
  );
  kop.lastChild.addEventListener("click", sluitOverlay);
  blad.setAttribute("role", "dialog");
  blad.setAttribute("aria-labelledby", "mandje-titel");
  blad.append(maak("div", { class: "paneel mandje" }, kop, maak("p", { class: "overlay__bericht" }, tekst)));
}

async function stuurBetaling(naamIn, emailIn, knop, foutEl) {
  foutEl.hidden = true;
  const naam = naamIn.value.trim();
  const email = emailIn.value.trim();
  if (!naam || !email) {
    toonFout(foutEl, "Vul naam en e-mail in.");
    return;
  }
  knop.disabled = true;
  try {
    const res = await fetch(`${PHP}?doen=betaling`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        naam,
        email,
        regels: laad().map(({ id, aantal }) => ({ id, aantal }))
      })
    });
    const data = await leesJson(res);
    if (!data?.checkoutUrl) throw new Error(data?.fout ?? "Afrekenen lukte niet");
    location.href = data.checkoutUrl;
  } catch (err) {
    knop.disabled = false;
    toonFout(foutEl, err.message);
  }
}

async function leesJson(res) {
  const tekst = await res.text();
  try {
    return JSON.parse(tekst);
  } catch {
    throw new Error("Betalen vraagt PHP op de server.");
  }
}

function toonFout(el, tekst) {
  el.hidden = false;
  el.textContent = tekst;
}

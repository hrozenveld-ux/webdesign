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
import { euro, productById, verzendCent, WINKEL } from "./producten.js";

const SLEUTEL = "webshop-mandje";
const PHP = new URL("php/webshop.php", import.meta.url);

export function initMandje() {
  // [f1]
  // Vaste, onzichtbare meldingsregel buiten het venster: blijft bestaan als het mandje opnieuw
  // getekend wordt, zodat "Aantal … 3" of "… verwijderd" altijd wordt voorgelezen (WCAG 4.1.3).
  if (!q("[data-mandje-melding]")) {
    document.body.append(maak("p", { class: "sr-tekst", role: "status", "data-mandje-melding": "" }));
  }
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
    maak("h2", { id: "mandje-titel", tabindex: "-1" }, "Winkelmandje"),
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
    // Webwinkelregels: alle kosten zichtbaar vóór de bestelling, prijzen inclusief btw.
    const sub = totaalCent();
    const verzend = verzendCent(sub);
    const gratisVanaf = WINKEL.verzending?.gratisVanafCent;
    voet.append(
      maak("div", { class: "mandje__regel" }, maak("span", {}, "Subtotaal"), maak("span", {}, euro(sub))),
      maak(
        "div",
        { class: "mandje__regel" },
        maak("span", {}, "Verzendkosten"),
        maak("span", {}, verzend == null ? "volgt bij afrekenen" : verzend === 0 ? "gratis" : euro(verzend))
      ),
      maak("div", { class: "mandje__totaal" }, maak("span", {}, "Totaal"), maak("span", {}, euro(sub + (verzend ?? 0)))),
      maak(
        "p",
        { class: "mandje__btw" },
        "Alle prijzen zijn inclusief btw." + (verzend && gratisVanaf != null ? ` Gratis verzending vanaf ${euro(gratisVanaf)}.` : "")
      )
    );
    const form = maak("div", { class: "mandje__form" });
    const naam = veld("Naam", "naam", "text", "name");
    const email = veld("E-mail", "email", "email", "email");
    const straat = veld("Straat en huisnummer", "straat", "text", "street-address");
    const postcode = veld("Postcode", "postcode", "text", "postal-code");
    const plaats = veld("Plaats", "plaats", "text", "address-level2");
    const akkoord = maak("input", { type: "checkbox", id: "mandje-akkoord", name: "akkoord", required: "" });
    const akkoordLabel = maak(
      "label",
      { class: "mandje__akkoord", for: "mandje-akkoord" },
      akkoord,
      maak(
        "span",
        {},
        "Ik ga akkoord met de ",
        maak("a", { href: "voorwaarden.html", target: "_blank", rel: "noopener" }, "algemene voorwaarden (opent in nieuw venster)"),
        " en heb de informatie over het ",
        maak("a", { href: "herroepen.html", target: "_blank", rel: "noopener" }, "herroepingsrecht (opent in nieuw venster)"),
        " gelezen."
      )
    );
    // role="alert": de foutmelding wordt direct voorgelezen (WCAG 3.3.1 / 4.1.3).
    const fout = maak("p", { class: "mandje__fout", id: "mandje-fout", role: "alert", hidden: "" });
    // Knoptekst volgens de wet: duidelijk dat bestellen een betalingsverplichting meebrengt.
    const knop = maak("button", { type: "button", class: "knop" }, "Bestellen en betalen");
    const velden = { naam: naam.input, email: email.input, straat: straat.input, postcode: postcode.input, plaats: plaats.input, akkoord };
    knop.addEventListener("click", () => stuurBetaling(velden, knop, fout));
    form.append(
      maak("fieldset", { class: "mandje__groep" }, maak("legend", {}, "Je gegevens"), naam.wrap, email.wrap),
      maak("fieldset", { class: "mandje__groep" }, maak("legend", {}, "Afleveradres"), straat.wrap, postcode.wrap, plaats.wrap),
      akkoordLabel,
      fout,
      knop
    );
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
  // Knopnamen noemen het product (WCAG 2.4.6 / 2.5.3: zichtbare tekst "Weg" zit in de naam).
  const min = maak("button", { type: "button", "aria-label": `Minder ${p.naam}`, "data-knop": "min" }, "−");
  const plus = maak("button", { type: "button", "aria-label": `Meer ${p.naam}`, "data-knop": "plus" }, "+");
  const weg = maak("button", { type: "button", class: "knop knop--stil", "aria-label": `Weg: ${p.naam} verwijderen`, "data-knop": "weg" }, "Weg");
  min.addEventListener("click", () => zetAantal(p.id, r.aantal - 1, "min"));
  plus.addEventListener("click", () => zetAantal(p.id, r.aantal + 1, "plus"));
  weg.addEventListener("click", () => zetAantal(p.id, 0, "weg"));
  return maak(
    "li",
    { class: "mandje-regel", "data-regel": p.id },
    img,
    maak("div", {}, maak("div", { class: "mandje-regel__naam" }, p.naam), maak("div", { class: "mandje-regel__prijs" }, euro(p.prijsCent))),
    maak("div", { class: "stepper" }, min, maak("span", { "aria-label": `Aantal ${r.aantal}` }, String(r.aantal)), plus, weg)
  );
}

function zetAantal(id, aantal, knopSoort = "") {
  let regels = laad();
  const naam = productById(id)?.naam ?? "";
  if (aantal < 1) regels = regels.filter((r) => r.id !== id);
  else {
    const r = regels.find((x) => x.id === id);
    if (r) r.aantal = Math.min(99, aantal);
  }
  bewaar(regels);
  openOverlay((blad) => tekenMandje(blad), { focus: false, soort: "mandje" });
  // Focus terug op dezelfde knop van hetzelfde product (WCAG 2.4.3); is de regel weg, dan
  // naar de titel van het mandje, zodat het toetsenbord niet bovenaan de pagina belandt.
  const regel = document.querySelector(`[data-regel="${CSS.escape(id)}"]`);
  const doel = (regel && knopSoort && regel.querySelector(`[data-knop="${knopSoort}"]`)) || document.getElementById("mandje-titel");
  doel?.focus();
  meld(aantal < 1 ? `${naam} verwijderd` : `Aantal ${naam}: ${Math.min(99, aantal)}`);
}

function meld(tekst) {
  const el = q("[data-mandje-melding]");
  if (!el) return;
  el.textContent = "";
  // Leeg en opnieuw vullen: zo leest de schermlezer ook twee keer dezelfde tekst voor.
  setTimeout(() => (el.textContent = tekst), 50);
}

function veld(label, name, type, autocomplete) {
  const input = maak("input", { id: `mandje-${name}`, name, type, required: "", autocomplete });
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

async function stuurBetaling(v, knop, foutEl) {
  foutEl.hidden = true;
  const { naam: naamIn, email: emailIn } = v;
  const naam = naamIn.value.trim();
  const email = emailIn.value.trim();
  const straat = v.straat.value.trim();
  const postcode = v.postcode.value.trim().toUpperCase();
  const plaats = v.plaats.value.trim();
  // Per veld aangeven wat er mis is (WCAG 3.3.1): aria-invalid + verwijzing naar de melding,
  // en de focus naar het eerste veld dat aandacht nodig heeft.
  const fouten = [];
  for (const [veldIn, ok, tekst] of [
    [naamIn, Boolean(naam), "Vul je naam in."],
    [emailIn, Boolean(email) && emailIn.checkValidity(), email ? "Vul een geldig e-mailadres in, bijvoorbeeld naam@voorbeeld.nl." : "Vul je e-mailadres in."],
    [v.straat, straat.length >= 3, "Vul straat en huisnummer in."],
    [v.postcode, /^[0-9A-Z][0-9A-Z \-]{2,9}$/.test(postcode), postcode ? "Vul een geldige postcode in, bijvoorbeeld 1234 AB." : "Vul je postcode in."],
    [v.plaats, plaats.length >= 2, "Vul je plaats in."],
    [v.akkoord, v.akkoord.checked, "Ga akkoord met de algemene voorwaarden om te bestellen."]
  ]) {
    veldIn.toggleAttribute("aria-invalid", !ok);
    if (ok) veldIn.removeAttribute("aria-describedby");
    else {
      veldIn.setAttribute("aria-invalid", "true");
      veldIn.setAttribute("aria-describedby", foutEl.id);
      fouten.push([veldIn, tekst]);
    }
  }
  if (fouten.length) {
    toonFout(foutEl, fouten.map(([, t]) => t).join(" "));
    fouten[0][0].focus();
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
        straat,
        postcode,
        plaats,
        akkoord: v.akkoord.checked,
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

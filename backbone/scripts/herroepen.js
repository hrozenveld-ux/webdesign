/* ============================================================
 * module:    herroepen
 * doel:      online herroepingsfunctie ("herroepingsknop", EU-richtlijn 2023/2673)
 *            stap 1: "Overeenkomst hier herroepen" → formulier
 *            stap 2: "Herroeping bevestigen" → webshop/php/webshop.php?doen=herroepen
 *            → ontvangstbevestiging op het scherm (datum + tijd) en per e-mail
 * gebruikt:  herroepen.html ([data-herroepen])
 * Toegankelijk: aria-expanded, fouten met role="alert" + aria-invalid + focus, uitkomst met role="status".
 * ============================================================ */

const ENDPOINT = new URL("../webshop/php/webshop.php?doen=herroepen", import.meta.url);

for (const bak of document.querySelectorAll("[data-herroepen]")) init(bak);

function init(bak) {
  const start = bak.querySelector("[data-herroepen-start]");
  const form = bak.querySelector("form");
  const fout = bak.querySelector("#herroepen-fout");
  const klaar = bak.querySelector("[data-herroepen-klaar]");
  if (!start || !form || !fout || !klaar) return;

  start.addEventListener("click", () => {
    const open = start.getAttribute("aria-expanded") === "true";
    start.setAttribute("aria-expanded", open ? "false" : "true");
    form.hidden = open;
    if (!open) form.querySelector("input")?.focus();
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    fout.hidden = true;
    const v = (n) => /** @type {HTMLInputElement} */ (form.elements.namedItem(n));
    const fouten = [];
    for (const [naam, ok, tekst] of [
      ["naam", v("naam").value.trim().length >= 2, "Vul je naam in."],
      ["email", Boolean(v("email").value.trim()) && v("email").checkValidity(), "Vul een geldig e-mailadres in."],
      ["bestelling", v("bestelling").value.trim().length > 0, "Vul je bestelnummer in."]
    ]) {
      const el = v(naam);
      if (ok) {
        el.removeAttribute("aria-invalid");
        el.removeAttribute("aria-describedby");
      } else {
        el.setAttribute("aria-invalid", "true");
        el.setAttribute("aria-describedby", fout.id);
        fouten.push([el, tekst]);
      }
    }
    if (fouten.length) {
      toon(fout, fouten.map(([, t]) => t).join(" "));
      fouten[0][0].focus();
      return;
    }
    const knop = form.querySelector('button[type="submit"]');
    knop.disabled = true;
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          naam: v("naam").value.trim(),
          email: v("email").value.trim(),
          bestelling: v("bestelling").value.trim(),
          toelichting: v("toelichting").value.trim(),
          website: v("website").value
        })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) throw new Error(data?.fout || "");
      const tijd = new Intl.DateTimeFormat("nl-NL", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Amsterdam" }).format(new Date(data.ontvangen));
      form.hidden = true;
      start.hidden = true;
      klaar.hidden = false;
      klaar.textContent =
        `Je herroeping is ontvangen op ${tijd} (kenmerk ${data.nummer}). ` +
        (data.mail ? "Je krijgt een bevestiging per e-mail." : `We konden geen bevestigingsmail sturen; bewaar dit kenmerk of mail ons op ${bak.dataset.mail}.`);
      klaar.focus();
    } catch (err) {
      knop.disabled = false;
      toon(fout, err.message || `Online herroepen lukt nu niet. Mail je herroeping (met het modelformulier hieronder) naar ${bak.dataset.mail}.`);
    }
  });
}

function toon(el, tekst) {
  el.hidden = false;
  el.textContent = tekst;
}

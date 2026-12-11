/* ============================================================
 * module:    contact
 * doel:      contactformulier in rij PR7 → php/contact.php
 * gebruikt:  index.php ([data-contact]); teksten uit de verborgen [data-contact-msg]-spans
 *            (tekst-id's PR7-msg-…), zodat ze via de taalbestanden vertaald worden.
 * spam:      token pas bij de eerste focus ophalen (tijdcontrole op de server), honeypot "website".
 * WCAG:      fout per veld via aria-invalid + aria-describedby, samenvatting in role="alert",
 *            focus naar het eerste foute veld; succes in role="status" en focus daarheen.
 * ============================================================ */

const BASIS = new URL("../php/contact.php", import.meta.url);
const MIN_MS = 3200; // iets ruimer dan de 3 s op de server

for (const form of document.querySelectorAll("form[data-contact]")) init(/** @type {HTMLFormElement} */ (form));

function init(form) {
  const alert = form.querySelector("[data-contact-alert]");
  const status = form.querySelector("[data-contact-status]");
  const knop = form.querySelector('button[type="submit"]');
  const msg = (k) => form.querySelector(`[data-contact-msg="${k}"]`)?.textContent?.trim() || "";
  /** @type {{waarde: string, sinds: number} | null} */
  let token = null;
  /** @type {Promise<void> | null} */
  let bezig = null;

  const haalToken = () => {
    bezig ??= fetch(new URL("?doen=token", BASIS), { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("token"))))
      .then((d) => {
        token = { waarde: String(d.token || ""), sinds: Date.now() };
      })
      .catch(() => {
        token = null;
      })
      .finally(() => {
        bezig = null;
      });
    return bezig;
  };
  form.addEventListener("focusin", () => {
    if (!token) void haalToken();
  });

  const velden = {
    naam: (v) => v.trim().length >= 2 && v.trim().length <= 80,
    email: (v, el) => v.trim() !== "" && el.checkValidity(),
    bericht: (v) => v.trim().length >= 10 && v.trim().length <= 3000
  };

  const veld = (n) => /** @type {HTMLInputElement} */ (form.elements.namedItem(n));

  function markeer(naam, fout) {
    const el = veld(naam);
    const uitleg = form.querySelector(`#contact-${naam}-fout`);
    if (fout) el.setAttribute("aria-invalid", "true");
    else el.removeAttribute("aria-invalid");
    if (uitleg) uitleg.hidden = !fout;
  }

  // Na een fout direct weer goedkeuren zodra het klopt (niet al tijdens het eerste typen afkeuren).
  for (const naam of Object.keys(velden)) {
    veld(naam).addEventListener("input", () => {
      if (veld(naam).getAttribute("aria-invalid") === "true" && velden[naam](veld(naam).value, veld(naam))) markeer(naam, false);
    });
  }

  function meld(el, tekst, focus = false) {
    el.textContent = "";
    // Leeg en opnieuw vullen: zo leest een schermlezer dezelfde melding ook een tweede keer voor.
    // Focus pas na het vullen: een lege melding is verborgen (:empty) en kan geen focus krijgen.
    requestAnimationFrame(() => {
      el.textContent = tekst;
      if (focus) el.focus();
    });
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    alert.textContent = "";
    status.textContent = "";

    let eerste = null;
    for (const [naam, ok] of Object.entries(velden)) {
      const goed = ok(veld(naam).value, veld(naam));
      markeer(naam, !goed);
      if (!goed && !eerste) eerste = veld(naam);
    }
    if (eerste) {
      meld(alert, msg("velden"));
      eerste.focus();
      return;
    }

    knop.disabled = true;
    knop.setAttribute("aria-busy", "true");
    meld(status, msg("bezig"));
    try {
      const verstuur = async () => {
        if (!token) await haalToken();
        if (!token) throw new Error("stuk");
        const wacht = MIN_MS - (Date.now() - token.sinds);
        if (wacht > 0) await new Promise((r) => setTimeout(r, wacht));
        return fetch(new URL("?doen=versturen", BASIS), {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            naam: veld("naam").value.trim(),
            email: veld("email").value.trim(),
            bericht: veld("bericht").value.trim(),
            website: veld("website").value,
            token: token.waarde
          })
        });
      };
      let res = await verstuur();
      let data = await res.json().catch(() => ({}));
      if (data.fout === "token") {
        // Token verlopen (pagina lang open): één keer opnieuw met een vers token.
        token = null;
        res = await verstuur();
        data = await res.json().catch(() => ({}));
      }
      if (res.ok && data.ok) {
        form.reset();
        token = null;
        meld(status, msg("ok"), true);
        return;
      }
      if (data.veld && data.veld in velden) {
        markeer(data.veld, true);
        status.textContent = "";
        meld(alert, msg("velden"));
        veld(data.veld).focus();
        return;
      }
      throw new Error(data.fout === "vaak" ? "vaak" : "stuk");
    } catch (err) {
      status.textContent = "";
      meld(alert, msg(err instanceof Error && err.message === "vaak" ? "vaak" : "stuk"));
    } finally {
      knop.disabled = false;
      knop.removeAttribute("aria-busy");
    }
  });
}

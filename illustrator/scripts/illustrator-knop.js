/* ============================================================
 * module:    illustrator-knop
 * doel:      paneel "Knopstijl": uniforme knoppen per site. Een knopstijl regelt
 *            alles van een knop (tekst, vlak, rand, hoek, ruimte, min. maat, hover,
 *            focus) en staat als @knop-blok in websites/<site>/scripts/dataroles.css.
 *            Knoppen kiezen hun stijl met data-knop="<naam>"; de tekst erin heeft
 *            geen data-role en erft van de knop.
 *            Links: #knop-stijl (keuzelijst). Rechts: voorbeeld op drie ondergronden
 *            (normaal, hover, focus), instellingen, contrastindicator (WCAG) en de
 *            knoppen van de site (tekst bewerken, stijl toewijzen).
 * exports:   initKnopPaneel
 * events:    luistert op illustrator:picker, illustrator:right-pane, illustrator:site-index
 * ============================================================ */

import { getPickerState } from "./illustrator-picker.js";
import { laadSiteIndexHtml, meldSiteIndexGewijzigd } from "./illustrator-sites.js";
import { runIllustratorApply, saveKnopStijlOnSite, knopToewijzenOnSite, saveTekstOnSite } from "./illustrator-apply.js";
import { siteUrl } from "./illustrator-url.js";
import { maakKleurVeld } from "./illustrator-kleur-veld.js";
import {
  KNOP_STANDAARD,
  ONDERGRONDEN,
  knopCss,
  leesKnopStijlen,
  fontsUit,
  fontFaceVan,
  knopContrast,
  kloonStijl,
} from "./illustrator-knop-css.js";

const NIEUW = "__nieuw";
const VOORBEELD = "ill-voorbeeld";

/** @param {number} n @param {number} [dec] */
function nl(n, dec = 2) {
  return Number(n).toFixed(dec).replace(".", ",");
}

/** @param {string} tag @param {string} [cls] @param {string} [tekst] */
function maak(tag, cls = "", tekst = "") {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (tekst) el.textContent = tekst;
  return el;
}

/** dataroles.css van de site (zonder cache). @param {string} siteId */
async function laadDataroles(siteId) {
  try {
    const r = await fetch(siteUrl(`${siteId}/scripts/dataroles.css`).href, { cache: "no-store" });
    return r.ok ? await r.text() : "";
  } catch {
    return "";
  }
}

/** @font-face met url's relatief aan de site (../multimedia → absolute site-url). @param {string} face @param {string} siteId */
function faceVoorIllustrator(face, siteId) {
  return face.replace(/url\(\s*(["']?)\.\.\/([^"')]+)\1\s*\)/gi, (_, q, pad) => `url("${siteUrl(`${siteId}/${pad}`).href}")`);
}

/**
 * Keuze bij een met de hand gewijzigd knopblok.
 * @param {string} naam @returns {Promise<"samenvoegen" | "overschrijven" | null>}
 */
function vraagConflict(naam) {
  return new Promise((resolve) => {
    const dlg = /** @type {HTMLDialogElement} */ (maak("dialog", "illustrator-knop__dialoog"));
    const kop = maak("p", "illustrator-knop__dialoog-kop", `Knopstijl "${naam}" is met de hand gewijzigd`);
    const uitleg = maak(
      "p",
      "",
      "Handwerk behouden: het paneel schrijft de regels opnieuw, alles na /* handmatig */ blijft staan (en wint). " +
        "Overschrijven: het hele blok wordt vervangen. Er wordt altijd een backup gemaakt.",
    );
    const acties = maak("div", "illustrator-knop__acties");
    for (const [k, t] of [["", "Annuleren"], ["overschrijven", "Overschrijven"], ["samenvoegen", "Handwerk behouden"]]) {
      const b = maak("button", "voorbeeld-meta__code-knop", t);
      b.type = "button";
      b.addEventListener("click", () => dlg.close(k));
      acties.append(b);
    }
    dlg.append(kop, uitleg, acties);
    dlg.addEventListener("close", () => {
      dlg.remove();
      const k = dlg.returnValue;
      resolve(k === "samenvoegen" || k === "overschrijven" ? k : null);
    });
    document.body.append(dlg);
    dlg.showModal();
  });
}

export function initKnopPaneel() {
  const select = /** @type {HTMLSelectElement|null} */ (document.getElementById("knop-stijl"));
  const props = document.getElementById("illustrator-knop-props");
  const voorbeeld = document.getElementById("illustrator-knop-voorbeeld");
  if (!select || !props || !voorbeeld) return;

  let siteId = "";
  let css = "";
  let indexHtml = "";
  /** @type {Array<{ naam: string, stijl: any, handwerk: boolean }>} */
  let stijlen = [];
  let naam = "";
  let stijl = kloonStijl(KNOP_STANDAARD);
  let opgeslagen = "";
  let gen = 0;

  const styleEl = document.createElement("style");
  styleEl.id = "illustrator-knop-voorbeeld-css";
  document.head.append(styleEl);

  /* ---------- keuzelijst ---------- */
  function vulSelect() {
    const vorige = select.value;
    select.replaceChildren();
    const opt = (v, t) => {
      const o = maak("option", "", t);
      o.value = v;
      select.append(o);
    };
    if (!siteId) {
      opt("", "— eerst website —");
      select.disabled = true;
      return;
    }
    select.disabled = false;
    opt("", "— knopstijl —");
    for (const s of stijlen) opt(s.naam, `Knop: ${s.naam}`);
    opt(NIEUW, "+ nieuwe knopstijl");
    select.value = [...select.options].some((o) => o.value === vorige) ? vorige : "";
  }

  /* ---------- laden ---------- */
  async function laad() {
    const g = ++gen;
    siteId = getPickerState().siteId;
    if (!siteId) {
      stijlen = [];
      vulSelect();
      return;
    }
    const [c, html] = await Promise.all([laadDataroles(siteId), laadSiteIndexHtml(siteId)]);
    if (g !== gen) return;
    css = c;
    indexHtml = html ?? "";
    stijlen = leesKnopStijlen(css);
    vulSelect();
    kies();
  }

  function kies() {
    const v = select.value;
    if (!v) return;
    if (v === NIEUW) {
      naam = "";
      stijl = kloonStijl(stijlen[0]?.stijl ?? KNOP_STANDAARD);
      opgeslagen = "";
    } else {
      naam = v;
      stijl = kloonStijl(stijlen.find((s) => s.naam === v)?.stijl);
      opgeslagen = JSON.stringify(stijl);
    }
    bouwProps();
    toon();
  }

  /* ---------- instellingen ---------- */
  /** @type {HTMLButtonElement|null} */
  let opslaanKnop = null;
  /** @type {HTMLElement|null} */
  let statusEl = null;
  /** @type {HTMLElement|null} */
  let contrastEl = null;
  /** @type {HTMLInputElement|null} */
  let naamVeld = null;

  function zetStatus(tekst, { fout = false } = {}) {
    if (!statusEl) return;
    statusEl.textContent = tekst;
    statusEl.classList.toggle("illustrator-knop__status--fout", fout);
  }

  function bouwProps() {
    props.replaceChildren();

    const kop = maak("div", "illustrator-knop__kop");
    if (select.value === NIEUW) {
      const lab = maak("label", "illustrator-knop__veld");
      lab.append(maak("span", "illustrator-preview-props__label", "Naam van de nieuwe stijl"));
      naamVeld = /** @type {HTMLInputElement} */ (maak("input"));
      naamVeld.type = "text";
      naamVeld.placeholder = "bv. secundair";
      naamVeld.pattern = "[a-z][a-z0-9-]{0,30}";
      naamVeld.title = "kleine letters, cijfers en -, beginnend met een letter";
      naamVeld.addEventListener("input", () => {
        naam = naamVeld?.value.trim().toLowerCase() ?? "";
        toon();
      });
      lab.append(naamVeld);
      kop.append(lab);
    } else {
      naamVeld = null;
      const h = maak("p", "illustrator-knop__titel");
      h.append("Knopstijl ", maak("code", "", `data-knop="${naam}"`));
      kop.append(h);
    }
    props.append(kop);

    const fonts = fontsUit(css);
    const gTekst = groep("Tekst");
    keuze(gTekst, "Lettertype", ["system-ui", ...fonts].map((f) => [f, f === "system-ui" ? "Systeemletter" : f]), () => stijl.tekst.font, (v) => (stijl.tekst.font = v));
    schuif(gTekst, "Grootte (× --fh)", 0.3, 4, 0.05, () => stijl.tekst.grootte, (v) => (stijl.tekst.grootte = v));
    keuze(gTekst, "Gewicht", [100, 200, 300, 400, 500, 600, 700, 800, 900].map((w) => [String(w), String(w)]), () => String(stijl.tekst.gewicht), (v) => (stijl.tekst.gewicht = Number(v)));
    kleurVeld(gTekst, "Kleur", () => stijl.tekst.kleur, (v) => (stijl.tekst.kleur = v));
    schuif(gTekst, "Letterafstand (em)", -0.1, 0.5, 0.01, () => stijl.tekst.spatie, (v) => (stijl.tekst.spatie = v));
    vink(gTekst, "Hoofdletters", () => stijl.tekst.hoofdletters, (v) => (stijl.tekst.hoofdletters = v));

    const gVlak = groep("Vlak");
    kleurVeld(gVlak, "Kleur", () => stijl.vlak.kleur, (v) => (stijl.vlak.kleur = v));
    schuif(gVlak, "Dekking", 0, 1, 0.02, () => stijl.vlak.dekking, (v) => (stijl.vlak.dekking = v));
    schuif(gVlak, "Vervaging (× --xw)", 0, 40, 0.5, () => stijl.vlak.blur, (v) => (stijl.vlak.blur = v));
    vink(gVlak, "Volgt het glas van de rij (Glas per rij gaat voor)", () => stijl.vlak.volgtRijGlas, (v) => (stijl.vlak.volgtRijGlas = v));

    const gRand = groep("Rand en hoek");
    schuif(gRand, "Rand (× --fh)", 0, 0.5, 0.01, () => stijl.rand.dikte, (v) => (stijl.rand.dikte = v));
    kleurVeld(gRand, "Randkleur", () => stijl.rand.kleur, (v) => (stijl.rand.kleur = v));
    schuif(gRand, "Randdekking", 0, 1, 0.02, () => stijl.rand.dekking, (v) => (stijl.rand.dekking = v));
    schuif(gRand, "Hoek (× --fh)", 0, 3, 0.05, () => stijl.rand.hoek, (v) => (stijl.rand.hoek = v));

    const gRuimte = groep("Ruimte en maat");
    schuif(gRuimte, "Boven/onder (× --fh)", 0, 3, 0.05, () => stijl.ruimte.y, (v) => (stijl.ruimte.y = v));
    schuif(gRuimte, "Links/rechts (× --fh)", 0, 6, 0.05, () => stijl.ruimte.x, (v) => (stijl.ruimte.x = v));
    schuif(gRuimte, "Min. hoogte (× --xw, nooit < 24px)", 10, 200, 1, () => stijl.ruimte.minHoogte, (v) => (stijl.ruimte.minHoogte = v));

    const gHover = groep("Hover (muis erop)");
    kleurVeld(gHover, "Vlak", () => stijl.hover.vlak, (v) => (stijl.hover.vlak = v));
    kleurVeld(gHover, "Tekst", () => stijl.hover.tekst, (v) => (stijl.hover.tekst = v));

    const gFocus = groep("Focus (toetsenbord)");
    kleurVeld(gFocus, "Ringkleur", () => stijl.focus.kleur, (v) => (stijl.focus.kleur = v));
    schuif(gFocus, "Dikte (× --fh)", 0.05, 0.5, 0.01, () => stijl.focus.dikte, (v) => (stijl.focus.dikte = v));
    schuif(gFocus, "Afstand (× --fh)", 0, 1, 0.05, () => stijl.focus.afstand, (v) => (stijl.focus.afstand = v));

    const gCheck = groep("Contrast (WCAG)");
    keuze(gCheck, "Ondergrond", Object.entries(ONDERGRONDEN).map(([k, o]) => [k, o.label]), () => stijl.ondergrond, (v) => (stijl.ondergrond = v));
    contrastEl = maak("ul", "illustrator-knop__contrast");
    contrastEl.setAttribute("aria-live", "polite");
    gCheck.append(contrastEl);

    const acties = maak("div", "illustrator-knop__acties");
    opslaanKnop = /** @type {HTMLButtonElement} */ (maak("button", "voorbeeld-meta__code-knop", "Opslaan"));
    opslaanKnop.type = "button";
    opslaanKnop.addEventListener("click", () => void opslaan());
    statusEl = maak("span", "illustrator-knop__status");
    statusEl.setAttribute("aria-live", "polite");
    acties.append(opslaanKnop, statusEl);
    props.append(acties);

    if (naam) bouwKnoppenLijst();
  }

  /** @param {string} titel */
  function groep(titel) {
    const f = maak("fieldset", "illustrator-knop__groep");
    f.append(maak("legend", "illustrator-preview-props__label", titel));
    props.append(f);
    return f;
  }

  /** @param {HTMLElement} g @param {string} label @param {HTMLElement} control */
  function rij(g, label, control) {
    const lab = maak("label", "illustrator-knop__veld");
    lab.append(maak("span", "illustrator-preview-props__label", label), control);
    g.append(lab);
    return lab;
  }

  function schuif(g, label, min, max, step, lees, zet) {
    const wrap = maak("span", "illustrator-knop__schuif");
    const r = /** @type {HTMLInputElement} */ (maak("input"));
    r.type = "range";
    Object.assign(r, { min: String(min), max: String(max), step: String(step), value: String(lees()) });
    const uit = maak("output", "", nl(lees(), step < 1 ? 2 : 0));
    r.addEventListener("input", () => {
      zet(Number(r.value));
      uit.textContent = nl(Number(r.value), step < 1 ? 2 : 0);
      toon();
    });
    wrap.append(r, uit);
    rij(g, label, wrap);
  }

  function keuze(g, label, opties, lees, zet) {
    const s = /** @type {HTMLSelectElement} */ (maak("select"));
    for (const [v, t] of opties) {
      const o = maak("option", "", t);
      o.value = v;
      s.append(o);
    }
    s.value = lees();
    s.addEventListener("change", () => {
      zet(s.value);
      toon();
    });
    rij(g, label, s);
  }

  function vink(g, label, lees, zet) {
    const lab = maak("label", "illustrator-knop__vink");
    const c = /** @type {HTMLInputElement} */ (maak("input"));
    c.type = "checkbox";
    c.checked = Boolean(lees());
    c.addEventListener("change", () => {
      zet(c.checked);
      toon();
    });
    lab.append(c, label);
    g.append(lab);
  }

  function kleurVeld(g, label, lees, zet) {
    const v = maakKleurVeld({
      label,
      waarde: lees(),
      onKleur: (hex) => {
        zet(hex);
        toon();
      },
    });
    const wrap = maak("div", "illustrator-knop__veld");
    wrap.append(maak("span", "illustrator-preview-props__label", label), v.el);
    g.append(wrap);
  }

  /* ---------- knoppen van de site ---------- */
  function bouwKnoppenLijst() {
    const doc = new DOMParser().parseFromString(indexHtml, "text/html");
    const knoppen = [...doc.querySelectorAll("[data-knop]")];
    const g = groep(`Knoppen op de site (${knoppen.length})`);
    if (!knoppen.length) {
      g.append(maak("p", "illustrator-knop__hint", "Nog geen knoppen met data-knop in index.php."));
      return;
    }
    const lijst = maak("ul", "illustrator-knop__lijst");
    for (const k of knoppen) {
      const tekstEl = k.querySelector("[id]");
      const id = tekstEl?.id ?? "";
      const rijId = k.closest("section[id], [id^='PR']")?.id ?? "";
      const li = maak("li", "illustrator-knop__item");
      const ik = maak("span", "illustrator-knop__item-plek", rijId ? `#${rijId}` : "");
      const veld = /** @type {HTMLInputElement} */ (maak("input"));
      veld.type = "text";
      veld.value = (tekstEl ?? k).textContent?.trim() ?? "";
      veld.disabled = !id;
      veld.setAttribute("aria-label", `Tekst van knop ${id}`);
      const tekstKnop = /** @type {HTMLButtonElement} */ (maak("button", "voorbeeld-meta__code-knop", "Tekst opslaan"));
      tekstKnop.type = "button";
      tekstKnop.disabled = true;
      const oud = veld.value;
      veld.addEventListener("input", () => (tekstKnop.disabled = !veld.value.trim() || veld.value.trim() === oud));
      tekstKnop.addEventListener("click", () => {
        void runIllustratorApply({
          knop: tekstKnop,
          onStatus: (m, o) => zetStatus(m, o),
          bezigTekst: "Tekst opslaan…",
          run: () => saveTekstOnSite({ site: siteId, id, tekst: veld.value.trim() }),
          opOk: () => {
            zetStatus(`#${id}: tekst opgeslagen.`);
            meldSiteIndexGewijzigd(siteId);
          },
        });
      });
      const huidig = k.getAttribute("data-knop") ?? "";
      li.append(ik, veld, tekstKnop);
      if (huidig === naam) {
        li.append(maak("span", "illustrator-knop__item-stijl", "deze stijl"));
      } else {
        const toewijs = /** @type {HTMLButtonElement} */ (maak("button", "voorbeeld-meta__code-knop", `${huidig} → ${naam}`));
        toewijs.type = "button";
        toewijs.title = `Deze knop krijgt knopstijl "${naam}"`;
        toewijs.disabled = !id || !stijlen.some((s) => s.naam === naam);
        toewijs.addEventListener("click", () => {
          void runIllustratorApply({
            knop: toewijs,
            onStatus: (m, o) => zetStatus(m, o),
            bezigTekst: "Toewijzen…",
            run: () => knopToewijzenOnSite({ site: siteId, id, naam }),
            opOk: () => {
              zetStatus(`#${id}: knopstijl "${naam}".`);
              meldSiteIndexGewijzigd(siteId);
            },
          });
        });
        li.append(toewijs);
      }
      lijst.append(li);
    }
    g.append(lijst);
  }

  /* ---------- voorbeeld + contrast ---------- */
  function voorbeeldTekst() {
    const doc = new DOMParser().parseFromString(indexHtml, "text/html");
    const k = doc.querySelector(`[data-knop="${CSS.escape(naam || "primair")}"]`) ?? doc.querySelector("[data-knop]");
    return k?.textContent?.trim() || "Plan een afspraak";
  }

  function toon() {
    // CSS: echte regels voor de interactieve knop, plus vaste hover/focus-voorbeelden.
    const regels = knopCss(VOORBEELD, stijl).replaceAll(":root ", ".illustrator-knop__voorbeeld ");
    const vast = regels
      .replaceAll(`[data-knop="${VOORBEELD}" i]:hover`, `[data-knop="${VOORBEELD}" i].is-hover`)
      .replaceAll(`[data-knop="${VOORBEELD}" i]:focus-visible`, `[data-knop="${VOORBEELD}" i].is-focus`);
    const face = stijl.tekst.font === "system-ui" ? "" : faceVoorIllustrator(fontFaceVan(css, stijl.tekst.font), siteId);
    styleEl.textContent = `${face}\n${regels}\n${vast}`;

    const tekst = voorbeeldTekst();
    voorbeeld.replaceChildren();
    for (const [k, o] of Object.entries(ONDERGRONDEN)) {
      const tegel = maak("div", `illustrator-knop__tegel illustrator-knop__tegel--${k}`);
      if (k === stijl.ondergrond) tegel.setAttribute("aria-current", "true");
      tegel.append(maak("span", "illustrator-knop__tegel-label", o.label));
      const vlak = maak("div", "illustrator-knop__tegel-vlak");
      if (k === "glas-foto") {
        const [r, g, b] = stijl.vlak.kleur.match(/[0-9a-f]{2}/gi).map((x) => parseInt(x, 16));
        vlak.style.background = `rgb(${r} ${g} ${b} / ${stijl.vlak.dekking})`;
      }
      for (const [cls, label] of [["", "normaal"], ["is-hover", "hover"], ["is-focus", "focus"]]) {
        const cel = maak("span", "illustrator-knop__cel");
        const a = maak("span", cls);
        a.setAttribute("data-knop", VOORBEELD);
        if (!cls) a.tabIndex = 0;
        a.append(maak("span", "", tekst));
        cel.append(a, maak("small", "", label));
        vlak.append(cel);
      }
      tegel.append(vlak);
      voorbeeld.append(tegel);
    }

    if (contrastEl) {
      contrastEl.replaceChildren();
      const c = knopContrast(stijl);
      for (const r of c.regels) {
        const li = maak("li", r.ok ? "is-ok" : "is-fout");
        li.append(maak("span", "illustrator-knop__teken", r.ok ? "✓" : "✗"), `${r.naam}: ${nl(r.waarde)}:1 (minstens ${nl(r.norm, 1)}:1)`);
        contrastEl.append(li);
      }
      const li = maak("li", "is-ok");
      li.append(
        maak("span", "illustrator-knop__teken", "✓"),
        `Aanraakmaat: ${Math.round(stijl.ruimte.minHoogte)}px hoog op een podium van 1000px, nooit minder dan 24px`,
      );
      contrastEl.append(li);
    }

    const geldigeNaam = /^[a-z][a-z0-9-]{0,30}$/.test(naam);
    const bestaat = select.value === NIEUW && stijlen.some((s) => s.naam === naam);
    if (opslaanKnop) opslaanKnop.disabled = !siteId || !geldigeNaam || bestaat || JSON.stringify(stijl) === opgeslagen;
    if (select.value === NIEUW && naam && !geldigeNaam) zetStatus("Naam: kleine letters, cijfers en -, beginnend met een letter.", { fout: true });
    else if (bestaat) zetStatus(`Knopstijl "${naam}" bestaat al.`, { fout: true });
    else if (statusEl?.classList.contains("illustrator-knop__status--fout")) zetStatus("");
  }

  async function opslaan() {
    const site = siteId;
    const n = naam;
    const s = kloonStijl(stijl);
    /** @param {string} [conflict] */
    const run = async (conflict) => {
      const res = await saveKnopStijlOnSite({ site, naam: n, stijl: s, conflict });
      if (res?.conflict && !conflict) {
        const keuze = await vraagConflict(n);
        if (!keuze) return { ok: false, error: "Niet opgeslagen." };
        return run(keuze);
      }
      return res;
    };
    await runIllustratorApply({
      knop: opslaanKnop,
      onStatus: (m, o) => zetStatus(m, o),
      bezigTekst: "Opslaan…",
      run: () => run(),
      opOk: async () => {
        opgeslagen = JSON.stringify(s);
        css = await laadDataroles(site);
        stijlen = leesKnopStijlen(css);
        vulSelect();
        if (select.value !== n) {
          select.value = n;
          naam = n;
          bouwProps();
        }
        zetStatus(`Knopstijl "${n}" opgeslagen in dataroles.css. Herlaad de site om te zien.`);
        meldSiteIndexGewijzigd(site);
      },
    });
    toon();
  }

  select.addEventListener("change", kies);
  window.addEventListener("illustrator:picker", () => {
    if (getPickerState().siteId !== siteId) void laad();
  });
  window.addEventListener("illustrator:site-index", (ev) => {
    const id = /** @type {CustomEvent} */ (ev).detail?.siteId;
    if (id && id === siteId) {
      void laadSiteIndexHtml(id).then((html) => {
        indexHtml = html ?? "";
        if (!select.value || select.value === NIEUW) return;
        const melding = statusEl?.textContent ?? "";
        const fout = Boolean(statusEl?.classList.contains("illustrator-knop__status--fout"));
        bouwProps();
        toon();
        zetStatus(melding, { fout });
      });
    }
  });
  void laad();
}

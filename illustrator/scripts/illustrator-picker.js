/* ============================================================
 * module:    illustrator-picker
 * doel:      UI: #website, #onderdeel, #sjabloon, Toevoegen
 *            Selects zijn definitief en user-owned: features lezen alleen
 *            getPickerState() — nooit #website/#onderdeel disablen, legen
 *            of repopuleren als side-effect van preview/tekst/font-role.
 * exports:   initIllustratorPicker, getPickerState, pasSelectBreedte
 * events:    illustrator:picker (detail = PickerState)
 * ============================================================ */

import { shellEl } from "./illustrator-dom.js";
import { toevoegenAanSite, htmlIsDeployable, runIllustratorApply } from "./illustrator-apply.js";
import {
  laadSites,
  laadOnderdelenVoorSite,
  laadSiteIndexHtml,
  meldSiteIndexGewijzigd,
  vergeetSiteIndex,
} from "./illustrator-sites.js";
import {
  sjabloonById,
  htmlVoorOnderdeel,
  layoutOnderdeelKindVoorSjabloon,
  sanitizeNietHeroRijHtml,
  volgendePodiumRijId,
} from "./illustrator-sjablonen.js";
import { getLayoutProps, applyLayoutPropsToHtml } from "./illustrator-layout-props.js";
import { initLayoutSelect } from "./illustrator-layout-select.js";
import { initModules, isModuleKeuze, moduleToevoegen } from "./illustrator-modules.js";

/**
 * @typedef {{ kind: 'menubalk'|'rij'|'footer', index?: number, id?: string, eigenId?: boolean, label: string }} PickerTarget
 * @typedef {{
 *   siteId: string,
 *   rows: { id: string, label: string }[],
 *   hasMenubalk: boolean,
 *   hasFooter: boolean,
 *   target: PickerTarget|null,
 *   sjabloonId: string
 * }} PickerState
 */

/** @type {PickerState} */
let state = {
  siteId: "",
  rows: [],
  hasMenubalk: false,
  hasFooter: false,
  target: null,
  sjabloonId: "",
};

/** @type {(s: PickerState) => void} */
let onChange = () => {};

/** Snapshot voor andere features — alleen lezen. */
export function getPickerState() {
  return {
    ...state,
    rows: [...state.rows],
    target: state.target ? { ...state.target } : null,
  };
}

export function pasSelectBreedte(sel) {
  if (!sel) return;
  const cs = getComputedStyle(sel);
  const probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = [
    "position:absolute",
    "left:-9999px",
    "top:0",
    "visibility:hidden",
    "white-space:nowrap",
    `font:${cs.font}`,
    `letter-spacing:${cs.letterSpacing}`,
    `text-transform:${cs.textTransform}`,
  ].join(";");
  document.body.append(probe);
  let max = 0;
  for (const o of sel.options) {
    probe.textContent = o.textContent || "";
    max = Math.max(max, probe.offsetWidth);
  }
  probe.remove();
  const pad =
    (parseFloat(cs.paddingLeft) || 0) +
    (parseFloat(cs.paddingRight) || 0) +
    (parseFloat(cs.borderLeftWidth) || 0) +
    (parseFloat(cs.borderRightWidth) || 0) +
    28;
  sel.style.width = `${Math.ceil(max + pad)}px`;
  sel.style.flex = "0 0 auto";
  sel.style.minWidth = "unset";
}

/** @param {{ id: string, label?: string }[]} sites @param {HTMLSelectElement} sel */
function vulWebsiteSelect(sites, sel) {
  if (!sel) return;
  sel.replaceChildren();
  const leeg = document.createElement("option");
  leeg.value = "";
  leeg.textContent = sites.length ? "— website —" : "Geen sites";
  sel.append(leeg);
  for (const s of sites) {
    const o = document.createElement("option");
    o.value = s.id;
    o.textContent = s.label ?? s.id;
    sel.append(o);
  }
  pasSelectBreedte(sel);
}

function bouwOnderdeelOpties(onderdelen) {
  /** @type {{ value: string, label: string, target: PickerTarget }[]} */
  const opts = [];
  if (onderdelen.hasMenubalk) {
    opts.push({
      value: "menubalk",
      label: "Menubalk",
      target: { kind: "menubalk", label: "Menubalk" },
    });
  }
  onderdelen.rows.forEach((row, i) => {
    opts.push({
      value: `rij:${row.id}`,
      label: row.label,
      target: { kind: "rij", index: i + 1, id: row.id, eigenId: row.eigenId !== false, label: row.label },
    });
  });
  if (onderdelen.hasFooter) {
    opts.push({
      value: "footer",
      label: "Footer",
      target: { kind: "footer", label: "Footer" },
    });
  }
  return opts;
}

function leesOnderdeelUitSelect(sel, onderdelen) {
  return bouwOnderdeelOpties(onderdelen).find((o) => o.value === sel.value)?.target ?? null;
}

function zetStatus(el, tekst, { fout = false } = {}) {
  if (!el) return;
  if (!tekst) {
    el.textContent = "";
    el.hidden = true;
    el.classList.remove("voorbeeld-meta__status--fout");
    return;
  }
  el.textContent = tekst;
  el.hidden = false;
  el.classList.toggle("voorbeeld-meta__status--fout", Boolean(fout));
}

function publiceer() {
  onChange(getPickerState());
  window.dispatchEvent(
    new CustomEvent("illustrator:picker", { detail: getPickerState() }),
  );
}

/**
 * @param {ParentNode|null} [_root]
 * @param {{ onChange?: (s: PickerState) => void }} [opts]
 */
export async function initIllustratorPicker(_root = null, opts = {}) {
  onChange = typeof opts.onChange === "function" ? opts.onChange : () => {};

  const siteSel = /** @type {HTMLSelectElement | null} */ (shellEl("website"));
  const onderdeelSel = /** @type {HTMLSelectElement | null} */ (shellEl("onderdeel"));
  const sjabloonSel = shellEl("sjabloon");
  const knop = shellEl("toevoegen");
  const status = shellEl("illustrator-status");
  if (!siteSel || !onderdeelSel || !sjabloonSel) {
    console.error("illustrator-picker: #website, #onderdeel, #sjabloon vereist");
    return getPickerState;
  }

  siteSel.disabled = false;
  siteSel.removeAttribute("disabled");
  onderdeelSel.removeAttribute("disabled");
  // Eenmalig: filesystem-lijst via illustrator-sites.php
  vulWebsiteSelect(await laadSites(), siteSel);

  /** @type {ReturnType<typeof initLayoutSelect>} */
  let layoutSelect = { getSjabloonId: () => "" };
  layoutSelect = initLayoutSelect({
    pasSelectBreedte,
    onSjabloonId: (id) => {
      state.sjabloonId = id;
      publiceer();
    },
  });
  state.sjabloonId = layoutSelect.getSjabloonId();
  // Groep "Modules" (Galerij, Webshop, …) onderaan #sjabloon + paneel rechts.
  void initModules({
    sel: /** @type {HTMLSelectElement} */ (sjabloonSel),
    onStatus: (msg, o) => zetStatus(status, msg, o),
  });

  /**
   * Alleen aanroepen bij website-wissel (of init leeg).
   * Niet na Toevoegen / deploy / andere features.
   */
  function vulOnderdeelSelect(onderdelen) {
    onderdeelSel.replaceChildren();

    if (!state.siteId) {
      const o = document.createElement("option");
      o.value = "";
      o.textContent = "— eerst website —";
      onderdeelSel.append(o);
      onderdeelSel.disabled = true;
      pasSelectBreedte(onderdeelSel);
      return;
    }

    const optsList = bouwOnderdeelOpties(onderdelen);
    if (!optsList.length) {
      const o = document.createElement("option");
      o.value = "";
      o.textContent = "Geen onderdelen in index";
      onderdeelSel.append(o);
      onderdeelSel.disabled = true;
      pasSelectBreedte(onderdeelSel);
      return;
    }

    for (const opt of optsList) {
      const o = document.createElement("option");
      o.value = opt.value;
      o.textContent = opt.label;
      onderdeelSel.append(o);
    }
    onderdeelSel.disabled = false;
    onderdeelSel.removeAttribute("disabled");
    const eersteRij = optsList.find((o) => o.target.kind === "rij");
    onderdeelSel.value = eersteRij?.value ?? optsList[0].value;
    pasSelectBreedte(onderdeelSel);
  }

  let websiteGen = 0;

  async function opWebsiteKeuze() {
    const gen = ++websiteGen;
    const siteId = siteSel.value;
    state.siteId = siteId;
    if (!siteId) {
      state.rows = [];
      state.hasMenubalk = false;
      state.hasFooter = false;
      state.target = null;
      vulOnderdeelSelect({ rows: [], hasMenubalk: false, hasFooter: false });
      publiceer();
      return;
    }
    vergeetSiteIndex(siteId);
    const onderdelen = await laadOnderdelenVoorSite(siteId);
    if (gen !== websiteGen) return;
    state.rows = onderdelen.rows;
    state.hasMenubalk = onderdelen.hasMenubalk;
    state.hasFooter = onderdelen.hasFooter;
    vulOnderdeelSelect(onderdelen);
    state.target = leesOnderdeelUitSelect(onderdeelSel, onderdelen);
    publiceer();
  }

  async function opToevoegen() {
    const site = siteSel.value;
    const sjabloonId = layoutSelect.getSjabloonId();
    const target = state.target;
    const sj = sjabloonById(sjabloonId);

    if (!site) {
      zetStatus(status, "Kies eerst een website.", { fout: true });
      return;
    }
    if (isModuleKeuze(sjabloonId)) {
      await moduleToevoegen(site);
      return;
    }
    if (!sj) {
      zetStatus(status, "Kies een sjabloon.", { fout: true });
      return;
    }
    const verwachtKind = layoutOnderdeelKindVoorSjabloon(sj.id);
    if (!target) {
      zetStatus(status, "Kies een onderdeel (menubalk, rij of footer).", { fout: true });
      return;
    }
    // Rij-sjablonen appenden altijd; zonder bestaande inhoudsrij mag Menubalk/Footer
    // blijven staan (eerste podiumrij bootstrap, bv. site met alleen menu).
    const magRijZonderInhoudsrij = verwachtKind === "rij" && state.rows.length === 0;
    if (target.kind !== verwachtKind && !magRijZonderInhoudsrij) {
      if (verwachtKind === "rij") {
        zetStatus(
          status,
          `Sjabloon «${sj.label}» hoort bij een inhoudsrij — kies Rij 1… (niet Menubalk/Footer).`,
          { fout: true },
        );
      } else {
        const labels = { menubalk: "Menubalk", footer: "Footer", rij: "inhoudsrij" };
        zetStatus(
          status,
          `Sjabloon «${sj.label}» hoort bij ${labels[verwachtKind]} — kies dat onderdeel.`,
          { fout: true },
        );
      }
      return;
    }

    const layout = getLayoutProps();
    let html = sj.html;
    if (layout.sjabloonId === sj.id) {
      html = applyLayoutPropsToHtml(html, sj.id, layout.props);
    }
    html = htmlVoorOnderdeel(html, target);
    let podiumRijId = "";
    if (verwachtKind === "rij") {
      const indexHtml = (await laadSiteIndexHtml(site)) ?? "";
      podiumRijId = volgendePodiumRijId(indexHtml);
      html = sanitizeNietHeroRijHtml(html, sj.id, podiumRijId);
    }
    if (!htmlIsDeployable(html)) {
      zetStatus(status, "Dit sjabloon heeft geen plaatsbare HTML.", { fout: true });
      return;
    }

    await runIllustratorApply({
      knop: knop instanceof HTMLButtonElement ? knop : null,
      onStatus: (msg, opts) => zetStatus(status, msg, opts),
      run: () =>
        toevoegenAanSite({
          site,
          sjabloonId: sj.id,
          html,
          paths: sj.paths,
          css: sj.css,
          inits: sj.inits,
        }),
      opOk: (res) => {
        const rijBit = podiumRijId ? ` · ${podiumRijId}` : "";
        zetStatus(
          status,
          `Toegevoegd aan ${site} · ${target.label}${rijBit} · ${sj.id} · ${res.copied?.length ?? 0} bestanden${bijgewerktBit(res)}`,
        );
        meldSiteIndexGewijzigd(site);
        publiceer();
      },
    });
  }

  siteSel.addEventListener("change", () => {
    void opWebsiteKeuze();
  });
  onderdeelSel.addEventListener("change", () => {
    state.target = leesOnderdeelUitSelect(onderdeelSel, {
      rows: state.rows,
      hasMenubalk: state.hasMenubalk,
      hasFooter: state.hasFooter,
    });
    publiceer();
  });
  knop?.addEventListener("click", () => {
    void opToevoegen();
  });

  vulOnderdeelSelect({ rows: [], hasMenubalk: false, hasFooter: false });
  pasSelectBreedte(siteSel);
  pasSelectBreedte(onderdeelSel);
  publiceer();

  return getPickerState;
}

/**
 * Melding als bestaande sitebestanden zijn vervangen (backup staat in .historie/).
 * @param {{ bijgewerkt?: string[] }} res
 */
function bijgewerktBit(res) {
  const lijst = Array.isArray(res?.bijgewerkt) ? res.bijgewerkt : [];
  return lijst.length ? ` · vervangen (backup in .historie): ${lijst.join(", ")}` : "";
}

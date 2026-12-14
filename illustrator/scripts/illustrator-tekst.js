/* ============================================================
 * module:    illustrator-tekst
 * doel:      tekst-paneel (data-pane="tekst", #tekst-sjabloon): lijst vullen,
 *            live preview + props, Toevoegen (met gekozen data-role + tekst)
 * exports:   initIllustratorTekst
 * ============================================================ */

import { shellEl } from "./illustrator-dom.js";
import { toevoegenAanSite, htmlIsDeployable, runIllustratorApply } from "./illustrator-apply.js";
import { getPickerState, pasSelectBreedte } from "./illustrator-picker.js";
import { meldSiteIndexGewijzigd } from "./illustrator-sites.js";
import { htmlVoorOnderdeel } from "./illustrator-sjablonen.js";
import { vulTekstTemplateSelect, tekstTemplateById } from "./illustrator-panelen.js";
import { initTekstTemplatePreview } from "./illustrator-tekst-preview.js";
import { getRightPaneMode } from "./illustrator-right-pane.js";
import { getFontRoleChoice } from "./illustrator-font-role-select.js";
import {
  initPreviewProps,
  embedPreviewPropsInHtml,
  stampSnippetInstanceIds,
} from "./illustrator-preview-props.js";

const TEKST_DIVS = ".tekst-div[data-role], [data-role].tekst-div";

function zetStatus(el, tekst, { fout = false } = {}) {
  if (!el) return;
  el.textContent = tekst;
  el.hidden = !tekst;
  el.classList.toggle("voorbeeld-meta__status--fout", Boolean(tekst && fout));
}

/** data-role + tekst van de linker Data-role-keuze op de tekst-divs van het sjabloon. */
function metRolEnTekst(html, role, tekst) {
  const raw = String(html ?? "").trim();
  if (!raw) return raw;
  const doc = new DOMParser().parseFromString(raw, "text/html");
  for (const el of doc.querySelectorAll(TEKST_DIVS)) {
    if (role) el.setAttribute("data-role", role);
    el.textContent = tekst;
  }
  return doc.body.innerHTML.trim();
}

export function initIllustratorTekst() {
  const tekstSel = /** @type {HTMLSelectElement | null} */ (shellEl("tekst-sjabloon"));
  const knop = /** @type {HTMLButtonElement | null} */ (shellEl("toevoegen-tekst"));
  const status = shellEl("illustrator-status");
  if (!tekstSel || !knop) {
    throw new Error("illustrator-tekst: #tekst-sjabloon en #toevoegen-tekst vereist");
  }

  /** @type {ReturnType<typeof initTekstTemplatePreview>} */
  let preview = {
    ververs: async () => {},
    applyProps: () => {},
    setPropsActive: () => {},
  };
  const propsApi = initPreviewProps(shellEl("illustrator-preview-props"), {
    onChange: (p) => preview.applyProps(p),
  });
  preview = initTekstTemplatePreview(shellEl("illustrator-preview"), {
    getPickerState,
    onPositionChange: (topMil, linksMil) => {
      propsApi.patchProps({ topMil, linksMil });
    },
  });

  async function syncPreview() {
    const id = tekstSel.value;
    const active = Boolean(id);
    propsApi.setActive(active);
    preview.setPropsActive(active);
    await preview.ververs(id);
    if (active) preview.applyProps(propsApi.getProps());
    preview.syncPodiumRow?.();
  }

  async function sluitTekstPaneel() {
    propsApi.setActive(false);
    preview.setPropsActive(false);
    await preview.ververs("");
  }

  window.addEventListener("illustrator:picker", () => {
    if (getRightPaneMode() === "tekst") preview.syncPodiumRow?.();
  });

  let actief = false;
  window.addEventListener("illustrator:right-pane", (ev) => {
    const m = /** @type {CustomEvent} */ (ev).detail?.mode;
    if (m === "tekst") {
      actief = true;
      void syncPreview();
    } else if (actief) {
      actief = false;
      void sluitTekstPaneel();
    }
  });

  tekstSel.addEventListener("change", () => pasSelectBreedte(tekstSel));

  vulTekstTemplateSelect(tekstSel);
  tekstSel.disabled = false;
  tekstSel.removeAttribute("disabled");
  pasSelectBreedte(tekstSel);
  propsApi.setActive(false);
  void preview.ververs("");

  knop.addEventListener("click", () => {
    void (async () => {
      const { siteId, target } = getPickerState();
      const tpl = tekstTemplateById(tekstSel.value);

      if (!siteId) {
        zetStatus(status, "Kies eerst een website.", { fout: true });
        return;
      }
      if (!tpl) {
        zetStatus(status, "Kies een tekstsjabloon.", { fout: true });
        return;
      }
      if (!target || target.kind === "menubalk") {
        zetStatus(status, "Kies een rij of footer als onderdeel (geen menubalk).", { fout: true });
        return;
      }

      // Rij met eigen id: snippet ín die rij, vrij op top/links. Anders (footer, rij zonder id)
      // zoals voorheen onder het invoegpunt.
      const inRij = target.kind === "rij" && target.eigenId && target.id ? target.id : "";
      const metProps = embedPreviewPropsInHtml(tpl.html, propsApi.getProps(), tpl.id, { vrij: Boolean(inRij) });
      const metIds = stampSnippetInstanceIds(metProps, tpl.id);
      const { role, tekst } = getFontRoleChoice();
      const html = htmlVoorOnderdeel(metRolEnTekst(metIds, role || "txt", tekst), target);
      if (!htmlIsDeployable(html)) {
        zetStatus(status, "Sjabloon heeft geen plaatsbare HTML.", { fout: true });
        return;
      }

      await runIllustratorApply({
        knop,
        onStatus: (msg, opts) => zetStatus(status, msg, opts),
        run: () =>
          toevoegenAanSite({
            site: siteId,
            sjabloonId: tpl.id,
            html,
            paths: tpl.paths,
            css: tpl.css,
            inits: tpl.inits,
            inRij,
          }),
        opOk: (res) => {
          zetStatus(
            status,
            `Tekst toegevoegd · ${siteId} · ${target.label}${inRij ? " (in de rij)" : target.kind === "rij" ? " (onder het invoegpunt: rij heeft geen id)" : ""} · ${tpl.id} · ${res.copied?.length ?? 0} bestanden${bijgewerktBit(res)}`,
          );
          meldSiteIndexGewijzigd(siteId);
        },
      });
    })();
  });
}

/**
 * Melding als bestaande sitebestanden zijn vervangen (backup staat in .historie/).
 * @param {{ bijgewerkt?: string[] }} res
 */
function bijgewerktBit(res) {
  const lijst = Array.isArray(res?.bijgewerkt) ? res.bijgewerkt : [];
  return lijst.length ? ` · vervangen (backup in .historie): ${lijst.join(", ")}` : "";
}

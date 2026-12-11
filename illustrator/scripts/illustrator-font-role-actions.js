/* ============================================================
 * module:    illustrator-font-role-actions
 * doel:      Code + SVG-tekst overzet + reset — font-role props (eigen rij)
 * exports:   initFontRoleActions
 * ============================================================ */

import { buildFontRoleExportBundle } from "./illustrator-font-role-export.js";
import { patchFontRoleOnSite, runIllustratorApply } from "./illustrator-apply.js";
import { siteFontRelPath } from "./illustrator-font-manifest.js";

/**
 * @param {HTMLElement} mount
 * @param {{
 *   getExportContext: () => {
 *     role: string,
 *     tekst: string,
 *     preset?: string,
 *     font?: object | null,
 *     overrides?: Record<string, unknown>,
 *     config?: object | null,
 *     siteId?: string,
 *     previewInnerHtml?: string,
 *     previewStyle?: string,
 *     previewClass?: string,
 *   } | null,
 *   onReset?: () => void,
 *   onIndexPatched?: () => void,
 *   onStatus?: (msg: string, opts?: { fout?: boolean }) => void,
 * }} hooks
 */
export function initFontRoleActions(mount, hooks = {}) {
  const getExportContext =
    typeof hooks.getExportContext === "function" ? hooks.getExportContext : () => null;
  const onReset = typeof hooks.onReset === "function" ? hooks.onReset : () => {};
  const onIndexPatched =
    typeof hooks.onIndexPatched === "function" ? hooks.onIndexPatched : () => {};
  const onStatus =
    typeof hooks.onStatus === "function"
      ? hooks.onStatus
      : () => {};

  const modal = document.createElement("div");
  modal.id = "illustrator-font-role-code-modal";
  modal.className = "illustrator-font-role-code-modal";
  modal.hidden = true;
  modal.innerHTML = `
    <button type="button" class="illustrator-font-role-code-modal__backdrop" aria-label="Sluiten"></button>
    <div class="illustrator-font-role-code-modal__venster" role="dialog" aria-modal="true" aria-labelledby="illustrator-font-role-code-titel">
      <div class="illustrator-font-role-code-modal__kop">
        <span id="illustrator-font-role-code-titel">Fontrol export</span>
        <button type="button" class="illustrator-font-role-code-modal__sluit" aria-label="Sluiten">×</button>
      </div>
      <textarea id="illustrator-font-role-code-export" class="illustrator-font-role-code-modal__export" readonly spellcheck="false"></textarea>
      <div class="illustrator-font-role-code-modal__acties">
        <button type="button" id="illustrator-font-role-code-kopieer" class="voorbeeld-meta__code-knop">Kopieer</button>
      </div>
    </div>
  `;
  document.body.append(modal);

  const codeBtn = document.createElement("button");
  codeBtn.type = "button";
  codeBtn.id = "illustrator-font-role-code";
  codeBtn.className = "voorbeeld-meta__code-knop illustrator-font-role-props__actie";
  codeBtn.textContent = "Code";

  const svgBtn = document.createElement("button");
  svgBtn.type = "button";
  svgBtn.id = "illustrator-font-role-svg-overzet";
  svgBtn.className = "voorbeeld-meta__code-knop illustrator-font-role-props__actie";
  svgBtn.textContent = "SVG-tekst overzet";

  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.id = "illustrator-font-role-reset";
  resetBtn.className = "voorbeeld-meta__code-knop illustrator-font-role-props__actie";
  resetBtn.textContent = "Reset naar preset";

  mount.replaceChildren(codeBtn, svgBtn, resetBtn);

  const ta = modal.querySelector("#illustrator-font-role-code-export");
  const titel = modal.querySelector("#illustrator-font-role-code-titel");

  function sluitModal() {
    modal.hidden = true;
  }

  function openModal() {
    const ctx = getExportContext();
    if (!ctx?.role) {
      onStatus("Kies eerst een fontrol.", { fout: true });
      return;
    }
    const bundle = buildFontRoleExportBundle({
      role: ctx.role,
      tekst: ctx.tekst,
      preset: ctx.preset,
      font: ctx.font,
      overrides: ctx.overrides,
      config: ctx.config,
    });
    if (titel) titel.textContent = `Export — data-role="${ctx.role}"`;
    if (ta instanceof HTMLTextAreaElement) ta.value = bundle.combined;
    modal.hidden = false;
    ta?.focus();
  }

  async function kopieer(text, ok) {
    try {
      await navigator.clipboard.writeText(text);
      onStatus(ok);
    } catch {
      onStatus("Kopiëren mislukt — selecteer handmatig.", { fout: true });
    }
  }

  codeBtn.addEventListener("click", () => openModal());
  resetBtn.addEventListener("click", () => onReset());

  svgBtn.addEventListener("click", () => {
    void (async () => {
      const ctx = getExportContext();
      if (!ctx?.role) {
        onStatus("Kies eerst een fontrol.", { fout: true });
        return;
      }
      if (!ctx.siteId) {
        onStatus("Kies eerst een website.", { fout: true });
        return;
      }
      const innerHtml = String(ctx.previewInnerHtml ?? "").trim();
      const styleAttr = String(ctx.previewStyle ?? "").trim();
      const siteClass = String(ctx.previewClass ?? "").trim();
      // Volledige preview overzetten: class (bv. tekst-div + sample-modifier), inline
      // style (--lab-fh, kleuren, etc.) én innerHTML (glyph/SVG). Bij platte tekst een
      // .tekst-div met data-role maken zodat alle instellingen meekomen.
      let exportMarkup;
      if (innerHtml) {
        const cls = siteClass || "tekst-div";
        exportMarkup = `<span class="${escapeAttr(cls)}" data-role="${escapeAttr(ctx.role)}"${styleAttr ? ` style="${escapeAttr(styleAttr)}"` : ""}>${innerHtml}</span>`;
      } else {
        const cls = siteClass || "tekst-div";
        exportMarkup = `<span class="${escapeAttr(cls)}" data-role="${escapeAttr(ctx.role)}"${styleAttr ? ` style="${escapeAttr(styleAttr)}"` : ""}>${escapeHtml(ctx.tekst)}</span>`;
      }
      // @font-face voor het gekozen lettertype meesturen (bestand uit site multimedia/fonts).
      const fontFaceCss = buildFontFaceCss(ctx.font);
      const payload = (fontFaceCss ? `<style>${fontFaceCss}</style>` : "") + exportMarkup;

      await runIllustratorApply({
        knop: svgBtn,
        onStatus,
        run: async () => {
          const opts = {
            site: ctx.siteId,
            role: ctx.role,
            tekst: ctx.tekst,
            innerHtml: payload,
            // data-roles gelden website-breed: géén onderdeel-scoping bij de overzet.
            onderdeel: null,
          };
          const res = await patchFontRoleOnSite(opts);
          if (!res?.conflict) return res;
          // Rolblok in dataroles.css is met de hand gewijzigd: de gebruiker beslist.
          const keuze = await vraagConflictKeuze(ctx.role);
          if (!keuze) return { ok: false, error: "Overzet geannuleerd — dataroles.css ongewijzigd." };
          return patchFontRoleOnSite({ ...opts, conflict: keuze });
        },
        opOk: async (res) => {
          const n = Number(res.patched ?? 0);
          if (n < 1) {
            onStatus(`Geen [data-role="${ctx.role}"] in index van ${ctx.siteId}.`, { fout: true });
            return;
          }
          onIndexPatched();
          const vervangen = Array.isArray(res.bijgewerkt) && res.bijgewerkt.length
            ? ` · vervangen (backup in .historie): ${res.bijgewerkt.join(", ")}`
            : "";
          await kopieer(exportMarkup, `Overgezet naar ${n} element(en) · opmaak in scripts/dataroles.css${vervangen}`);
        },
      });
    })();
  });

  modal.querySelector(".illustrator-font-role-code-modal__backdrop")?.addEventListener("click", sluitModal);
  modal.querySelector(".illustrator-font-role-code-modal__sluit")?.addEventListener("click", sluitModal);
  modal.querySelector("#illustrator-font-role-code-kopieer")?.addEventListener("click", () => {
    const v = ta instanceof HTMLTextAreaElement ? ta.value : "";
    void kopieer(v, "Export gekopieerd");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) sluitModal();
  });

  return { openCode: openModal, closeCode: sluitModal };
}

/**
 * Keuze bij een met de hand gewijzigd rolblok in dataroles.css.
 * @param {string} role
 * @returns {Promise<"samenvoegen" | "overschrijven" | null>}
 */
function vraagConflictKeuze(role) {
  return new Promise((resolve) => {
    const modal = document.createElement("div");
    modal.className = "illustrator-font-role-code-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML = `
      <button type="button" class="illustrator-font-role-code-modal__backdrop" aria-label="Annuleren"></button>
      <div class="illustrator-font-role-code-modal__venster">
        <div class="illustrator-font-role-code-modal__kop"><span></span></div>
        <p class="illustrator-font-role-conflict__tekst">
          Je hebt dit blok in <code>scripts/dataroles.css</code> met de hand aangepast.
          <strong>Samenvoegen</strong>: het paneel bepaalt de hoofdregel; wat jij hebt toegevoegd blijft
          staan in een <code>/* handmatig */</code>-regel eronder (en wint).
          <strong>Overschrijven</strong>: het hele blok wordt vervangen. Er wordt altijd een backup gemaakt.
        </p>
        <div class="illustrator-font-role-code-modal__acties">
          <button type="button" class="voorbeeld-meta__code-knop" data-keuze="">Annuleren</button>
          <button type="button" class="voorbeeld-meta__code-knop" data-keuze="overschrijven">Overschrijven</button>
          <button type="button" class="voorbeeld-meta__code-knop" data-keuze="samenvoegen">Samenvoegen</button>
        </div>
      </div>`;
    const kop = modal.querySelector(".illustrator-font-role-code-modal__kop span");
    if (kop) kop.textContent = `data-role="${role}" is met de hand gewijzigd`;
    /** @param {"samenvoegen" | "overschrijven" | null} k */
    const klaar = (k) => {
      document.removeEventListener("keydown", opEsc);
      modal.remove();
      resolve(k);
    };
    /** @param {KeyboardEvent} e */
    const opEsc = (e) => {
      if (e.key === "Escape") klaar(null);
    };
    modal.addEventListener("click", (e) => {
      const t = e.target instanceof Element ? e.target.closest("[data-keuze], .illustrator-font-role-code-modal__backdrop") : null;
      if (!t) return;
      const k = t.getAttribute("data-keuze");
      klaar(k === "samenvoegen" || k === "overschrijven" ? k : null);
    });
    document.addEventListener("keydown", opEsc);
    document.body.append(modal);
    modal.querySelector('[data-keuze="samenvoegen"]')?.focus();
  });
}

/** Tekst-inhoud escapen (binnen element). @param {string} raw */
function escapeHtml(raw) {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Attribuutwaarde escapen (binnen dubbele quotes): ook quotes meervoudig escapen,
 *  zodat style="..." niet vroegtijdig sluit door een \" in bv. font-family.
 *  @param {string} raw */
function escapeAttr(raw) {
  return escapeHtml(raw).replace(/"/g, "&quot;");
}

/**
 * @font-face CSS voor het gekozen lettertype. Het bestand staat in de site-map
 * multimedia/fonts/ — pad relatief t.o.v. index.php (siteFontRelPath).
 * @param {{ family?: string, file?: string, weight?: number, style?: string } | null} font
 */
function buildFontFaceCss(font) {
  if (!font?.family || !font?.file) return "";
  const rel = siteFontRelPath(font.file);
  if (!rel) return "";
  const file = rel.split("/").pop() ?? font.file;
  const fmt = /\.otf$/i.test(file) ? "opentype" : /\.woff2$/i.test(file) ? "woff2" : /\.woff$/i.test(file) ? "woff" : "truetype";
  // url() escapen: spatie en speciale tekens als %XX, anders breekt de CSS-url.
  const url = rel.replace(/[^a-zA-Z0-9._~\-\/]/g, (ch) => encodeURIComponent(ch));
  return `@font-face{font-family:"${font.family}";src:url("${url}") format("${fmt}");font-weight:${font.weight ?? 400};font-style:${font.style ?? "normal"};font-display:swap;}`;
}
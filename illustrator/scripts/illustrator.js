/* ============================================================
 * module:    illustrator
 * doel:      boot van illustrator.html — kern + features, verder niets
 *
 * Kern (statisch): spiegel, PHP-banner, rechterpaneel-router, picker.
 * Features (FEATURES): elk één module + init, geïsoleerd geladen — faalt er
 * één, dan werken links en de andere panelen gewoon door.
 *
 * Nieuwe paneelmodus "x":
 *   1. illustrator.html: control met data-pane="x" + <div class="illustrator-pane
 *      illustrator-pane--x" hidden> in #illustrator-right
 *   2. scripts/illustrator-x.js met initX(): luistert op illustrator:right-pane
 *      (detail.mode === "x") en rendert alleen binnen zijn eigen paneel
 *   3. één regel in FEATURES + één regel in de import map van illustrator.html
 * Events (klein contract): illustrator:picker · illustrator:right-pane ·
 * illustrator:font-role · illustrator:site-index — zie de module-headers.
 * ============================================================ */

import { initSpiegel, refreshSpiegel } from "./spiegel.js";
import { initIllustratorPicker } from "./illustrator-picker.js";
import { initIllustratorRightPane } from "./illustrator-right-pane.js";
import {
  probeWerkplaatsServer,
  isWerkplaatsServerFailed,
  getWerkplaatsBannerHint,
  setWerkplaatsServerListener,
} from "./illustrator-apply.js";
import { shellEl } from "./illustrator-dom.js";

/** Volgorde = init-volgorde. Specifiers zonder ?v= (import map in illustrator.html versioneert). */
const FEATURES = [
  { naam: "data-role", module: "./illustrator-font-role-select.js", init: "initFontRoleSelect" },
  { naam: "layout", module: "./illustrator-layout.js", init: "initLayoutPane" },
  { naam: "tekst", module: "./illustrator-tekst.js", init: "initIllustratorTekst" },
  { naam: "font", module: "./illustrator-font-roles.js", init: "initFontRolePanel" },
  { naam: "notities", module: "./illustrator-notities.js", init: "initNotities" },
  { naam: "rij-glas", module: "./illustrator-rij-glas.js", init: "initRijGlas" },
  { naam: "rij", module: "./illustrator-rij.js", init: "initRijPaneel" },
  { naam: "knop", module: "./illustrator-knop.js", init: "initKnopPaneel" },
];

function initWerkplaatsBanner() {
  const banner = document.getElementById("illustrator-server-banner");
  const hintEl = document.getElementById("illustrator-server-hint");
  const sync = () => {
    if (!banner) return;
    if (!isWerkplaatsServerFailed()) {
      banner.hidden = true;
      return;
    }
    if (hintEl) hintEl.textContent = getWerkplaatsBannerHint();
    banner.hidden = false;
  };
  setWerkplaatsServerListener(sync);
  banner?.setAttribute("hidden", "");
  void probeWerkplaatsServer().then(sync);
}

/** Module zonder ?v= geladen = ontbreekt in de import map (dan niet ververst na een build). */
function meldOngemapteModules() {
  const ongemapt = performance
    .getEntriesByType("resource")
    .map((e) => e.name)
    .filter((url) => /\/scripts\/.+\.js(\?|$)/.test(url) && !/[?&]v=/.test(url));
  if (ongemapt.length) {
    console.warn("illustrator: modules zonder import-map-versie", ongemapt);
  }
}

async function start() {
  initSpiegel();
  initWerkplaatsBanner();
  initIllustratorRightPane({ onModeChange: () => refreshSpiegel() });
  await initIllustratorPicker();

  const geladen = await Promise.allSettled(FEATURES.map((f) => import(f.module)));
  geladen.forEach((res, i) => {
    const f = FEATURES[i];
    try {
      if (res.status === "rejected") throw res.reason;
      res.value[f.init]();
    } catch (err) {
      console.error(`illustrator: feature «${f.naam}» niet actief`, err);
      const status = shellEl("illustrator-status");
      if (status) {
        status.textContent = `Onderdeel «${f.naam}» kon niet starten — zie console.`;
        status.hidden = false;
        status.classList.add("voorbeeld-meta__status--fout");
      }
    }
  });
  meldOngemapteModules();
}

start().catch((err) => {
  console.error("illustrator start mislukt", err);
});

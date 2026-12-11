/* ============================================================
 * module:    app
 * doel:      startpagina — autonome site (markers voor examples-apply)
 * exports:   —
 * gebruikt:  spiegel.js, hero.js, cam-site-boot.js
 * INDEX
 *   start  [f1]
 * ============================================================ */

// @examples-imports-start
import { initI18n } from "./i18n-apply.js";
import { initPodiumHero } from "./hero.js";
import { initPwa } from "./pwa.js";
import { initSpiegel } from "./spiegel.js";
// @examples-imports-end

// @examples-init-start
initPodiumHero();
initPwa();
initSpiegel();
void initI18n();
// @examples-init-end
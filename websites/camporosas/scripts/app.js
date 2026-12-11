/* ============================================================
 * module:    app
 * doel:      startpagina — autonome site (markers voor examples-apply)
 * exports:   —
 * gebruikt:  spiegel.js, hero.js, cam-site-boot.js
 * INDEX
 *   start  [f1]
 * ============================================================ */

// @examples-imports-start
import { initPodiumHero } from "./hero.js";
import { initMenubalk } from "./menubalk.js";
import { initI18n } from "./i18n-apply.js";
import { initPwa } from "./pwa.js";
import { initSpiegel } from "./spiegel.js";
// @examples-imports-end

// @examples-init-start
initPodiumHero();
initMenubalk();
void initI18n();
initPwa();
initSpiegel();
// @examples-init-end
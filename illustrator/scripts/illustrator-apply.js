/* ============================================================
 * module:    illustrator-apply
 * doel:      dunne client → illustrator-apply.php (alleen Toevoegen/write)
 *            géén sites-discovery (dat is illustrator-sites.js)
 * exports:   toevoegenAanSite, htmlIsDeployable, patchFontRoleOnSite, saveRijGlasOnSite,
 *            saveKnopStijlOnSite, knopToewijzenOnSite,
 *            probeWerkplaatsServer, runIllustratorApply, formatApplyError
 * ============================================================ */

import { illustratorUrl } from "./illustrator-url.js";

/** @type {boolean|null} */
let werkplaatsServerOk = null;

/** @type {(() => void) | null} */
let onServerStatusChange = null;

export function setWerkplaatsServerListener(fn) {
  onServerStatusChange = typeof fn === "function" ? fn : null;
}

function notifyServerStatus() {
  onServerStatusChange?.();
}

export function isWerkplaatsServerOk() {
  return werkplaatsServerOk === true;
}

/** @returns {boolean|null} null = nog niet geproefd */
export function getWerkplaatsServerStatus() {
  return werkplaatsServerOk;
}

export function isWerkplaatsServerFailed() {
  return werkplaatsServerOk === false;
}

function pageLooksLikeApacheMethodiek() {
  const loc = globalThis.location;
  if (!loc) return false;
  const path = loc.pathname || "";
  if (/\/WebDesign\/methodiek\//i.test(path)) return true;
  const port = loc.port || (loc.protocol === "https:" ? "443" : "80");
  return port !== "8080" && /\/methodiek\//i.test(path);
}

/** Eén regel voor het gele blok — passend bij hoe deze pagina is geopend. */
export function getWerkplaatsBannerHint() {
  const probe = illustratorUrl("illustrator-sites.php");
  if (pageLooksLikeApacheMethodiek()) {
    const page = illustratorUrl("illustrator.html");
    return `Zorg dat Apache PHP uitvoert en open ${page.pathname + page.search} op dezelfde host. Test: curl ${probe.pathname} → {"ok":true}.`;
  }
  return `Alternatief: cd methodiek && php -S localhost:8080 en open http://localhost:8080/illustrator.html (test: curl http://localhost:8080/illustrator-sites.php).`;
}

/** @deprecated gebruik getWerkplaatsBannerHint in de UI */
export function getWerkplaatsStartCommand() {
  if (pageLooksLikeApacheMethodiek()) {
    return `curl ${illustratorUrl("illustrator-sites.php").pathname}`;
  }
  return "cd WebDesign && php -S localhost:8080 tools/dev-router.php";
}

/** Eén health-check bij start (en na mislukte apply). */
export async function probeWerkplaatsServer() {
  const probeUrl = illustratorUrl("illustrator-sites.php").href;
  try {
    const r = await fetch(probeUrl, {
      method: "GET",
      cache: "no-store",
    });
    const raw = await r.text();
    if (!r.ok) {
      werkplaatsServerOk = false;
      notifyServerStatus();
      return false;
    }
    const data = JSON.parse(raw.trim() || "{}");
    werkplaatsServerOk = Boolean(data?.ok);
    notifyServerStatus();
    return werkplaatsServerOk;
  } catch {
    werkplaatsServerOk = false;
    notifyServerStatus();
    return false;
  }
}

function applyEndpoint() {
  return illustratorUrl("illustrator-apply.php").href;
}

/** @param {Response} r @param {string} raw */
function parseApplyResponse(r, raw) {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) {
    // HTTP-antwoord (ook fout) = backend bereikbaar; alleen lege 2xx is verdacht
    if (!r.ok && r.status) {
      return {
        ok: false,
        error: formatApplyError("server", r.status),
      };
    }
    werkplaatsServerOk = false;
    notifyServerStatus();
    return {
      ok: false,
      error: r.ok ? "Leeg antwoord van server." : formatApplyError("server", r.status),
    };
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    if (!r.ok && !r.status) {
      werkplaatsServerOk = false;
      notifyServerStatus();
    }
    // Geen JSON (bv. PHP-foutmelding als HTML): toon het begin, anders blijft de oorzaak onzichtbaar.
    const kort = trimmed.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300);
    const basis = r.ok ? "Ongeldig antwoord van server." : formatApplyError("server", r.status);
    return {
      ok: false,
      error: kort ? `${basis} ${kort}` : basis,
    };
  }
}

/**
 * Korte NL-fout zonder herhaalde php-hints (banner toont de startregel).
 * @param {"network"|"server"|"generic"} kind
 * @param {number} [status]
 */
export function formatApplyError(kind, status) {
  if (werkplaatsServerOk === false) {
    return "Opslaan lukt niet — PHP-backend niet bereikbaar (zie het gele blok bovenaan).";
  }
  if (kind === "network") {
    return "Geen verbinding met de PHP-backend op deze host.";
  }
  if (kind === "server" && status) {
    return `Serverfout (${status}).`;
  }
  return "Actie mislukt — probeer opnieuw.";
}

/**
 * @param {Record<string, unknown>} body
 * @returns {Promise<Record<string, unknown> & { ok?: boolean, error?: string }>}
 */
async function postApplyJson(body) {
  let r;
  try {
    r = await fetch(applyEndpoint(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    werkplaatsServerOk = false;
    notifyServerStatus();
    return { ok: false, error: formatApplyError("network") };
  }
  const raw = await r.text();
  const data = parseApplyResponse(r, raw);
  if (r.ok && data?.ok !== false) {
    werkplaatsServerOk = true;
    notifyServerStatus();
  }
  if (!r.ok && data?.ok !== false) {
    return { ok: false, error: data?.error ?? formatApplyError("server", r.status) };
  }
  return data;
}

/**
 * Centrale apply-flow: nooit vast op «Bezig…»; knop altijd weer vrij.
 * @param {{
 *   knop?: HTMLButtonElement | null,
 *   onStatus?: (msg: string, opts?: { fout?: boolean }) => void,
 *   bezigTekst?: string,
 *   run: () => Promise<{ ok?: boolean, error?: string, [k: string]: unknown } | null | undefined>,
 *   opOk?: (res: Record<string, unknown>) => void | Promise<void>,
 * }} opts
 */
export async function runIllustratorApply(opts) {
  const knop = opts.knop ?? null;
  const onStatus = typeof opts.onStatus === "function" ? opts.onStatus : () => {};
  const bezig = opts.bezigTekst ?? "Bezig…";

  if (werkplaatsServerOk === false) {
    onStatus(formatApplyError("network"), { fout: true });
    return null;
  }

  if (knop instanceof HTMLButtonElement) knop.disabled = true;
  onStatus(bezig);
  try {
    const res = await opts.run();
    if (!res?.ok) {
      const err = res?.error ?? formatApplyError("generic");
      if (/php -S|localhost:8080/i.test(String(err))) {
        werkplaatsServerOk = false;
        notifyServerStatus();
        onStatus(formatApplyError("network"), { fout: true });
      } else {
        onStatus(err, { fout: true });
      }
      void probeWerkplaatsServer();
      return res ?? null;
    }
    if (typeof opts.opOk === "function") {
      await opts.opOk(/** @type {Record<string, unknown>} */ (res));
    }
    return res;
  } catch {
    onStatus(formatApplyError("generic"), { fout: true });
    void probeWerkplaatsServer();
    return null;
  } finally {
    if (knop instanceof HTMLButtonElement) knop.disabled = false;
  }
}

/** Minimale init-map die de server nodig heeft. */
const INIT_MAP = {
  schemaVersion: 1,
  inits: {
    initSpiegel: {
      module: "./spiegel.js",
      named: ["initSpiegel"],
      call: "initSpiegel();",
    },
    initPwa: {
      module: "./pwa.js",
      named: ["initPwa"],
      call: "initPwa();",
    },
    initPodiumHero: {
      module: "./hero.js",
      named: ["initPodiumHero"],
      call: "initPodiumHero();",
    },
    initPanelUi: {
      module: "./panel-ui.js",
      named: ["initPanelUi"],
      call: "initPanelUi();",
    },
    initSpeechListener: {
      module: "./speech-listener.js",
      named: ["initSpeechListener"],
      call: "initSpeechListener();",
    },
  },
};

/**
 * Plaats HTML direct onder <!-- @inject-hier --> + kopieer paths/css.
 * Raakt #website / #onderdeel niet aan — caller moet selects met rust laten.
 * @param {{
 *   site: string,
 *   sjabloonId: string,
 *   html: string,
 *   paths?: string[],
 *   css?: string[],
 *   inits?: string[],
 *   inRij?: string,
 * }} opts  inRij: id van de podiumrij → blok wordt laatste kind van die rij (geen invoegpunt nodig)
 */
export async function toevoegenAanSite(opts) {
  const paths = [...new Set([...(opts.paths ?? []), "scripts/standaard.css", "scripts/kern/dom.js"])];
  const css = [...new Set([...(opts.css ?? []), "scripts/standaard.css"])];
  const inits = [...new Set([...(opts.inits ?? []), "initSpiegel", "initPwa"])];

  const body = {
    site: opts.site,
    sjabloonId: opts.sjabloonId,
    html: opts.html,
    injectMode: "append",
    ...(opts.inRij ? { inRij: opts.inRij } : {}),
    paths,
    css,
    inits,
    initMap: INIT_MAP,
    applyCat: false,
    merk: null,
    heroTokens: "",
  };

  return postApplyJson(body);
}

/**
 * Tekst van één element (tekst-id) opslaan in index.php + i18n/*.nl.json. Opmaak blijft.
 * @param {{ site: string, id: string, tekst: string }} opts
 */
export async function saveTekstOnSite(opts) {
  return postApplyJson({
    site: opts.site,
    applyMode: "tekst-opslaan",
    id: String(opts.id ?? ""),
    tekst: String(opts.tekst ?? ""),
  });
}

/**
 * Glas van één podiumrij opslaan: --glas-dekking / --glas-blur-mil in de style van de rij,
 * en (als opts.sluier meegegeven is) --rij-veil-kleur/-dekking en --rij-rand-mil/-kleur.
 * null = sitestandaard (declaratie weghalen).
 * @param {{ site: string, id: string, dekking: number|null, blurMil: number|null,
 *   sluier?: { veilKleur: string|null, veilDekking: number|null, randMil: number|null, randKleur: string|null } }} opts
 */
export async function saveRijGlasOnSite(opts) {
  return postApplyJson({
    site: opts.site,
    applyMode: "rij-glas",
    id: String(opts.id ?? ""),
    dekking: opts.dekking,
    blurMil: opts.blurMil,
    ...(opts.sluier ? { sluier: opts.sluier } : {}),
  });
}

export function htmlIsDeployable(html) {
  const t = String(html ?? "").trim();
  if (!t) return false;
  if (t.startsWith("<!--") && !/<[a-z]/i.test(t)) return false;
  return true;
}

/**
 * Overzet per data-role: opmaak → scripts/dataroles.css, glyph-lagen met eigen tekst per element.
 * conflict: "samenvoegen" | "overschrijven" als het rolblok met de hand is gewijzigd (server antwoordt 409).
 * @param {{ site: string, role: string, tekst: string, innerHtml?: string, onderdeel?: { kind?: string, id?: string }|null, conflict?: string }} opts
 */
export async function patchFontRoleOnSite(opts) {
  const body = {
    site: opts.site,
    applyMode: "font-role-patch",
    role: opts.role,
    tekst: opts.tekst,
    innerHtml: opts.innerHtml ?? "",
  };
  if (opts.conflict) body.conflict = String(opts.conflict);
  if (opts.onderdeel && typeof opts.onderdeel === "object") {
    body.onderdeel = {
      kind: String(opts.onderdeel.kind ?? ""),
      id: String(opts.onderdeel.id ?? ""),
    };
  }
  return postApplyJson(body);
}
/**
 * Knopstijl opslaan als @knop-blok in scripts/dataroles.css van de site.
 * conflict: "samenvoegen" (handwerk behouden) | "overschrijven" als het blok met de hand is gewijzigd (409).
 * @param {{ site: string, naam: string, stijl: Record<string, unknown>, conflict?: string }} opts
 */
export async function saveKnopStijlOnSite(opts) {
  return postApplyJson({
    site: opts.site,
    applyMode: "knop-stijl",
    naam: String(opts.naam ?? ""),
    stijl: opts.stijl,
    ...(opts.conflict ? { conflict: String(opts.conflict) } : {}),
  });
}

/**
 * Knopstijl van één knop zetten: data-knop op de <a>/<button> rond de tekst met dit id.
 * @param {{ site: string, id: string, naam: string }} opts
 */
export async function knopToewijzenOnSite(opts) {
  return postApplyJson({
    site: opts.site,
    applyMode: "knop-toewijzen",
    id: String(opts.id ?? ""),
    naam: String(opts.naam ?? ""),
  });
}

/* ============================================================
 * module:    illustrator-sjablonen
 * doel:      eigen sectie-/footercatalogus (géén features-registry / examples)
 *            markup gebruikt methodiek-schaal (--xw / gridshell in standaard.css)
 * exports:   ILLUSTRATOR_SJABLONEN, vulSjabloonSelect, sjabloonById, …
 * ============================================================ */

/** Plaatshouder-tegels voor .collectie (k × r stuks). @param {number} n */
export function collectieTegelsHtml(n) {
  const stukjes = [];
  for (let i = 1; i <= n; i++) {
    stukjes.push(`<figure class="collectie__tegel">
        <p class="collectie__kop">Titel ${i}</p>
        <span class="collectie__beeld" role="img" aria-label="Plaatshouder ${i}"></span>
        <p class="collectie__info">Korte artikelinfo · regel ${i}</p>
      </figure>`);
  }
  return stukjes.join("\n      ");
}

/** @typedef {{ id: string, label: string, html: string, paths: string[], css: string[], inits: string[] }} IllSjabloon */

/** @type {IllSjabloon[]} */
export const ILLUSTRATOR_SJABLONEN = [
  {
    id: "geen-leeg",
    label: "Rij geen — leeg",
    html: `<div class="geen-leeg"></div>`,
    paths: ["scripts/standaard.css", "scripts/kern/dom.js"],
    css: ["scripts/standaard.css"],
    inits: [],
  },
  {
    id: "geen-gecentreerd",
    label: "Rij geen — gecentreerd",
    html: `<div class="geen-gecentreerd" style="display: flex; flex-direction: column; align-items: center; justify-content: center; width: calc(var(--xw) * 900); max-width: 100%; margin-inline: auto; align-self: center"></div>`,
    paths: ["scripts/standaard.css"],
    css: ["scripts/standaard.css"],
    inits: [],
  },
  {
    id: "menubalk--1",
    label: "Menubalk",
    html: `<header class="cel cel--span menubalk menubalk--1">
  <div class="menubalk__binnen">
    <div class="menubalk__merk">
      <div class="menubalk__logo menubalk__beeld">
        <span class="menubalk__beeld--plaats" role="img" aria-label="Logo"></span>
      </div>
      <div class="menubalk__naam menubalk__beeld">
        <span class="menubalk__beeld--plaats" role="img" aria-label="Bedrijfsnaam"></span>
      </div>
    </div>
    <nav class="menubalk__nav menubalk__nav--rij" aria-label="Hoofdmenu">
      <a href="index.php">HOME</a>
      <div class="menubalk__groep menubalk__groep--info">
        <button type="button" class="menubalk__knop" aria-haspopup="true" aria-expanded="false">INFO</button>
        <ul class="menubalk__sub">
          <li><a href="#">CONTACT</a></li>
          <li><a href="#">OVER</a></li>
        </ul>
      </div>
    </nav>
    <div class="menubalk__mobiel">
      <button type="button" class="menubalk__hamburger" aria-expanded="false" aria-label="Menu openen">
        <span></span><span></span><span></span>
      </button>
    </div>
  </div>
  <div class="menubalk__paneel" hidden>
    <a href="index.php">HOME</a>
    <button type="button" class="menubalk__knop menubalk__knop--info-mob" aria-expanded="false">INFO</button>
    <ul class="menubalk__sub-mob" hidden>
      <li><a href="#">CONTACT</a></li>
      <li><a href="#">OVER</a></li>
    </ul>
  </div>
</header>`,
    paths: ["scripts/standaard.css", "scripts/menubalk.js", "scripts/kern/dom.js"],
    css: ["scripts/standaard.css"],
    inits: ["initMenubalk"],
  },
  {
    id: "geen-footer",
    label: "Footer",
    html: `<footer class="geen-footer" data-footer-layout="3k">
  <div class="geen-footer__binnen">
    <div class="geen-footer__blok">
      <p>Atelierstraat 1<br>1234 AB Stad</p>
    </div>
    <div class="geen-footer__blok">
      <p>Contact · Instagram · LinkedIn</p>
    </div>
    <div class="geen-footer__blok">
      <p>© 2026 · KvK · privacy</p>
    </div>
  </div>
</footer>`,
    paths: ["scripts/standaard.css"],
    css: ["scripts/standaard.css"],
    inits: [],
  },
  {
    id: "stapel-288-700",
    label: "stapel(288, 12, 700)",
    html: `<div class="gridshell gridshell--g01" style="--g01-gap-mil: 12; --g01-kol-menu-w: 288; --g01-kol-gal-w: 700">
  <aside class="cel kolom kolom--menu"></aside>
  <div class="cel kolom kolom--gallery"></div>
</div>`,
    paths: ["scripts/standaard.css"],
    css: ["scripts/standaard.css"],
    inits: [],
  },
  {
    id: "stapel-480-480",
    label: "stapel(480, 20, 480)",
    html: `<div class="stapel-wrap">
  <div class="gridshell gridshell--g01" style="--g01-gap-mil: 20; --g01-kol-menu-w: 480; --g01-kol-gal-w: 480">
    <aside class="cel kolom kolom--menu"></aside>
    <div class="cel kolom kolom--gallery"></div>
  </div>
</div>`,
    paths: ["scripts/standaard.css"],
    css: ["scripts/standaard.css"],
    inits: [],
  },
  {
    id: "collectie-span",
    label: "Collectie volle rij",
    html: `<div class="collectie" style="--collectie-gap-mil: 33; --collectie-k: 4">
      ${collectieTegelsHtml(8)}
    </div>`,
    paths: ["scripts/standaard.css"],
    css: ["scripts/standaard.css"],
    inits: [],
  },
  {
    id: "stapel-collectie",
    label: "Stapel + collectie",
    html: `<div class="gridshell gridshell--g01">
  <aside class="cel paneel kolom kolom--menu">
    <div class="paneel__kop"><span class="cel__label">Zijbalk</span></div>
  </aside>
  <div class="cel kolom kolom--gallery">
    <div class="collectie-kolom__kop">Collectie</div>
    <div class="collectie" style="--collectie-gap-mil: 12; --collectie-k: 4; --collectie-r: 2">
      ${collectieTegelsHtml(8)}
    </div>
  </div>
</div>`,
    paths: ["scripts/standaard.css"],
    css: ["scripts/standaard.css"],
    inits: [],
  },
];

/** @param {string} id */
export function sjabloonById(id) {
  return ILLUSTRATOR_SJABLONEN.find((s) => s.id === id) ?? null;
}

/** @param {string} sjabloonId @returns {'menubalk'|'footer'|'rij'} */
export function layoutOnderdeelKindVoorSjabloon(sjabloonId) {
  if (sjabloonId === "menubalk--1") return "menubalk";
  if (sjabloonId === "geen-footer") return "footer";
  return "rij";
}

/** @param {HTMLSelectElement} sel */
export function vulSjabloonSelect(sel) {
  if (!sel) return;
  sel.replaceChildren();
  const leeg = document.createElement("option");
  leeg.value = "";
  leeg.textContent = "— sectie —";
  sel.append(leeg);
  for (const s of ILLUSTRATOR_SJABLONEN) {
    const o = document.createElement("option");
    o.value = s.id;
    o.textContent = s.label;
    sel.append(o);
  }
}

/**
 * @param {string} html
 * @param {{ kind: string }|null} target
 */
export function htmlVoorOnderdeel(html, target) {
  const raw = String(html ?? "").trim();
  if (!raw) return "";
  if (target?.kind === "footer" && !/^<footer\b/i.test(raw)) {
    return `<footer class="geen-footer">\n  <div class="geen-footer__binnen">${raw}</div>\n</footer>`;
  }
  return raw;
}

/**
 * Hoogste PR#-nummer in site-index (id / data-tekst-for), site-breed.
 * @param {string} indexHtml
 * @returns {number}
 */
export function maxPodiumRijNummer(indexHtml) {
  let max = 0;
  const re = /\b(?:id|data-tekst-for)\s*=\s*["']PR(\d+)(?:-[^"']*)?["']/gi;
  const raw = String(indexHtml ?? "");
  let m;
  while ((m = re.exec(raw))) {
    const n = Number(m[1]);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return max;
}

/** Volgende vrije podiumrij-id: PR1, PR2, … @param {string} indexHtml */
export function volgendePodiumRijId(indexHtml) {
  return `PR${maxPodiumRijNummer(indexHtml) + 1}`;
}

/**
 * Geïnjecteerde podiumrij (niet de vaste hero): id=PR#, géén data-podium-hero*.
 * @param {string} html
 * @param {string} sjabloonId
 * @param {string} [podiumRijId] bv. PR2
 */
export function sanitizeNietHeroRijHtml(html, sjabloonId, podiumRijId = "") {
  const raw = String(html ?? "").trim();
  if (!raw) return raw;
  const kind = layoutOnderdeelKindVoorSjabloon(sjabloonId);
  if (kind !== "rij") return raw;
  const doc = new DOMParser().parseFromString(raw, "text/html");
  const root = doc.body.firstElementChild;
  if (!(root instanceof HTMLElement)) return raw;
  root.removeAttribute("data-podium-hero");
  root.removeAttribute("data-podium-hero-beelden");
  /* Geen gedeelde gridshell-token op de rij — voorkomt lek naar andere secties. */
  root.style.removeProperty("--g01-rij-inhoud-h");
  const id = String(podiumRijId ?? "").trim();
  if (/^PR\d+$/i.test(id)) root.id = id.toUpperCase().replace(/^pr/i, "PR");
  else root.removeAttribute("id");
  if (root.classList.contains("geen-gecentreerd")) {
    if (!root.style.marginInline) root.style.marginInline = "auto";
    if (!root.style.alignSelf) root.style.alignSelf = "center";
    if (!root.style.maxWidth) root.style.maxWidth = "100%";
  }
  return root.outerHTML.trim();
}

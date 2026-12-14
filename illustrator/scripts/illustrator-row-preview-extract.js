/* ============================================================
 * module:    illustrator-row-preview-extract
 * doel:      podiumrij — indeling + beelden binnen gekozen onderdeel
 * exports:   extractRowPreviewFromIndexHtml, herschrijfSiteUrl
 * ============================================================ */

/**
 * @typedef {{ kind: 'menubalk'|'rij'|'footer', id?: string }} RowTarget
 * @typedef {{ html: string, css: string[] }} ExtractResult
 */

/** @param {string} url @param {string} siteBase */
export function herschrijfSiteUrl(url, siteBase) {
  const u = String(url ?? "").trim();
  if (!u || u.startsWith("data:") || u.startsWith("http://") || u.startsWith("https://") || u.startsWith("//") || u.startsWith("#")) {
    return u;
  }
  if (u.startsWith("/")) return siteBase + u.replace(/^\//, "");
  // Al een site-pad? Dan vanaf de illustrator-pagina altijd ../websites/…
  if (u.startsWith("../websites/")) return u;
  if (u.startsWith("websites/")) return "../" + u;
  let rel = u;
  while (rel.startsWith("../")) rel = rel.slice(3);
  return siteBase + rel;
}

/**
 * @param {string} rawIndexHtml
 * @param {RowTarget} target
 * @param {string} siteBase
 * @returns {ExtractResult}
 */
export function extractRowPreviewFromIndexHtml(rawIndexHtml, target, siteBase) {
  const doc = prepareIndexDocument(String(rawIndexHtml ?? ""));
  const root = findOnderdeelRoot(doc, target);
  if (!root) {
    const css = collectStylesheets(doc, siteBase);
    return { html: "", css };
  }

  const clone = /** @type {HTMLElement} */ (root.cloneNode(true));
  removeScripts(clone);
  sanitizeInjectNoise(clone);
  rewriteAssetsInTree(clone, siteBase);

  const css = collectStylesheets(doc, siteBase);
  return { html: clone.outerHTML, css };
}

/** @param {string} raw */
function prepareIndexDocument(raw) {
  const doc = new DOMParser().parseFromString(raw, "text/html");
  for (const tpl of doc.querySelectorAll("template")) {
    const wrap = doc.createElement("div");
    wrap.className = "illustrator-unwrapped-template";
    if (tpl.id) wrap.dataset.templateId = tpl.id;
    wrap.innerHTML = tpl.innerHTML;
    tpl.replaceWith(wrap);
  }
  return doc;
}

/** @param {Document} doc @param {string} siteBase */
function collectStylesheets(doc, siteBase) {
  return [...doc.querySelectorAll('link[rel="stylesheet"][href]')].map((l) =>
    herschrijfSiteUrl(l.getAttribute("href") || "", siteBase),
  );
}

/** @param {Document} doc @param {RowTarget} target */
function findOnderdeelRoot(doc, target) {
  if (target.kind === "footer") {
    return doc.querySelector("footer, .geen-footer");
  }
  if (target.kind === "menubalk") {
    const bundle = doc.createElement("div");
    bundle.className = "illustrator-row-preview-menubalk-scope";
    const scope = doc.querySelector(".podium__vulling") || doc.body;
    for (const sel of [".logobalk", ".navbalk", ".menubalk", "nav.navbalk"]) {
      const el = scope.querySelector(sel);
      if (el) bundle.append(el.cloneNode(true));
    }
    if (bundle.childElementCount > 0) return bundle;
    const tpl = doc.querySelector('.illustrator-unwrapped-template[data-template-id="cam-sjabloon"], .illustrator-unwrapped-template');
    if (tpl) {
      for (const sel of [".logobalk", ".navbalk", ".menubalk"]) {
        const el = tpl.querySelector(sel);
        if (el) bundle.append(el.cloneNode(true));
      }
    }
    return bundle.childElementCount > 0 ? bundle : null;
  }
  if (target.id) {
    return buildRijScopeBundle(doc, target.id);
  }
  return null;
}

/** @param {Document} doc */
function podiumVullingRoot(doc) {
  return doc.querySelector(".podium__vulling") || doc.body;
}

/** @param {Element} el */
function isPodiumHeroNode(el) {
  if (!(el instanceof Element)) return false;
  return (
    el.hasAttribute("data-podium-hero") ||
    el.hasAttribute("data-podium-hero-beelden") ||
    el.matches(".geen-leeg[data-podium-hero], .geen-gecentreerd[data-podium-hero]")
  );
}

/**
 * @param {Element} vulling
 * @param {Element} heroEl
 */
function ownerSectionIdForPodiumHero(vulling, heroEl) {
  const kids = [...vulling.children];
  const idx = kids.indexOf(heroEl);
  if (idx < 0) return null;
  for (let i = idx - 1; i >= 0; i--) {
    const k = kids[i];
    if (!(k instanceof Element) || !k.matches("section.sectie")) continue;
    if (k.classList.contains("sectie--hero-kop")) {
      return k.id || null;
    }
  }
  return null;
}

/**
 * @param {Element} vulling
 * @param {string} sectionId
 * @returns {Element[]}
 */
function collectExternalPodiumHeroesForSection(vulling, sectionId) {
  const owned = [];
  for (const el of vulling.children) {
    if (!(el instanceof Element) || !isPodiumHeroNode(el)) continue;
    if (ownerSectionIdForPodiumHero(vulling, el) === sectionId) owned.push(el);
  }
  return owned;
}

/** @param {Document} doc @param {string} id */
function buildRijScopeBundle(doc, id) {
  const sec = findSectionById(doc, id);
  if (!sec) return null;

  const bundle = doc.createElement("div");
  bundle.className = "illustrator-row-preview-rij-scope";
  const attached = new WeakSet();

  /** @param {Element} node */
  const attach = (node) => {
    if (attached.has(node)) return;
    attached.add(node);
    bundle.append(node.cloneNode(true));
  };

  const vulling = podiumVullingRoot(doc);
  for (const hero of collectExternalPodiumHeroesForSection(vulling, id)) attach(hero);

  let prev = sec.previousElementSibling;
  while (prev) {
    if (prev.matches("section.sectie")) break;
    if (isPodiumHeroNode(prev)) attach(prev);
    prev = prev.previousElementSibling;
  }

  attach(sec);

  let sib = sec.nextElementSibling;
  while (sib) {
    if (sib.matches("section.sectie")) break;
    if (isPodiumHeroNode(sib)) attach(sib);
    sib = sib.nextElementSibling;
  }

  return bundle;
}

const RIJ_CLASSES = ".geen-leeg, .geen-gecentreerd, .gridshell, .stapel-wrap, .collectie, .hero-paneel-stack, [data-podium-hero], section.rij";

/** @param {Document} doc @param {string} id */
function findSectionById(doc, id) {
  for (const sec of doc.querySelectorAll("section.sectie")) {
    if (sec.id === id && !sec.closest(".illustrator-unwrapped-template")) {
      return sec;
    }
  }
  const direct = doc.querySelector(`section.sectie#${CSS.escape(id)}`);
  if (direct && !direct.closest(".illustrator-unwrapped-template")) return direct;
  // Campo-stijl: losse podiumrij (div/header) met id, geen section.sectie
  const row = doc.querySelector(`#${CSS.escape(id)}`);
  if (row && row.matches(RIJ_CLASSES) && !row.closest(".illustrator-unwrapped-template")) return row;
  return null;
}

/** @param {Element} root */
function removeScripts(root) {
  root.querySelectorAll("script").forEach((s) => s.remove());
}

/** @param {Element} root */
function sanitizeInjectNoise(root) {
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_COMMENT);
  /** @type {Comment[]} */
  const comments = [];
  let n;
  while ((n = walker.nextNode())) {
    if (n instanceof Comment) comments.push(n);
  }

  for (const c of comments) {
    const t = c.textContent.trim();
    if (/^@inject-hier$/i.test(t)) {
      // Invoegpunt zichtbaar maken in het voorbeeld.
      const slot = root.ownerDocument.createElement("div");
      slot.className = "illustrator-inject-slot";
      slot.setAttribute("aria-hidden", "true");
      c.replaceWith(slot);
      continue;
    }
    if (/^@examples-(inject|css|cat)-(?:start|end)$/i.test(t) || /@examples-inject/i.test(t)) {
      c.remove();
    }
  }

  const html = root.innerHTML;
  const replaced = html.replace(
    /<!--\s*@examples-inject-start\s*-->[\s\S]*?<!--\s*@examples-inject-end\s*-->/gi,
    '<div class="illustrator-inject-slot" aria-hidden="true"></div>',
  );
  if (replaced !== html) {
    root.innerHTML = replaced;
    removeScripts(root);
  }
}

/**
 * @param {Element} root
 * @param {string} siteBase
 */
function rewriteAssetsInTree(root, siteBase) {
  for (const img of root.querySelectorAll("img[src]")) {
    const src = img.getAttribute("src");
    if (src) img.setAttribute("src", herschrijfSiteUrl(src, siteBase));
  }
  for (const el of root.querySelectorAll("[srcset]")) {
    const set = el.getAttribute("srcset") || "";
    const next = set
      .split(",")
      .map((part) => {
        const bit = part.trim().split(/\s+/);
        if (!bit[0]) return part;
        const url = herschrijfSiteUrl(bit[0], siteBase);
        return [url, ...bit.slice(1)].join(" ");
      })
      .join(", ");
    el.setAttribute("srcset", next);
  }
  for (const el of root.querySelectorAll("[style]")) {
    const st = el.getAttribute("style") || "";
    el.setAttribute(
      "style",
      st.replace(/url\(\s*['"]?([^'")]+)['"]?\s*\)/gi, (_m, u) => `url("${herschrijfSiteUrl(u, siteBase)}")`),
    );
  }
  for (const el of root.querySelectorAll("[data-podium-hero-beelden]")) {
    const raw = el.getAttribute("data-podium-hero-beelden") || "";
    const urls = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((u) => herschrijfSiteUrl(u, siteBase));
    if (urls.length) el.setAttribute("data-podium-hero-beelden", urls.join(","));
  }
}
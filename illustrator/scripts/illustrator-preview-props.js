/* ============================================================
 * module:    illustrator-preview-props
 * doel:      live props voor tekst-preview (sessie); embed bij Toevoegen
 * exports:   DEFAULT_PREVIEW_PROPS, initPreviewProps, embedPreviewPropsInHtml,
 *            stampSnippetInstanceIds, stampTekstSlotIds, stampTekstBindingAttrs,
 *            applyPreviewPropsToElement, propsTargetSelector
 * ============================================================ */

/** @typedef {{
 *   hXw: number,
 *   wXw: number,
 *   radiusMil: number,
 *   opacity: number,
 *   blurXw: number,
 *   color: string,
 *   padXw: number,
 *   borderMil: number,
 *   borderColor: string,
 *   shadowXw: number,
 *   topMil: number,
 *   linksMil: number,
 * }} PreviewProps */

/**
 * Vlakkleur met alpha; tekst blijft ondoorzichtig (geen CSS `opacity` op paneel).
 * @param {string} color
 * @param {number} opacity 0–1
 */
/**
 * @param {string} raw
 * @returns {string|null} #rrggbb lowercase
 */
export function normalizePreviewHexColor(raw) {
  let s = String(raw ?? "").trim();
  if (s === "") return null;
  if (!s.startsWith("#")) s = `#${s}`;
  const short = /^#([0-9a-f]{3})$/i.exec(s);
  if (short) {
    const h = short[1].toLowerCase();
    return `#${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`;
  }
  const long = /^#([0-9a-f]{6})$/i.exec(s);
  if (long) return `#${long[1].toLowerCase()}`;

  return null;
}

export function previewFillBackground(color, opacity) {
  const a = Math.min(1, Math.max(0, Number(opacity)));
  const raw = String(color ?? "#ffffff").trim();
  if (a >= 1) return raw;
  if (a <= 0) return "transparent";
  const hex6 = /^#([0-9a-f]{6})$/i.exec(raw);
  if (hex6) {
    const h = hex6[1];
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgb(${r} ${g} ${b} / ${a})`;
  }
  const hex3 = /^#([0-9a-f]{3})$/i.exec(raw);
  if (hex3) {
    const h = hex3[1];
    const r = parseInt(h[0] + h[0], 16);
    const g = parseInt(h[1] + h[1], 16);
    const b = parseInt(h[2] + h[2], 16);
    return `rgb(${r} ${g} ${b} / ${a})`;
  }
  return `color-mix(in srgb, ${raw} ${Math.round(a * 100)}%, transparent)`;
}

export const DEFAULT_PREVIEW_PROPS = /** @type {PreviewProps} */ ({
  hXw: 140,
  wXw: 520,
  radiusMil: 8,
  opacity: 1,
  blurXw: 0,
  color: "#ffffff",
  padXw: 16,
  borderMil: 0,
  borderColor: "#cbd5e1",
  shadowXw: 0,
  topMil: 48,
  linksMil: 48,
});

/** @param {string} templateId */
export function propsTargetSelector(templateId) {
  switch (templateId) {
    case "tekst-modal-shell":
      return ".panel-ui__venster";
    case "tekst-overlay":
      return ".panel-ui__overlay-tekst";
    case "tekst-knop":
      return ".panel-ui__knop";
    case "tekst-knoppen-2":
      return ".panel-ui__knopen";
    default:
      return ".panel-ui--inline, aside.panel-ui";
  }
}

/** @param {number} mil */
function xwDim(mil) {
  const n = Math.max(0, Number(mil) || 0);
  return n <= 0 ? "0" : `calc(var(--xw) * ${n})`;
}

/** @param {PreviewProps} p */
export function propsToCssVars(p) {
  const fill = previewFillBackground(p.color, p.opacity);
  return {
    "--preview-h-xw": String(p.hXw),
    "--preview-w-xw": String(p.wXw),
    "--preview-radius-mil": String(p.radiusMil),
    "--preview-blur-xw": String(p.blurXw),
    "--preview-bg": fill,
    "--preview-pad-xw": String(p.padXw),
    "--preview-border-mil": String(p.borderMil),
    "--preview-border-color": p.borderColor,
    "--preview-shadow-xw": String(p.shadowXw),
    "--overlay-top-mil": String(p.topMil),
    "--overlay-links-mil": String(p.linksMil),
  };
}

/** @param {PreviewProps} p */
export function inlineStyleForPropsTarget(p) {
  const fill = previewFillBackground(p.color, p.opacity);
  const w = Math.max(0, Number(p.wXw) || 0);
  const h = Math.max(0, Number(p.hXw) || 0);
  const pad = Math.max(0, Number(p.padXw) || 0);
  return [
    `box-sizing:border-box`,
    `width:${xwDim(w)}`,
    `min-height:${xwDim(h)}`,
    `height:${xwDim(h)}`,
    `min-width:0`,
    `border-radius:calc(var(--xw)*${p.radiusMil})`,
    `padding:${xwDim(pad)}`,
    `background:${fill}`,
    `border:calc(var(--xw)*${p.borderMil}) solid ${p.borderColor}`,
    `box-shadow:0 calc(var(--xw)*${p.shadowXw}) calc(var(--xw)*${p.shadowXw * 2}) rgb(15 23 42 / 0.12)`,
    p.blurXw > 0 ? `backdrop-filter:blur(calc(var(--xw)*${p.blurXw}))` : "",
    `--preview-h-xw:${p.hXw}`,
    `--preview-w-xw:${p.wXw}`,
    `--preview-radius-mil:${p.radiusMil}`,
    `--preview-blur-xw:${p.blurXw}`,
    `--preview-pad-xw:${p.padXw}`,
    `--preview-border-mil:${p.borderMil}`,
    `--preview-border-color:${p.borderColor}`,
    `--preview-shadow-xw:${p.shadowXw}`,
    `--overlay-top-mil:${p.topMil}`,
    `--overlay-links-mil:${p.linksMil}`,
  ]
    .filter(Boolean)
    .join("; ");
}

/**
 * Alleen op het catalogus-doel (snippet), niet op preview-host/canvas.
 * @param {HTMLElement|null} el
 * @param {PreviewProps} props
 */
export function applyPreviewPropsToElement(el, props) {
  if (!el) return;
  const p = { ...DEFAULT_PREVIEW_PROPS, ...props };
  const vars = propsToCssVars(p);
  for (const [k, v] of Object.entries(vars)) {
    el.style.setProperty(k, v);
  }
  const w = Math.max(0, Number(p.wXw) || 0);
  const h = Math.max(0, Number(p.hXw) || 0);
  const pad = Math.max(0, Number(p.padXw) || 0);
  el.style.width = xwDim(w);
  el.style.minWidth = "0";
  el.style.minHeight = xwDim(h);
  el.style.height = xwDim(h);
  el.style.padding = xwDim(pad);
  el.style.opacity = "1";
  el.classList.add("illustrator-snippet", "illustrator-preview__props-target");
}

/** @deprecated gebruik applyPreviewPropsToElement */
export function applyPreviewPropsToHost(host, props) {
  applyPreviewPropsToElement(host, props);
}

/**
 * @param {string} templateId
 * @param {ParentNode} root
 */
export function findPropsTarget(root, templateId) {
  const sel = propsTargetSelector(templateId);
  const el = root.querySelector(sel);
  if (el instanceof HTMLElement) return el;
  const first = root.firstElementChild;
  return first instanceof HTMLElement ? first : null;
}

/**
 * @param {string} html
 * @param {PreviewProps} props
 * @param {string} [templateId]
 */
/**
 * @param {{ vrij?: boolean }} [opts] vrij: snippet komt ín de podiumrij en staat absoluut op
 *   top/links (mil) t.o.v. de rij (de server zet de rij zo nodig op position:relative).
 */
export function embedPreviewPropsInHtml(html, props, templateId = "", opts = {}) {
  const raw = String(html ?? "").trim();
  if (!raw) return raw;
  const p = { ...DEFAULT_PREVIEW_PROPS, ...props };
  const doc = new DOMParser().parseFromString(raw, "text/html");
  const target = findPropsTarget(doc.body, templateId);
  if (!target) return raw;

  const styleChunk = inlineStyleForPropsTarget(p);
  const prev = target.getAttribute("style") || "";
  target.setAttribute("style", prev ? `${prev};${styleChunk}` : styleChunk);
  target.classList.add("illustrator-snippet");
  target.setAttribute("data-illustrator-snippet", "");
  target.setAttribute("data-preview-h-xw", String(p.hXw));
  target.setAttribute("data-preview-w-xw", String(p.wXw));
  target.setAttribute("data-preview-radius-mil", String(p.radiusMil));
  target.setAttribute("data-preview-opacity", String(p.opacity));
  target.setAttribute("data-preview-blur-xw", String(p.blurXw));
  target.setAttribute("data-preview-pad-xw", String(p.padXw));
  target.setAttribute("data-preview-border-mil", String(p.borderMil));
  target.setAttribute("data-preview-shadow-xw", String(p.shadowXw));
  target.setAttribute("data-preview-top-mil", String(p.topMil));
  target.setAttribute("data-preview-links-mil", String(p.linksMil));

  if (templateId === "tekst-overlay") {
    const overlay = doc.body.querySelector(".panel-ui--overlay");
    if (overlay instanceof HTMLElement) {
      patchOverlayStyle(overlay, p.topMil, p.linksMil);
    }
  } else if (templateId !== "tekst-modal-shell") {
    const plaats = opts.vrij
      ? `position:absolute;top:calc(var(--xw)*${p.topMil});left:calc(var(--xw)*${p.linksMil})`
      : `margin-top:calc(var(--xw)*${p.topMil});margin-left:calc(var(--xw)*${p.linksMil})`;
    const ps = target.getAttribute("style") || "";
    target.setAttribute("style", `${ps};${plaats}`);
  }

  return doc.body.innerHTML.trim();
}

const TEKST_BINDING_NONE = "none";

const TEKST_HOST_SEL =
  "aside.panel-ui, .panel-ui--inline, .panel-ui--modal, .panel-ui--overlay, button.panel-ui__knop";

/**
 * @param {HTMLElement} host
 * @param {string} instanceId
 */
function ensureTekstHostId(host, instanceId) {
  if (!instanceId) return;
  if (host.id?.startsWith("tpl-")) host.removeAttribute("id");
  if (host.id) return;
  if (host.matches("button.panel-ui__knop")) {
    const parent = host.parentElement;
    const siblings = parent
      ? [...parent.querySelectorAll(":scope > button.panel-ui__knop")]
      : [host];
    const idx = Math.max(0, siblings.indexOf(host));
    host.id = `${instanceId}-knop-${idx}`;
    return;
  }
  if (host.matches(".panel-ui--modal")) {
    host.id = `${instanceId}-shell`;
    return;
  }
  if (host.matches(".panel-ui--overlay")) {
    host.id = `${instanceId}-shell`;
    return;
  }
  host.id = instanceId;
}

/**
 * Tekstsloten: spreadsheet Tekst-Id = element-id op [data-role=txt] (class tekst-div).
 * @param {ParentNode} root
 * @param {string} instanceId
 */
export function stampTekstSlotIds(root, instanceId) {
  if (!instanceId) return;
  const txts = [...root.querySelectorAll("[data-role=\"txt\"]")].filter(
    (n) => n instanceof HTMLElement,
  );
  const sole = txts.length === 1;
  let seq = 0;
  root.querySelectorAll("[data-role=\"txt\"]").forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    node.classList.add("tekst-div");
    if (node.id?.startsWith("tpl-")) node.removeAttribute("id");
    if (node.id && node.id.startsWith(`${instanceId}-`)) return;
    if (node.hasAttribute("data-panel-title")) return;
    if (node.closest("button[data-panel-open]")) {
      node.id = `${instanceId}-open-tekst`;
      return;
    }
    if (sole) {
      node.id = `${instanceId}-tekst`;
      return;
    }
    node.id = `${instanceId}-tekst-${seq++}`;
  });
}

/** @param {ParentNode} root @param {string} [instanceId] */
export function stampTekstBindingAttrs(root, instanceId = "") {
  if (instanceId) stampTekstSlotIds(root, instanceId);

  root.querySelectorAll(TEKST_HOST_SEL).forEach((host) => {
    if (!(host instanceof HTMLElement)) return;
    ensureTekstHostId(host, instanceId);
    const txts = [...host.querySelectorAll("[data-role=\"txt\"]")].filter(
      (n) => n instanceof HTMLElement,
    );
    if (!txts.length) {
      host.setAttribute("data-tekst-for", TEKST_BINDING_NONE);
      return;
    }
    const tekstId = txts[0].id;
    host.setAttribute("data-tekst-for", tekstId || TEKST_BINDING_NONE);
    const panelId = host.id;
    if (!panelId) return;
    txts.forEach((txt) => {
      txt.setAttribute("data-panel-for", panelId);
    });
  });
}

/** @param {string} [templateId] */
function nieuweSnippetInstanceId(templateId) {
  const slug =
    String(templateId ?? "snippet")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "snippet";
  const token =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `ill-${slug}-${token}`;
}

/**
 * Unieke ids voor Toevoegen (niet live preview): primair tekst-doel + modaal-koppeling.
 * @param {string} html
 * @param {string} [templateId]
 */
export function stampSnippetInstanceIds(html, templateId = "") {
  const raw = String(html ?? "").trim();
  if (!raw) return raw;
  const instanceId = nieuweSnippetInstanceId(templateId);
  const doc = new DOMParser().parseFromString(raw, "text/html");

  doc.body.querySelectorAll("[id^=\"tpl-\"]").forEach((el) => {
    if (el instanceof HTMLElement) el.removeAttribute("id");
  });

  for (const node of doc.body.children) {
    if (node instanceof HTMLElement) {
      node.setAttribute("data-illustrator-instance", instanceId);
      if (templateId) node.setAttribute("data-illustrator-template", templateId);
    }
  }

  const target = findPropsTarget(doc.body, templateId);
  if (target instanceof HTMLElement) {
    target.id = instanceId;
    target.setAttribute("data-illustrator-text-target", "");
  }

  if (templateId === "tekst-modal-shell") {
    const modalRef = `${instanceId}-modal`;
    const titleId = `${instanceId}-titel`;
    const openBtn = doc.querySelector("[data-panel-open]");
    const modalEl = doc.querySelector("[data-panel-modal]");
    if (openBtn instanceof HTMLElement) {
      openBtn.setAttribute("data-panel-open", modalRef);
      openBtn.id = `${instanceId}-open`;
    }
    if (modalEl instanceof HTMLElement) {
      modalEl.setAttribute("data-panel-modal", modalRef);
      modalEl.id = `${instanceId}-shell`;
    }
    const venster = doc.querySelector(".panel-ui__venster");
    if (venster instanceof HTMLElement) {
      venster.setAttribute("aria-labelledby", titleId);
    }
    const titel =
      doc.querySelector("[data-panel-title]") || doc.querySelector(".panel-ui__venster .panel-ui__tekst");
    if (titel instanceof HTMLElement) {
      titel.id = titleId;
    }
  } else if (templateId === "tekst-inline-panel") {
    const shell = doc.querySelector("aside.panel-ui, .panel-ui--inline");
    if (shell instanceof HTMLElement && shell !== target) {
      shell.id = `${instanceId}-shell`;
    }
  } else if (templateId === "tekst-overlay") {
    const overlay = doc.querySelector(".panel-ui--overlay");
    if (overlay instanceof HTMLElement && overlay !== target) {
      overlay.id = `${instanceId}-shell`;
    }
  }

  stampTekstBindingAttrs(doc.body, instanceId);

  return doc.body.innerHTML.trim();
}

/**
 * @param {HTMLElement} el
 * @param {number} topMil
 * @param {number} linksMil
 */
function patchOverlayStyle(el, topMil, linksMil) {
  const vars = `--overlay-top-mil:${topMil};--overlay-links-mil:${linksMil}`;
  const prev = el.getAttribute("style") || "";
  const stripped = prev
    .replace(/--overlay-top-mil:\s*[^;]+;?/gi, "")
    .replace(/--overlay-links-mil:\s*[^;]+;?/gi, "")
    .trim();
  el.setAttribute("style", stripped ? `${stripped};${vars}` : vars);
}

/**
 * @param {HTMLElement|null} mount — #illustrator-preview-props
 * @param {{ onChange: (p: PreviewProps) => void, onActiveChange?: (active: boolean) => void }} hooks
 */
export function initPreviewProps(mount, hooks) {
  /** @type {PreviewProps} */
  let state = { ...DEFAULT_PREVIEW_PROPS };

  if (!mount) {
    return { getProps: () => ({ ...state }), setActive: () => {} };
  }

  mount.replaceChildren();
  mount.className = "illustrator-preview-props";

  const velden = [
    { id: "preview-prop-w-xw", key: "wXw", kind: "range", min: 0, max: 1600, step: 4, label: "Breedte vlak" },
    { id: "preview-prop-h-xw", key: "hXw", kind: "range", min: 0, max: 1200, step: 4, label: "Hoogte vlak" },
    { id: "preview-prop-radius-mil", key: "radiusMil", kind: "range", min: 0, max: 48, step: 1, label: "Hoeken" },
    { id: "preview-prop-opacity", key: "opacity", kind: "range", min: 0, max: 100, step: 5, scale: 0.01, label: "Doorzichtig" },
    { id: "preview-prop-blur-xw", key: "blurXw", kind: "range", min: 0, max: 24, step: 1, label: "Vervaging" },
    { id: "preview-prop-color", key: "color", kind: "color", label: "Vlakkleur" },
    { id: "preview-prop-pad-xw", key: "padXw", kind: "range", min: 0, max: 64, step: 2, label: "Binnenruimte" },
    { id: "preview-prop-border-mil", key: "borderMil", kind: "range", min: 0, max: 8, step: 1, label: "Rand" },
    { id: "preview-prop-border-color", key: "borderColor", kind: "color", label: "Randkleur" },
    { id: "preview-prop-shadow-xw", key: "shadowXw", kind: "range", min: 0, max: 32, step: 1, label: "Schaduw" },
    { id: "preview-prop-top-mil", key: "topMil", kind: "range", min: 0, max: 400, step: 1, label: "Positie boven" },
    { id: "preview-prop-links-mil", key: "linksMil", kind: "range", min: 0, max: 900, step: 1, label: "Positie links" },
  ];

  /** @type {Record<string, HTMLInputElement>} */
  const inputs = {};

  /** @param {keyof PreviewProps} propKey @param {string} hex */
  function setColorPair(propKey, hex) {
    const norm = normalizePreviewHexColor(hex) ?? normalizePreviewHexColor(DEFAULT_PREVIEW_PROPS[propKey]);
    if (!norm) return;
    const pickerId =
      propKey === "color" ? "preview-prop-color" : propKey === "borderColor" ? "preview-prop-border-color" : "";
    const hexId = pickerId ? `${pickerId}-hex` : "";
    const picker = inputs[pickerId];
    const hexInp = inputs[hexId];
    if (picker) picker.value = norm;
    if (hexInp) hexInp.value = norm;
    state = { ...state, [propKey]: norm };
  }

  function emitChange() {
    state = leesPropsUitInputs();
    hooks.onChange({ ...state });
  }

  for (const v of velden) {
    const wrap = document.createElement("label");
    wrap.className = "illustrator-preview-props__rij";
    const lab = document.createElement("span");
    lab.className = "illustrator-preview-props__label";
    lab.textContent = v.label;

    if (v.kind === "color") {
      const kleurRij = document.createElement("div");
      kleurRij.className = "illustrator-preview-props__kleur";
      const picker = document.createElement("input");
      picker.id = v.id;
      picker.type = "color";
      picker.setAttribute("aria-label", `${v.label} — kleurkiezer`);
      const hexNorm = normalizePreviewHexColor(state[v.key]) ?? String(state[v.key]);
      picker.value = hexNorm;
      const hexInp = document.createElement("input");
      hexInp.id = `${v.id}-hex`;
      hexInp.type = "text";
      hexInp.className = "illustrator-preview-props__hex";
      hexInp.setAttribute("aria-label", `${v.label} — hex`);
      hexInp.setAttribute("autocomplete", "off");
      hexInp.setAttribute("spellcheck", "false");
      hexInp.inputMode = "text";
      hexInp.placeholder = "#ffffff";
      hexInp.value = hexNorm;

      picker.addEventListener("input", () => {
        const norm = normalizePreviewHexColor(picker.value);
        if (!norm) return;
        hexInp.value = norm;
        /** @type {keyof PreviewProps} */
        const k = v.key;
        state = { ...state, [k]: norm };
        emitChange();
      });
      hexInp.addEventListener("input", () => {
        const norm = normalizePreviewHexColor(hexInp.value);
        if (!norm) return;
        picker.value = norm;
        hexInp.value = norm;
        /** @type {keyof PreviewProps} */
        const k = v.key;
        state = { ...state, [k]: norm };
        emitChange();
      });
      hexInp.addEventListener("blur", () => {
        const norm = normalizePreviewHexColor(hexInp.value);
        if (norm) {
          picker.value = norm;
          hexInp.value = norm;
          /** @type {keyof PreviewProps} */
          const k = v.key;
          state = { ...state, [k]: norm };
          emitChange();
          return;
        }
        hexInp.value = picker.value;
      });

      inputs[v.id] = picker;
      inputs[hexInp.id] = hexInp;
      kleurRij.append(picker, hexInp);
      wrap.append(lab, kleurRij);
      mount.append(wrap);
      continue;
    }

    const inp = document.createElement("input");
    inp.id = v.id;
    inp.type = "range";
    inp.setAttribute("aria-label", v.label);
    inp.min = String(v.min);
    inp.max = String(v.max);
    inp.step = String(v.step);
    inp.value = sliderValueForState(v, state[v.key]);
    inp.addEventListener("input", emitChange);
    inputs[v.id] = inp;
    wrap.append(lab, inp);
    mount.append(wrap);
  }

  /** @param {typeof velden[number]} v @param {string|number} raw */
  function sliderValueForState(v, raw) {
    if (v.kind === "color") {
      return normalizePreviewHexColor(String(raw)) ?? DEFAULT_PREVIEW_PROPS[v.key];
    }
    if (v.key === "opacity") return String(Math.round(Number(raw) * 100));
    return String(raw);
  }

  function kleurUitInputs(pickerId, fallback) {
    const picker = inputs[pickerId];
    const norm = normalizePreviewHexColor(picker?.value ?? "");
    if (norm) return norm;
    const hexInp = inputs[`${pickerId}-hex`];
    const fromHex = normalizePreviewHexColor(hexInp?.value ?? "");
    return fromHex ?? fallback;
  }

  function leesPropsUitInputs() {
    const opacityPct = num(inputs["preview-prop-opacity"], 100);
    return /** @type {PreviewProps} */ ({
      hXw: num(inputs["preview-prop-h-xw"], DEFAULT_PREVIEW_PROPS.hXw),
      wXw: num(inputs["preview-prop-w-xw"], DEFAULT_PREVIEW_PROPS.wXw),
      radiusMil: num(inputs["preview-prop-radius-mil"], DEFAULT_PREVIEW_PROPS.radiusMil),
      opacity: opacityPct / 100,
      blurXw: num(inputs["preview-prop-blur-xw"], DEFAULT_PREVIEW_PROPS.blurXw),
      color: kleurUitInputs("preview-prop-color", DEFAULT_PREVIEW_PROPS.color),
      padXw: num(inputs["preview-prop-pad-xw"], DEFAULT_PREVIEW_PROPS.padXw),
      borderMil: num(inputs["preview-prop-border-mil"], DEFAULT_PREVIEW_PROPS.borderMil),
      borderColor: kleurUitInputs("preview-prop-border-color", DEFAULT_PREVIEW_PROPS.borderColor),
      shadowXw: num(inputs["preview-prop-shadow-xw"], DEFAULT_PREVIEW_PROPS.shadowXw),
      topMil: num(inputs["preview-prop-top-mil"], DEFAULT_PREVIEW_PROPS.topMil),
      linksMil: num(inputs["preview-prop-links-mil"], DEFAULT_PREVIEW_PROPS.linksMil),
    });
  }

  function num(inp, fallback) {
    const n = parseFloat(inp?.value ?? "");
    return Number.isFinite(n) ? n : fallback;
  }

  function setActive(active) {
    mount.hidden = !active;
  }

  return {
    getProps: () => ({ ...state }),
    /** @param {Partial<PreviewProps>} patch */
    patchProps(patch) {
      state = { ...state, ...patch };
      for (const v of velden) {
        if (!(v.key in patch)) continue;
        if (v.kind === "color") {
          setColorPair(v.key, String(state[v.key]));
          continue;
        }
        const inp = inputs[v.id];
        if (inp) inp.value = sliderValueForState(v, state[v.key]);
      }
      hooks.onChange({ ...state });
    },
    setActive,
    reset: () => {
      state = { ...DEFAULT_PREVIEW_PROPS };
      for (const v of velden) {
        if (v.kind === "color") {
          setColorPair(v.key, String(state[v.key]));
          continue;
        }
        const inp = inputs[v.id];
        if (inp) inp.value = sliderValueForState(v, state[v.key]);
      }
      hooks.onChange({ ...state });
    },
  };
}
/* ============================================================
 * module:    speech-listener
 * doel:      voorlezen alleen via data-speech-hover / data-speech-click
 *            respecteert speech-lang-prefs (geluid uit = geen utterance)
 * exports:   initSpeechListener, cancelSpeech
 * gebruikt:  speech-lang-prefs.js
 * niet:      text-roles.js, menubalk-UI, examples.js
 * ============================================================ */

import { getSpeechLang, isSpeechSoundOn, onSpeechPrefsChange } from "./speech-lang-prefs.js";

const HOOK_ATTR = "data-speech-hover";
const CLICK_ATTR = "data-speech-click";

/** @type {SpeechSynthesisUtterance | null} */
let actief = null;

/** BCP-47 voor Web Speech API */
const LANG_MAP = { nl: "nl-NL", en: "en-US" };

export function cancelSpeech() {
  if (typeof speechSynthesis === "undefined") return;
  speechSynthesis.cancel();
  actief = null;
}

/**
 * @param {HTMLElement} el
 * @returns {string}
 */
function tekstVoorElement(el) {
  const lang = getSpeechLang();
  const keyed = el.getAttribute(lang === "en" ? "data-speech-en" : "data-speech-nl");
  const vast = el.getAttribute("data-speech-text");
  const bron = keyed || vast || el.textContent || "";
  return String(bron).trim();
}

/**
 * @param {string} text
 */
function spreek(text) {
  if (!text || !isSpeechSoundOn()) return;
  if (typeof speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined") {
    return;
  }
  cancelSpeech();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = LANG_MAP[getSpeechLang()] ?? LANG_MAP.nl;
  actief = u;
  speechSynthesis.speak(u);
}

/**
 * @param {ParentNode} [root]
 * @returns {() => void} teardown
 */
export function initSpeechListener(root = document) {
  const scope = /** @type {ParentNode} */ (root);
  let soundOn = isSpeechSoundOn();

  const prefsOff = onSpeechPrefsChange(({ soundOn: aan }) => {
    soundOn = aan;
    if (!aan) cancelSpeech();
  });

  const hoverSel = `[${HOOK_ATTR}]`;
  const clickSel = `[${CLICK_ATTR}]`;

  /** @param {Event} ev */
  function onPointerOver(ev) {
    if (!soundOn) return;
    const t = ev.target;
    if (!(t instanceof Element)) return;
    const el = t.closest(hoverSel);
    if (!el || !(el instanceof HTMLElement)) return;
    const text = tekstVoorElement(el);
    if (text) spreek(text);
  }

  /** @param {Event} ev */
  function onPointerOut(ev) {
    const t = ev.target;
    if (!(t instanceof Element)) return;
    const el = t.closest(hoverSel);
    if (!el) return;
    const related = ev.relatedTarget;
    if (related instanceof Element && el.contains(related)) return;
    cancelSpeech();
  }

  /** @param {Event} ev */
  function onClick(ev) {
    if (!soundOn) return;
    const t = ev.target;
    if (!(t instanceof Element)) return;
    const el = t.closest(clickSel);
    if (!el || !(el instanceof HTMLElement)) return;
    const text = tekstVoorElement(el);
    if (text) spreek(text);
  }

  scope.addEventListener("mouseover", onPointerOver);
  scope.addEventListener("mouseout", onPointerOut);
  scope.addEventListener("click", onClick);

  return () => {
    prefsOff();
    scope.removeEventListener("mouseover", onPointerOver);
    scope.removeEventListener("mouseout", onPointerOut);
    scope.removeEventListener("click", onClick);
    cancelSpeech();
  };
}
/* ============================================================
 * module:    speech-lang-prefs
 * doel:      sitewide voorkeuren NL/EN + geluid aan/uit (menubalk schrijft)
 * exports:   getSpeechLang, setSpeechLang, isSpeechSoundOn, setSpeechSoundOn,
 *            onSpeechPrefsChange, SPEECH_PREFS_KEYS
 * gebruikt:  localStorage (browser)
 * niet:      speech-listener (andersom wel), examples.js
 * ============================================================ */

export const SPEECH_PREFS_KEYS = {
  lang: "methodiek.speech.lang",
  sound: "methodiek.speech.sound",
};

const PREFS_EVENT = "methodiek:speech-prefs";

/** @typedef {'nl' | 'en'} SpeechLang */

/** @returns {SpeechLang} */
export function getSpeechLang() {
  try {
    const raw = localStorage.getItem(SPEECH_PREFS_KEYS.lang);
    return raw === "en" ? "en" : "nl";
  } catch {
    return "nl";
  }
}

/** @param {string} lang */
export function setSpeechLang(lang) {
  const next = lang === "en" ? "en" : "nl";
  try {
    localStorage.setItem(SPEECH_PREFS_KEYS.lang, next);
  } catch {
    /* private mode */
  }
  emitPrefs();
  return next;
}

/** @returns {boolean} */
export function isSpeechSoundOn() {
  try {
    const raw = localStorage.getItem(SPEECH_PREFS_KEYS.sound);
    if (raw === "0" || raw === "false") return false;
    return true;
  } catch {
    return true;
  }
}

/** @param {boolean} aan */
export function setSpeechSoundOn(aan) {
  try {
    localStorage.setItem(SPEECH_PREFS_KEYS.sound, aan ? "1" : "0");
  } catch {
    /* private mode */
  }
  emitPrefs();
  return aan;
}

/** @returns {{ lang: SpeechLang, soundOn: boolean }} */
export function getSpeechPrefs() {
  return { lang: getSpeechLang(), soundOn: isSpeechSoundOn() };
}

function emitPrefs() {
  const detail = getSpeechPrefs();
  window.dispatchEvent(new CustomEvent(PREFS_EVENT, { detail }));
}

/**
 * @param {(prefs: { lang: SpeechLang, soundOn: boolean }) => void} fn
 * @returns {() => void}
 */
export function onSpeechPrefsChange(fn) {
  if (typeof fn !== "function") return () => {};
  const handler = (ev) => fn(/** @type {CustomEvent} */ (ev).detail);
  window.addEventListener(PREFS_EVENT, handler);
  window.addEventListener("storage", (ev) => {
    if (!ev.key || ev.key === SPEECH_PREFS_KEYS.lang || ev.key === SPEECH_PREFS_KEYS.sound) {
      fn(getSpeechPrefs());
    }
  });
  return () => window.removeEventListener(PREFS_EVENT, handler);
}
/* ============================================================
 * module:    cat-sync
 * doel:      lab-export → cat-config.{preset}.* op schijf (lokaal)
 * exports:   syncCatFiles, listCatPresets, normalizeCatPresetSlug, CAT_SYNC_ENDPOINT
 * ============================================================ */

export const CAT_SYNC_ENDPOINT = new URL("./cat-sync.php", import.meta.url).pathname;

const SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,31}$/;

/** @param {string} raw */
export function normalizeCatPresetSlug(raw) {
  let s = String(raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9_-]/g, "");
  if (s.length > 32) s = s.slice(0, 32);
  if (!SLUG_RE.test(s)) return "";
  return s;
}

/** @returns {Promise<string[]>} */
export async function listCatPresets() {
  let res;
  try {
    res = await fetch(`${CAT_SYNC_ENDPOINT}?action=presets`);
  } catch {
    return ["kristal"];
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok || !Array.isArray(data.presets)) {
    return ["kristal"];
  }
  return data.presets.length ? data.presets : ["kristal"];
}

/**
 * @param {{ slug: string, json: string, css: string }} payload
 * @returns {Promise<{ ok: true, files: string[], preset: string, presets?: string[] }>}
 */
export async function syncCatFiles(payload) {
  const slug = normalizeCatPresetSlug(payload.slug);
  if (!slug) {
    throw new Error("Kies een preset-naam (letters/cijfers, bijv. kristal of glas-menu)");
  }
  let res;
  try {
    res = await fetch(CAT_SYNC_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, slug }),
    });
  } catch {
    throw new Error(
      "Sync niet bereikbaar. Gebruik geen file:// — start: cd methodiek && npm run serve"
    );
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) {
    throw new Error(data.error || `Sync mislukt (${res.status})`);
  }
  return data;
}

/** @deprecated gebruik syncCatFiles */
export async function syncKristalCatFiles(payload) {
  return syncCatFiles({ slug: "kristal", ...payload });
}
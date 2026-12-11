/* ============================================================
 * module:    reel
 * doel:      reels uit multimedia/reels/ roteren in .reel__video
 * exports:   initReelRotatie
 * gebruikt:  multimedia/reels/manifest.json
 * ============================================================ */

const REEL_DIR = new URL("../multimedia/reels/", import.meta.url);

async function haalReels() {
  try {
    const res = await fetch(new URL("manifest.json", REEL_DIR));
    const data = await res.json();
    if (Array.isArray(data?.bestanden) && data.bestanden.length) return data.bestanden;
  } catch {
    /* manifest ontbreekt of leeg */
  }
  return [];
}

export async function initReelRotatie(root = document) {
  const video = root.querySelector(".reel__video[data-reel-rotatie]");
  if (!video) return;

  const bestanden = await haalReels();
  if (!bestanden.length) return;

  let idx = 0;
  const url = (naam) => new URL(naam, REEL_DIR).href;

  const houder = video.closest(".reel");
  const vlak = video.closest(".reel__vlak");

  const fadeMs = () => {
    const ref = houder ?? vlak;
    if (!ref) return 280;
    const raw = getComputedStyle(ref).getPropertyValue("--reel-fade-ms").trim();
    const n = parseInt(raw, 10);
    return Number.isFinite(n) ? n : 280;
  };

  const speel = async (i) => {
    if (bestanden.length === 1) video.setAttribute("loop", "");
    else video.removeAttribute("loop");
    video.src = url(bestanden[i]);
    video.load();
    await new Promise((resolve) => {
      if (video.readyState >= 2) resolve();
      else video.addEventListener("loadeddata", resolve, { once: true });
    });
    video.play().catch(() => {});
  };

  const wachtFade = (naarDonker) =>
    new Promise((resolve) => {
      if (!vlak) {
        resolve();
        return;
      }
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        vlak.classList.toggle("is-fade-donker", naarDonker);
        resolve();
        return;
      }
      const ms = fadeMs();
      const klaar = () => {
        vlak.removeEventListener("transitionend", bijEnd);
        clearTimeout(tik);
        resolve();
      };
      const bijEnd = (e) => {
        if (e.target !== vlak || e.propertyName !== "opacity") return;
        klaar();
      };
      vlak.addEventListener("transitionend", bijEnd);
      const tik = setTimeout(klaar, ms + 40);
      vlak.classList.toggle("is-fade-donker", naarDonker);
    });

  const wisselVolgende = async () => {
    if (bestanden.length <= 1) return;
    await wachtFade(true);
    idx = (idx + 1) % bestanden.length;
    await speel(idx);
    await wachtFade(false);
  };

  video.addEventListener("ended", () => {
    wisselVolgende();
  });

  void speel(0);
}
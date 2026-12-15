/* ============================================================
 * module:    campo-reels
 * doel:      PR11 — staande video's (9:16) na elkaar afspelen, zonder geluid
 * markup:    [data-reels] met data-reel-beelden="multimedia/reels/a.mp4,…" (index.php)
 *            leeg = alleen het posterbeeld (plaatshouder), geen knoppen
 * gedrag:    speelt alleen als de video in beeld is (scheelt data en stroom);
 *            na afloop de volgende; pauzeknop (WCAG 2.2.2) en "volgende";
 *            prefers-reduced-motion → niet vanzelf starten, wel met de knop.
 * ============================================================ */

function initReels(root) {
  const lijst = (root.getAttribute("data-reel-beelden") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!lijst.length) return;

  const video = root.querySelector(".reels__video");
  const poster = root.querySelector(".reels__poster");
  const knoppen = root.querySelector(".reels__knoppen");
  const pauze = root.querySelector("[data-reels-pauze]");
  const volgende = root.querySelector("[data-reels-volgende]");
  if (!(video instanceof HTMLVideoElement)) return;

  const rustig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let idx = 0;
  let gepauzeerd = rustig; // gebruiker (of systeeminstelling) wil stilstand
  let inBeeld = false;

  const zetKnop = () => {
    if (!pauze) return;
    for (const el of pauze.querySelectorAll("[data-reels-als]")) {
      el.hidden = el.getAttribute("data-reels-als") !== (gepauzeerd ? "pauze" : "loopt");
    }
  };

  const laad = (i) => {
    idx = (i + lijst.length) % lijst.length;
    video.src = new URL(lijst[idx], document.baseURI).href;
    video.loop = lijst.length === 1;
    video.load();
  };

  const speel = () => {
    if (gepauzeerd || !inBeeld) return;
    video.play().catch(() => {
      gepauzeerd = true; // autoplay geweigerd: wachten op de knop
      zetKnop();
    });
  };

  video.hidden = false;
  if (poster) {
    video.poster = poster.currentSrc || poster.src;
    poster.hidden = true;
  }
  if (knoppen) knoppen.hidden = lijst.length === 0;
  if (volgende) volgende.hidden = lijst.length < 2;
  zetKnop();

  video.addEventListener("ended", () => {
    laad(idx + 1);
    speel();
  });
  pauze?.addEventListener("click", () => {
    gepauzeerd = !gepauzeerd;
    zetKnop();
    if (gepauzeerd) video.pause();
    else {
      if (!video.currentSrc) laad(idx);
      speel();
    }
  });
  volgende?.addEventListener("click", () => {
    laad(idx + 1);
    speel();
  });

  new IntersectionObserver(
    (items) => {
      for (const it of items) {
        inBeeld = it.isIntersecting;
        if (inBeeld) {
          if (!video.currentSrc) laad(idx);
          speel();
        } else {
          video.pause();
        }
      }
    },
    { threshold: 0.35 },
  ).observe(video);
}

for (const el of document.querySelectorAll("[data-reels]")) initReels(el);

/* ============================================================
 * module:    campo-reels
 * doel:      PR11 — staande video's (9:16) die elkaar automatisch afwisselen
 * markup:    [data-reels] met data-reel-beelden="multimedia/reels/a.mp4,…" (index.php)
 *            leeg = alleen het posterbeeld (plaatshouder), geen iconen
 * gedrag:    speelt alleen als de video in beeld is (scheelt data en stroom);
 *            na afloop de volgende; geluid standaard UIT (icoon op de video);
 *            pauzeren (WCAG 2.2.2) met het pauze-icoon of door op de video te tikken;
 *            prefers-reduced-motion → niet vanzelf starten, wel met het icoon.
 * ============================================================ */

/** Zet per knop de zichtbare variant (svg + verborgen naam) die bij de toestand hoort. */
function toon(knop, attr, waarde) {
  if (!knop) return;
  for (const el of knop.querySelectorAll(`[${attr}]`)) {
    el.hidden = el.getAttribute(attr) !== waarde;
  }
}

function initReels(root) {
  const lijst = (root.getAttribute("data-reel-beelden") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!lijst.length) return;

  const video = root.querySelector(".reels__video");
  const poster = root.querySelector(".reels__poster");
  const iconen = root.querySelector(".reels__iconen");
  const pauze = root.querySelector("[data-reels-pauze]");
  const geluid = root.querySelector("[data-reels-geluid]");
  if (!(video instanceof HTMLVideoElement)) return;

  const rustig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let idx = 0;
  let gepauzeerd = rustig; // gebruiker (of systeeminstelling) wil stilstand
  let inBeeld = false;
  let metGeluid = false; // standaard uit; browsers staan geluid pas toe na een klik

  const zetPauze = () => toon(pauze, "data-reels-als", gepauzeerd ? "pauze" : "loopt");
  const zetGeluid = () => {
    video.muted = !metGeluid;
    toon(geluid, "data-reels-geluid-als", metGeluid ? "aan" : "uit");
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
      gepauzeerd = true; // autoplay geweigerd: wachten op het pauze-icoon
      zetPauze();
    });
  };

  const wisselPauze = () => {
    gepauzeerd = !gepauzeerd;
    zetPauze();
    if (gepauzeerd) video.pause();
    else {
      if (!video.currentSrc) laad(idx);
      speel();
    }
  };

  video.hidden = false;
  if (poster) {
    video.poster = poster.currentSrc || poster.src;
    poster.hidden = true;
  }
  if (iconen) iconen.hidden = false;
  zetPauze();
  zetGeluid();

  video.addEventListener("ended", () => {
    laad(idx + 1);
    speel();
  });
  pauze?.addEventListener("click", wisselPauze);
  // Tikken op de video zelf = pauzeren/verder (extra; het icoon blijft de toegankelijke weg).
  video.addEventListener("click", wisselPauze);
  geluid?.addEventListener("click", () => {
    metGeluid = !metGeluid;
    zetGeluid();
    // Geluid aanzetten bij een stilstaande video = ook afspelen: dat is wat je verwacht.
    if (metGeluid && gepauzeerd) wisselPauze();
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

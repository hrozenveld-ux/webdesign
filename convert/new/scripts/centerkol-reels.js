/** Centerkol reels — wisselt video’s na afloop. */
function initReelsRotator(root) {
  const video = root.querySelector("[data-reels-video]");
  const manifestEl = root.querySelector("[data-reels-manifest]");
  if (!video || !manifestEl) return;

  let items;
  try {
    items = JSON.parse(manifestEl.textContent.trim());
  } catch {
    return;
  }
  if (!Array.isArray(items) || items.length === 0) return;

  let index = 0;

  const speelIndex = (i) => {
    const item = items[i];
    if (!item?.src) return;
    video.setAttribute("aria-label", item.titel || "Reel");
    video.src = item.src;
    video.load();
    const p = video.play();
    if (p?.catch) p.catch(() => {});
  };

  video.addEventListener("ended", () => {
    index = (index + 1) % items.length;
    speelIndex(index);
  });

  speelIndex(0);
}

document.querySelectorAll("[data-reels-rotator]").forEach(initReelsRotator);
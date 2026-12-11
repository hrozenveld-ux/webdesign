(function () {
  const nav = document.getElementById("mainNav");
  if (!nav) return;

  const items = nav.querySelectorAll(".nav-item");
  const toggle = document.querySelector("[data-nav-toggle]");

  function isDesktop() {
    return window.matchMedia("(min-width: 768px)").matches;
  }

  function closeAll(except) {
    items.forEach((item) => {
      if (item === except) return;
      item.classList.remove("is-open");
      const btn = item.querySelector(".nav-parent");
      if (btn) btn.setAttribute("aria-expanded", "false");
    });
  }

  items.forEach((item) => {
    const btn = item.querySelector(".nav-parent");
    if (!btn) return;

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      if (isDesktop()) return;
      const open = !item.classList.contains("is-open");
      closeAll(open ? item : null);
      item.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });

    item.addEventListener("mouseenter", () => {
      if (!isDesktop()) return;
      item.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
    });
    item.addEventListener("mouseleave", () => {
      if (!isDesktop()) return;
      item.classList.remove("is-open");
      btn.setAttribute("aria-expanded", "false");
    });
  });

  document.addEventListener("click", (e) => {
    if (e.target.closest(".nav-item")) return;
    closeAll(null);
  });

  if (toggle) {
    toggle.addEventListener("click", () => {
      const open = !nav.classList.contains("open");
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      if (!open) closeAll(null);
    });
  }
})();
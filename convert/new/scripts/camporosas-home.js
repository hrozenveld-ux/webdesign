/* Home: sfeer-gallery met Camporosas-beelden */
import { qa } from "./kern/dom.js";
import { initGallery } from "./gallery/gallery.js";

const SFEER = [
  { id: "h1", naam: "Statement", beeld: "multimedia/hero1.png" },
  { id: "h2", naam: "Atelier", beeld: "multimedia/hero2.png" },
  { id: "h3", naam: "Seizoen", beeld: "multimedia/hero3.png" },
  { id: "t1", naam: "Collectie", beeld: "assets/sfeer/img-07.jpg" },
  { id: "t2", naam: "Detail", beeld: "assets/sfeer/img-19.jpg" },
  { id: "t3", naam: "Sfeer", beeld: "assets/sfeer/img-24.jpg" }
];

qa("[data-gallery]").forEach((bak) =>
  initGallery(bak, {
    tegels: SFEER,
    onOpen: (tegel) => {
      const el = document.querySelector("#gallery-keuze");
      if (el) el.textContent = tegel.naam;
    }
  })
);
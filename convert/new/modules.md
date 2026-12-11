# Moduleregister

| module | doel | exports | gebruikt |
|--------|------|---------|----------|
| scripts/kern/dom.js | korte DOM-helpers | `q`, `qa`, `maak` | — |
| scripts/gallery/gallery.js | tegelwanden tekenen en kiezen | `TEGELS`, `TEGELS_BEELD`, `initGallery` | kern/dom.js |
| scripts/app.js | home starten | — | kern, gallery |
| webshop/shop.js | winkelpagina starten | — | webshop, product, overlay, mandje |
| webshop/webshop.js | winkel tekenen via gallery | `laadWebshop` | scripts/gallery, producten.js, partners.js |
| webshop/producten.js | catalogus laden | `WINKEL`, `haalCatalogus`, `euro`, `productById` | php catalogus of artikelen/catalogus.json |
| webshop/partners.js | partnertegels tussen artikelen | `mengPartners`, `pasPartnerTitels` | partners/{id}/gold.txt of platina.txt |
| webshop/overlay.js | modal-shell (dim, Esc) | `initOverlay`, `openOverlay`, `sluitOverlay`, `isOverlayOpen`, `overlaySoort` | kern/dom.js |
| webshop/product.js | product-modal | `openProduct` | overlay, mandje, producten |
| webshop/mandje.js | mandje, badge, afrekenen | `initMandje`, `voegToe`, `toonMandje`, `toonTerug` | overlay, producten |
| webshop/php/webshop.php | catalogus, betaling, webhook, status | — | catalogus.php, Mollie |
| webshop/php/catalogus.php | sqlite-artikelen + artikelmap + partners | — | sqlite3, artikelen/{code}/, partners/ |

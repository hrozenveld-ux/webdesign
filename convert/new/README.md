# Camporosas — nieuwe site (`/new`)

Volledig **zelfstandige** site op basis van de WebDesign-methodiek. Alle code, data en media staan onder `new/`; er zijn **geen runtime-koppelingen** naar de oude site-root.

**URL:** bijv. `https://camporosas.nl/new/`

## Mappen

| Pad | Functie |
|-----|---------|
| `data/` | Instellingen, producten, abonnementen, contactberichten (JSON) |
| `multimedia/`, `assets/` | Beelden voor home/sfeer en producten |
| `scripts/`, `webshop/` | Methodiek (podium, gallery, winkel) |
| `tools/sync-catalogus.php` | `data/products.json` → `webshop/artikelen/` |

## Catalogus bijwerken

```bash
php tools/sync-catalogus.php
```

## Afhankelijkheden

- PHP voor contact, abonnementenpagina en winkelcatalogus (`webshop/php/`).
- Mollie: kopieer `webshop/php/config.voorbeeld.php` naar `config.php` en vul de key in (alleen binnen `new/`).

Zie `LEESWIJZER.md` en `webshop.md` voor de methodiek.
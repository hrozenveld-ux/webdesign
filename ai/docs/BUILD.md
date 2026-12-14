# Productiebuild (JS/CSS beschermen)

Geen externe server, geen licentiekosten.

## Mappen

```
methodiek/dist/
  input/<sitenaam>/    ← leesbare website hier zetten
  output/<sitenaam>/   ← beschermde versie na de build
```

Je ontwikkelt in `websites/<naam>/` (autonoom, zonder runtime-afhankelijkheid van `methodiek/`). Voor publicatie: die map in **input**, build draaien, **output** online zetten. Checklist vóór copy: `websites/LEESMIJ.txt`. Zo blijven bron en gecodeerde versie per site duidelijk gescheiden.

---

## 1. Eenmalig: Node.js

- [https://nodejs.org](https://nodejs.org) · [downloads](https://nodejs.org/en/download) (LTS)

```bash
node -v
npm -v
```

```bash
cd /var/www/html/WebDesign/methodiek
npm install
```

Tools (lokaal, gratis): [esbuild](https://esbuild.github.io) · [javascript-obfuscator](https://github.com/javascript-obfuscator/javascript-obfuscator)

---

## 2. Website in input zetten

Nieuwe site:

```bash
cd methodiek/websites && cp -a ../backbone <naam> && rm -r <naam>/modules
# herstart voorbeeld: mv camporosas camporosas_oud && cp -a ../backbone camporosas && rm -r camporosas/modules
```

Start **`index.php`**. Optioneel: `galerij/` / `webshop/` uit de kopie verwijderen als niet nodig. Bouw in `websites/`, daarna kant-en-klare site naar `dist/input/`. Zie `backbone/LEESMIJ.txt` en `websites/LEESMIJ.txt`.

`cp -a backbone` neemt **`i18n/`** mee (HTML + JSON) naar `websites/<naam>/i18n/`. Tekst-Id-prefix: `MN-` / `PR#-` / `FT-`. Build/upload: runtime laadt `i18n/text.<lang>.json` vanuit de site-root; HTML-sheets zijn authoring.

De loop hieronder kopieert de **methodiek-demo** (`index.html`) — alleen voor snapshot van de werkplaats, niet voor een klantmap.

```bash
mkdir -p dist/input/mijnsite
# Kopieer de leesbare site naar dist/input/mijnsite/
# (html, scripts/, webshop/, multimedia/, i18n/, …)
```

Voorbeeld met de demo-methodiek (vanuit `methodiek/`):

```bash
mkdir -p dist/input/methodiek-demo
for item in index.html webshop.html examples.html .htaccess scripts webshop multimedia; do
  [[ -e $item ]] && cp -a "$item" dist/input/methodiek-demo/
done
```

Niet de hele `methodiek/`-map inkl. `dist/`/`node_modules` naar input kopiëren.

---

## 3. Bouwen

```bash
./build.sh mijnsite          # één site
./build.sh                   # alle mappen in input/
./build.sh mijnsite --light  # alleen minify, minder obfuscatie
```

Resultaat: `dist/output/mijnsite/`

**Input wordt niet overschreven.** Alleen de bijbehorende output-map wordt vernieuwd.

---

## 4. Online

Zet de **inhoud** van `dist/output/<sitenaam>/` op de server.  
PHP: `config.voorbeeld.php` → `config.php` op de host.

---

## 5. Wat dit wél / niet doet

| Wel | Niet |
|-----|------|
| JS moeilijker leesbaar | Geheim voor AI/analist |
| CSS kleiner | Classnamen geheim |
| Duidelijke input/output per site | Vervanging van speler/partituur (WERKINSTRUCTIE §1.1) |

---

## Problemen?

- Geen sites → eerst map onder `dist/input/` maken.
- `node: niet gevonden` → Node installeren of `~/.local/node`.
- Build-fout → `./build.sh sitenaam --light` proberen.

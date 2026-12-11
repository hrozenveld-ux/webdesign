# CodeShield

## Technisch ontwerp — polymorfe beschermingscompiler (JavaScript, CSS, markup)

**Status:** normatief ontwerp (implementatiegericht)  
**Versie:** 0.2  
**Doel:** productie-artefacten zo produceren dat het **terugbrengen naar leesbare, originele structuur** extreem tijdrovend, foutgevoelig en economisch onaantrekkelijk wordt — zonder de ontwikkelervaring of runtime-prestaties merkbaar te schaden.

**Kernbelofte (realistisch):** geen onkraakbare clientcode; wel **maximale reconstructiekosten** binnen de grenzen van wat een browser kan uitvoeren.

---

## 1. Samenvatting

CodeShield is een zelfstandige **productiecompiler** tussen normale ontwikkeling en publicatie. De ontwikkelaar werkt altijd met leesbare bron. Alle bescherming gebeurt in de **build**; de runtime voert alleen geoptimaliseerde, gecontroleerde output uit.

Het ontwerp streeft naar **maximale ontmoediging** voor analisten door combinatie van:

| Mechanisme | Effect op de analist |
|------------|----------------------|
| Polymorfe output per build | Geen stabiele “kaart”; handleidingen van vorige builds verouderen |
| Visueel verwarrende identifiers (Chimera) | Woordenlijsten, grep en geheugen falen |
| Gefragmenteerde logica over modules | Geen lineaire leeservaring |
| CSS + markup + JS in één rename-grafiek | Geen isolate CSS- of JS-only analyse |
| Selectieve control-flow + decoys | Misleidende paden en dode takken (alleen waar getest) |
| Ondertekend manifest + build-identiteit | Integriteit en opsporing, geen “stille” kopieën |

**Absolute grens:** bedrijfslogica, geheimen, autorisatie en prijzen blijven op de server. CodeShield is een **vertragings-, verwarrings- en integriteitslaag**, geen vervanging voor backend-beveiliging.

---

## 2. Uitgangspunten: ontwikkeling, build, productie

Deze drie modi zijn **normatief**. Geen enkele beschermingslaag mag de verkeerde modus aantasten.

### 2.1 Development (`codeshield.mode = "development"`)

| Regel | Toelichting |
|-------|-------------|
| Geen obfuscatie | Geen identifier-transformatie, geen control-flow, geen string-versleuteling |
| Geen hashing of runtime-integriteit | Geen manifestcheck in de browser |
| Geen polymorfe varianten | Stabiele output voor lokale debugging |
| Source maps | Volledige, publiek voor dev server (lokaal) |
| Tooling | Normale bundler (esbuild/Vite) zonder CodeShield-transformaties, of passthrough |

**Doel:** identieke DX als zonder CodeShield.

### 2.2 Build (`codeshield.mode = "build"`)

| Regel | Toelichting |
|-------|-------------|
| Alle zware transformaties | AST, Chimera-mapping, polymorfie, CSS/markup-sync, manifest, handtekening |
| Geen runtime-generatie van bescherming | Geen `Function`/`eval` om namen te decoderen tenzij expliciet in allowlist en getest |
| Deterministisch reproduceerbaar met seed | Zelfde seed + lockfile → zelfde artefacten |
| Privé artefacten | Identifier-mapping, interne source maps alleen in beveiligde opslag |
| Prestatiebudget | Buildtijd mag stijgen; runtime blijft binnen budget (§5) |

### 2.3 Production (`codeshield.mode = "production"`)

| Regel | Toelichting |
|-------|-------------|
| Alleen gevalideerde artefacten | Pipeline weigert deploy zonder geldige handtekening en tests |
| Minimale runtime | Geen periodieke integrity-polls in de browser (standaard uit) |
| Publiek geen source maps | Nooit op CDN of in `*.map` naast bundles |
| Optioneel SRI op CDN | Browser hash-check van statische URL’s; los van manifest (§13) |

---

## 3. Doelmetriek: maximale reconstructiekosten

Bescherming is **geslaagd** wanneer een gemiddeld gemotiveerde analist (intermediair+) onder realistische omstandigheden **niet** binnen acceptabele tijd tot een onderhoudbare “originele staat” komt.

### 3.1 Wat “originele staat” betekent

Herstel van:

- Herkenbare functie- en componentnamen
- Logische modulegrenzen en dependency-verhaal
- CSS-designsysteem (tokens, BEM-achtige structuur)
- Commentaar en intentie
- Stabiele structuur tussen builds

CodeShield hoeft reverse engineering niet onmogelijk te maken; het moet **volledige reconstructie** naar dat niveau **duurder maken dan herontwerp**.

### 3.2 Meetbare ontmoedigings-KPI’s (per release-profiel)

Meet na elke release ten opzichte van een **gewone minified build** (nulmeting):

| KPI | Meting | Doel (profiel `maximumDeterrence`) |
|-----|--------|-------------------------------------|
| Identificeerbare symbolen | Automatische scan op bekende patronen uit bron | ≥ 95% interne symbolen getransformeerd |
| Cross-artifact consistentie | Zelfde Chimera-namen in JS/CSS/HTML waar gekoppeld | 100% via rename-grafiek |
| Build-tot-build verschil | Hamming-achtig verschil op token-niveau tussen twee seeds | ≥ 40% tokens verschillen |
| Reviewer-tijd | Timeboxed taak: “leg checkout-flow uit” | ≥ 8× nulmeting |
| Automatische de-obfuscatie | Triviale tools (beautify + woordenlijst) | Geen herkenbare structuur |
| Runtime overhead | LCP, TBT, bundle parse op referentieapp | Binnen budget §5 |

---

## 4. Ontwerpprincipes (v0.2)

1. **Leesbare broncode blijft leidend** — productie wordt altijd uit bron geregenereerd.
2. **Automatisering boven handwerk** — geen handmatig patchen van productie.
3. **Semantische veiligheid** — transformaties wijzigen gedrag niet (bewijs via tests, §14).
4. **Variatie per productiebuild** — nieuwe seed → nieuwe interne organisatie en mapping.
5. **Gelaagde verdediging** — geen enkele laag is voldoende.
6. **Kosten-baten per laag** — elke laag moet KPI’s verbeteren (§3.2) binnen zijn budget (§5).
7. **Backend = vertrouwensgrens** — server beslist over rechten en waarde.
8. **Ontmoediging > geheimhouding** — verwarring, fragmentatie en instabiliteit tussen builds.

---

## 5. Prestatiebudgetten (normatief)

| Onderdeel | Runtime-impact | Build-impact | Default `maximumDeterrence` |
|-----------|----------------|--------------|----------------------------|
| Minificatie | Geen nadeel | Laag | Aan |
| Identifier-transformatie (Chimera) | Geen nadeel | Middel | Aan |
| CSS-transformatie | Geen merkbaar nadeel | Middel | Aan |
| Markup-sync | Geen nadeel | Middel | Aan |
| Polymorfe module-indeling | Geen nadeel | Hoog | Aan |
| Hash manifest | Geen (client) | Laag | Aan |
| Handtekeningcontrole | Alleen pipeline/deploy | Laag | Verplicht pipeline |
| Fragmentatie (module split) | ≤ +2% bundle parse tijd | Hoog | Allowlist |
| Control-flow-obfuscatie | ≤ +5% op betrokken chunks | Hoog | Allowlist, max 15% LOC |
| Runtime string-decode | **Standaard uit** | — | Uit |
| Decoy / dead paths | ≤ +3% bundle size | Middel | Beperkt |

**Harde drempels (productie):**

- Totale JS bundle (gzip): max **+8%** t.o.v. minified-only (excl. decoys; decoys tellen mee in totaal).
- **LCP**: max **+50 ms** op referentie (p75).
- **Total Blocking Time**: max **+30 ms** op referentie.
- **Buildtijd**: geen harde limiet; wel rapporteren per laag.

---

## 6. Architectuur

```text
Leesbare bron (JS, TS, CSS, HTML, templates)
      |
      v
Project scan + dependency graph
      |
      v
Protection surface resolver (preserve | transform | harden)
      |
      v
Build-orchestrator (seed, lockfile, cache keys)
      |
      +--> JS: parse AST -> transform pipeline -> bundle
      +--> CSS: PostCSS AST -> transform -> optimize
      +--> Markup: HTML/Vue/Svelte AST -> class/id/attr sync
      |
      v
Polymorfe generator (module order, variants, dispatch layout)
      |
      v
Chimera mapper (unified rename graph, collision check)
      |
      v
Post-bundle: allowlist hardening (fragmentatie, CFG)
      |
      v
SHA-256 + manifest + Ed25519
      |
      v
Equivalence gate (tests, metrics) -> artefacten of FAIL
```

### 6.1 Hoofdcomponenten

| Component | Verantwoordelijkheid |
|-----------|-------------------|
| Project scanner | Alle bronnen, entrypoints, dynamische imports, framework-specifieke bindingen |
| Surface resolver | Wat mag/getransformeerd worden (§8) |
| JS-engine | AST-transformaties, scope-safe rename, allowlist CFG |
| CSS-engine | Selectors, custom properties, keyframes, `@layer` |
| Markup-engine | `class`, `id`, `data-*` alleen indien geconfigureerd, template literals gekoppeld aan JS |
| Chimera-generator | 8–14 tekens, morfemen, spreiding, uniciteit |
| Polymorfe generator | Seed-gestuurde equivalences |
| Rename-grafiek | Enige waarheid voor cross-file symbolen |
| Hash / manifest / signing | Integriteit en build-identiteit |
| Equivalence gate | Tests + KPI’s vóór publicatie |

### 6.2 Vaste pipeline-volgorde (geen dubbele rename)

1. Parse & analyse (geen minify).
2. Surface toepassen (preserve-list vastleggen in grafiek).
3. Polymorfe **structurele** varianten (modulegrenzen, volgorde) — nog originele namen intern.
4. Chimera-mapping één keer toepassen op gehele grafiek (JS + CSS + markup).
5. Tree-shake + minify (esbuild/terser).
6. Post-bundle hardening alleen op allowlist-chunks.
7. Hash, manifest, sign.

**Regel:** na stap 4 verandert geen identifier meer tenzij build faalt en opnieuw start.

---

## 7. Chimera — identifier-systeem (visuele verwarring)

Eén **normatief** systeem voor interne identifiers (JS) en selector-/token-namen (CSS). HMAC mag als **seed-ingang** dienen, niet als leesbare eindvorm.

### 7.1 Eigenschappen

| Eigenschap | Waarde |
|------------|--------|
| Lengte | 8–14 tekens |
| Alfabet | `a-z`, `A-Z`, `0-9`, optioneel `_` (nooit aan begin in CSS classes) |
| Morfemen | 3–5 herkenbare **karaktergroepen** uit vaste pools, per build andere volgorde |
| Case | Afwisselend hoofd/klein binnen morfeen en tussen morfemen |
| Spreiding | Statistisch gelijkende identifiers over minimaal N verschillende modules (default N=5) |
| Uniciteit | Globale registry per build; collision → nieuwe morfeenshuffle |
| Reserved | ECMAScript reserved, strikte mode pitfalls, CSS invalid tokens uitgesloten |

### 7.2 Morfeenpools (voorbeeld)

Pools zijn **niet** echte woorden uit de applicatie; ze zijn visueel “bijna-meaningful”:

- Pool A: `tok`, `Buf`, `ctx`, `idx`, `ref`, `src`
- Pool B: `val`, `get`, `set`, `map`, `run`, `ops`
- Pool C: `xf`, `q8`, `m2`, `k9`, `z1`, `p4`

Generator (per symbool, seed-gestuurd):

```text
chimera = shuffle(pick(A), pick(B), pick(C), maybe(D)) -> join -> adjustCase -> truncate/pad to 8..14
```

**Gelijkende combinaties:** `ctxVal`, `Ctxval`, `cTxVaL9` kunnen **verschillende symbolen** zijn; spreiding zorgt dat ze in verschillende bestanden voorkomen.

### 7.3 Mapping en debugging

- Publiek: **geen** mapping.
- Intern (CI-only, encrypted artifact): `chimera-map.build-<id>.json` met `original -> chimera` alleen voor support met rolbeheer.
- Fout in productie: logging gebruikt **gehashte** symboolreferenties, geen plaintext mapping in browser.

### 7.4 Compressie

Chimera verlaagt herhaalde substring-compressie. **Mitigatie:** morfemenpool beperkt; metingen in §14; indien gzip +12% → morfeenpool verkleinen of lengte naar 8–10.

---

## 8. Protection surface — configuratie (normatief schema)

Elke identifier of selector valt in precies één zone:

| Zone | Betekenis |
|------|-----------|
| `preserve` | Geen rename (publieke API, third-party, `window.*`, contracten) |
| `transform` | Chimera + cross-file sync |
| `harden` | `transform` + fragmentatie en/of CFG (allowlist) |

### 8.1 Minimale `codeshield.config.json`

```json
{
  "$schema": "https://codeshield.example/schemas/config-v1.json",
  "mode": "build",
  "profile": "maximumDeterrence",
  "entry": ["src/main.ts"],
  "sources": {
    "javascript": ["src/**/*.ts", "src/**/*.js"],
    "css": ["src/**/*.css"],
    "markup": ["**/*.html", "src/**/*.vue", "src/**/*.svelte"]
  },
  "protectionSurface": {
    "preserve": {
      "javascript": {
        "globals": ["gtag", "Stripe"],
        "exports": ["initPublicWidget"],
        "paths": ["src/integrations/**/*.ts"]
      },
      "css": {
        "selectors": [":root", ".third-party-root"]
      },
      "markup": {
        "attributes": ["data-testid", "data-cy"]
      }
    },
    "harden": {
      "javascript": {
        "paths": ["src/commerce/pricing.ts", "src/commerce/checkout/**/*.ts"]
      }
    }
  },
  "chimera": {
    "lengthMin": 8,
    "lengthMax": 14,
    "spreadMinModules": 5
  },
  "polymorph": {
    "enabled": true,
    "seed": null,
    "recordSeedInManifest": true
  },
  "hardening": {
    "fragmentModules": true,
    "controlFlow": {
      "enabled": true,
      "maxAffectedLocPercent": 15
    },
    "decoys": {
      "enabled": true,
      "maxDecoyBytes": 32768
    }
  },
  "integrity": {
    "hashAlgorithm": "SHA-256",
    "signAlgorithm": "Ed25519",
    "publicKeyRef": "env:CODESHIELD_SIGN_PUBLIC"
  },
  "artifacts": {
    "emitPublicSourceMaps": false,
    "emitPrivateSourceMaps": true,
    "privateMapStorage": "ci:encrypted-artifacts"
  },
  "budgets": {
    "maxGzipBundleGrowthPercent": 8,
    "maxLcpMsDelta": 50,
    "maxTbtMsDelta": 30
  }
}
```

### 8.2 Profiel `maximumDeterrence` (default aanbevolen productie)

Automatisch:

- Chimera op alle `transform`-symbolen
- Polymorfie aan (nieuwe seed elke release-build tenzij `seed` vast voor reproduceerbaarheid)
- Markup-sync aan
- `harden` alleen op expliciete paden
- Decoys aan binnen byte-limiet
- Runtime string-decode uit
- Equivalence gate verplicht

---

## 9. Polymorfe generatie

### 9.1 Seed

- Cryptografisch veilig (`crypto.randomBytes` / `secrets`).
- Opgeslagen in manifest + buildadministratie; **geen** geheim in browser.
- Reproduceerbaar: `seed` + exacte toolversies (lockfile) + config hash.

### 9.2 Toegestane varianten (equivalentie-bewijs vereist)

- Chimera-mapping (altijd)
- Volgorde onafhankelijke declaraties (JS/CSS waar veilig)
- Module bundling-groepen binnen dependency-DAG
- Keuze uit **vooraf gedefinieerde** equivalente implementatievarianten (geen willekeurige herschikking met side-effects)
- Interne dispatch-tabel layout
- Permutatie van import-volgorde waar geen init-volgorde-afhankelijkheid

### 9.3 Verboden zonder extra testtier

- Willekeurige statement-reordering in modules met observables
- CSS property-volgorde waar cascade edge cases bestaan
- CFG op async/generator-heavy modules zonder dedicated suite

### 9.4 Build-cache

Cache key = `hash(sources) + hash(config) + seed + toolchain`.

- Zonder seed-wijziging: incrementele compile waar mogelijk.
- Nieuwe seed: volledige polymorfe invalidatie van rename en layout.

---

## 10. JavaScript-bescherming

### 10.1 Fasen (align met risico)

**Standaard (aan in `maximumDeterrence`):**

- Minificatie, comments weg, tree-shake
- Chimera rename (scope-safe)
- Publieke source maps uit
- Geen `//# sourceMappingURL` in output

**Allowlist hardening:**

- **Fragmentatie:** splits allowlist-modules in 2–5 chunks met indirecte exports; dependency graph blijft geldig
- **Control-flow flattening:** alleen op pure functies of blocks zonder `try/finally` + async tenzij getest
- **Decoys:** syntactisch geldige modules die nooit geïmporteerd worden; verwijzen naar Chimera-symbolen die op echte symbolen lijken

**Uit (default):**

- Runtime string decrypt loops
- `debugger` injecties
- Anti-devtools detectie (fragiel, UX/perf/schijnveiligheid)

### 10.2 Tooling

| Rol | Tool |
|-----|------|
| Bundling + minify | esbuild |
| AST transforms + Chimera | Babel plugin(s) of TypeScript transformer vóór bundle |
| Optioneel CFG | Dedicated Babel plugin, allowlist-only |

Eén primaire AST-route; esbuild minify **na** rename.

### 10.3 Maximale ontmoediging — tactieken

| Tactiek | Ontmoediging | Voorwaarde |
|---------|--------------|------------|
| Cross-module indirect calls | Call graph uit spreadsheet | Geen hot path zonder benchmark |
| Decoy call chains | Analist volgt misleidende paden | Max bytes budget |
| Variant implementations | Twee builds verschillen structureel | Variant registry |
| Verwijderen van inline structuur | Geen duidelijke “service layer” namen | Chimera + fragmentatie |

---

## 11. CSS-bescherming

### 11.1 Transformaties

- Class- en ID-selectors → Chimera (sync markup)
- Custom properties (`--*`) → Chimera; **preserve** voor `:root` contracten indien nodig
- `@keyframes` namen sync met JS `animationName` indien aanwezig
- Ongebruikte regels verwijderen waar analyse betrouwbaar is
- Equivalente outputvolgorde binnen cascade-safe gebied

### 11.2 Componentstructuren

Waar CSS aan componenten hangt:

- Hernoem **niet** alleen selectors; transformeer ook **nesting-relaties** en BEM-achtige patronen naar platte Chimera-classes zonder betekenis-hiërarchie.

Voorbeeld (conceptueel):

```css
/* bron */
.card__title--featured { color: var(--brand-accent); }

/* productie */
.Xk9mCtxVal2 { color: var(--pQm7zRef8); }
```

---

## 12. Markup-synchronisatie

**Verplicht** in `maximumDeterrence` wanneer CSS-classes in HTML voorkomen.

| Bron | Actie |
|------|--------|
| Statische HTML | class/id rewrite via AST |
| Vue/Svelte | Compiler-AST hooks of post-build met source maps intern |
| Template strings in JS | Gekoppeld via rename-grafiek (deelzelfde binding als CSS) |
| Dynamische classes | Alleen transformeren als waarden **build-time** opspelbaar zijn; anders `preserve` + lint warning |

Tests: snapshot van kritieke DOM-selectors met **productie**-klassen in testomgeving (niet preserve test-IDs).

---

## 13. Hashing, manifest en ondertekening

### 13.1 Manifest

```json
{
  "build_id": "2026-11-28-a1b2c3",
  "profile": "maximumDeterrence",
  "codeshield_version": "1.0.0",
  "seed_ref": "vault:build-seeds/2026-11-28",
  "toolchain_hash": "sha256-…",
  "algorithm": "SHA-256",
  "files": {
    "assets/app.js": "sha256-…",
    "assets/app.css": "sha256-…"
  },
  "chimera_stats": {
    "symbols_transformed": 1842,
    "build_diff_token_rate_next_seed": 0.44
  }
}
```

### 13.2 Waar controle plaatsvindt

| Fase | Controle | Verplicht |
|------|----------|-----------|
| CI / build | Hash manifest, handtekening, equivalence gate | Ja |
| Deploy / CDN publish | Handtekening + manifest match | Ja |
| Browser runtime | Standaard **geen** manifest verify | Nee (omzeilbaar) |
| CDN SRI | Optioneel per script-tag | Aanbevolen voor externe hosting |

Private key: secrets manager / aparte signing worker; nooit in webroot.

### 13.3 Build-identiteit en lekdetectie

- `build_id` in manifest
- Optionele niet-functionele **canary constants** in allowlist-chunks (geen PII)
- Gecombineerd met server access logs voor **verdachte** verspreiding, geen bewijs van individu zonder distributiegegevens

---

## 14. Equivalence gate en tests

Geen artefacten publiceren zonder:

### 14.1 Functionele tests

- Bestaande unit/e2e tegen **getransformeerde** build in CI
- `N` seeds (default 3): zelfde tests groen

### 14.2 Differentiële checks

- Bundle size / gzip binnen budget
- Geen onverwachte exposed globals
- CSS computed style snapshots op referentiepagina’s

### 14.3 Semantische regressie

- Property-based of snapshot voor rename-grafiek: elke `preserve`-naam ongewijzigd in output
- Geen reserved identifier collisions

---

## 15. Runtime en server

- Browser: voert geoptimaliseerde code uit; **geen** standaard decrypt-stubs.
- Server: authenticatie, autorisatie, prijzen, betalingen, rate limits, validatie van elke API-call.

Aanname: elke clientrequest kan door een aanvaller worden nagemaakt.

---

## 16. Aanvullende maatregelen (buiten CodeShield)

HTTPS, strikte CSP, SRI waar passend, dependency scanning, security headers, server-side autorisatie. Deze maken code niet geheim maar verkleinen het aanvalsoppervlak.

---

## 17. Wat maximaal ontmoedigend wél en niet belooft

| Wél | Niet |
|-----|------|
| Extreem hoge tijd om structuur te herkennen | Onmogelijkheid van inspectie |
| Instabiele analyse tussen builds | Geheimhouding van uitvoerbare code |
| Misleidende decoys en gelijkende namen | Betrouwbare DRM in de browser |
| Integriteit in de pipeline | Client die gebruiker niet kan aanpassen |
| Meetbare KPI’s | Complexiteit zonder bewijs |

---

## 18. Gefaseerde implementatie

| Fase | Inhoud | Acceptatie |
|------|--------|------------|
| 1 | Build pipeline, minify, hash, manifest, modes | Functioneel identiek + meetlat |
| 2 | Chimera + rename-grafiek JS/CSS/HTML | KPI symbolen ≥ 90% |
| 3 | Polymorfie + multi-seed tests | Diff rate ≥ 40% |
| 4 | Signing + deploy gate | Gebrekkige handtekening blokkeert |
| 5 | Allowlist hardening + decoys | Reviewer-tijd ≥ 8× nulmeting, budget groen |

---

## 19. Risico’s en mitigatie (uitgebreid)

| Risico | Mitigatie |
|--------|-----------|
| Gedragswijziging | AST-only, equivalence gate, gefaseerde CFG |
| HTML/JS mismatch | Verplichte markup-engine + grafiek |
| Te trage builds | Cache per seed, parallel AST |
| Support onmogelijk | Encrypted private maps + build_id |
| Schijnveiligheid | KPI’s verplicht; laag uit bij geen winst |
| Juridisch fingerprinting | Geen PII in watermarks |

---

## 20. Eindadvies — “perfecte” ontmoediging binnen de realiteit

De sterkste **haalbare** combinatie voor dit ontwerp:

1. **Server** bewaart alle echte waarde en beslissingen.
2. **`maximumDeterrence`**: Chimera + unified rename + polymorfie op elke release.
3. **Allowlist hardening** alleen op commercieel gevoelige modules.
4. **Decoys + fragmentatie** binnen byte- en perf-budget.
5. **Geen runtime crypto-theater** — alles zwaar in de build.
6. **Deploy alleen met handtekening en equivalence gate**.
7. **Meten**: elke release vergelijken met minified-only; geen regressie op §3.2 en §5.

**Kernformule v0.2:**

- Normale ontwikkeling (§2.1).  
- Gecontroleerde, polymorfe compilatie met visueel verwarrende identifiers (§7).  
- Cross-artifact synchronisatie (§8, §12).  
- Cryptografisch controleerbare artefacten in de pipeline (§13).  
- Maximale **tijd- en verwarringskosten** voor reconstructie, minimale kosten voor de echte gebruiker.

Dit document is de normatieve basis voor implementatie van CodeShield v1.0 onder profiel `maximumDeterrence`.

---

## Bijlage A — Checklist go-live

- [ ] `development` bypass getest door ontwikkelteam
- [ ] Geen publieke source maps op CDN
- [ ] `preserve`-lijst gereviewd (integraties, tests)
- [ ] 3 seeds equivalence groen
- [ ] KPI reviewer-tijd en diff rate gehaald
- [ ] Signing key buiten CI runners met alleen refs
- [ ] Rollback-procedure bij gefaalde gate gedocumenteerd

## Bijlage B — Relatie v0.1 → v0.2

| Onderwerp | v0.1 | v0.2 |
|---------|------|------|
| Dev/build/prod | Impliciet | §2 normatief |
| Identifier | Kort / HMAC optioneel | Chimera §7 |
| HTML | Waarschuwing | Markup-engine §12 |
| Prestatie | Algemeen | Budgettabel §5 |
| “Perfecte” beveiliging | Niet gedefinieerd | KPI ontmoediging §3 |
| Config | Compact | Volledig schema §8 |
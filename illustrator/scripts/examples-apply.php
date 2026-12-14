<?php
declare(strict_types=1);

/**
 * Sjabloon uit examples → websites/<site>/ (lokaal).
 * GET ?action=sites
 * POST { site, html, injectMode, paths[], css[], inits[], initMap }
 *
 * Startpagina site: index.php (voorkeur, backbone) of index.html (legacy).
 */

require_once __DIR__ . '/dev-veilig.php';
require_once __DIR__ . '/illustrator-bron-scan.php';

header('Content-Type: application/json; charset=utf-8');
// PHP-crash → leesbare JSON-fout i.p.v. kale "Serverfout (500)".
dev_json_fouten();
// Alleen deze computer via localhost, same-origin, JSON (zie dev-veilig.php).
dev_guard();

$methodiekRoot = realpath(dirname(__DIR__));
$projectRoot = $methodiekRoot !== false
    ? realpath($methodiekRoot . DIRECTORY_SEPARATOR . '..')
    : false;
$websitesRoot = $methodiekRoot . DIRECTORY_SEPARATOR . '..' . DIRECTORY_SEPARATOR . 'websites';
$backboneRoot = $projectRoot !== false
    ? $projectRoot . DIRECTORY_SEPARATOR . 'backbone'
    : false;
if ($methodiekRoot === false || !is_dir($websitesRoot)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'websites/ ontbreekt']);
    exit;
}

/** Backups van site-bestanden: <WebDesign>/.historie/<site>/ (buiten de webroot). */
function historie_map(string $websitesRoot, string $siteRoot): string
{
    $root = realpath($websitesRoot . DIRECTORY_SEPARATOR . '..') ?: dirname($websitesRoot);
    return $root . DIRECTORY_SEPARATOR . '.historie' . DIRECTORY_SEPARATOR . basename($siteRoot);
}

function normalize_site_id(string $raw): string
{
    $s = strtolower(trim($raw));
    $s = preg_replace('/[^a-z0-9_-]/', '', $s) ?? '';
    if ($s === '' || !preg_match('/^[a-z0-9]/', $s) || strlen($s) > 48) {
        return '';
    }
    return $s;
}

/** Startpagina: index.php (voorkeur) of index.html (legacy). */
function site_index_path(string $siteRoot): ?string
{
    $php = $siteRoot . DIRECTORY_SEPARATOR . 'index.php';
    if (is_file($php)) {
        return $php;
    }
    $html = $siteRoot . DIRECTORY_SEPARATOR . 'index.html';
    if (is_file($html)) {
        return $html;
    }
    return null;
}

function list_sites(string $websitesRoot): array
{
    $sites = [];
    foreach (scandir($websitesRoot) ?: [] as $name) {
        if ($name === '.' || $name === '..') {
            continue;
        }
        if ($name === 'LEESMIJ.txt' || $name === 'examples-apply.php') {
            continue;
        }
        $path = $websitesRoot . DIRECTORY_SEPARATOR . $name;
        if (!is_dir($path)) {
            continue;
        }
        if (site_index_path($path) === null) {
            continue;
        }
        $sites[] = ['id' => $name, 'label' => $name];
    }
    usort($sites, static fn ($a, $b) => strcmp($a['id'], $b['id']));
    return $sites;
}

function safe_rel_path(string $rel, string $siteRoot): ?string
{
    $rel = str_replace('\\', '/', $rel);
    $rel = ltrim($rel, '/');
    if ($rel === '' || str_contains($rel, '..')) {
        return null;
    }
    $dest = $siteRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $rel);
    $realSite = realpath($siteRoot);
    $parent = realpath(dirname($dest));
    if ($realSite === false || $parent === false || !str_starts_with($parent, $realSite)) {
        return null;
    }
    return $dest;
}

function copy_bron(string $methodiekRoot, string $siteRoot, string $rel): bool
{
  return copy_bron_naar($methodiekRoot, $siteRoot, $rel, $rel);
}

/** Bron uit methodiek/ naar ander relatief pad in de site (bv. backbone/manifest → manifest). */
function copy_bron_naar(string $methodiekRoot, string $siteRoot, string $srcRel, string $destRel, bool $overwrite = true): bool
{
    $srcRel = str_replace('\\', '/', ltrim($srcRel, '/'));
    $destRel = str_replace('\\', '/', ltrim($destRel, '/'));
    $src = $methodiekRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $srcRel);
    if (!is_file($src)) {
        return false;
    }
    $dest = safe_rel_path($destRel, $siteRoot);
    if ($dest === null) {
        return false;
    }
    // podium-rows is vaak site-specifiek (foto-paden); niet platwalsen.
    if (!$overwrite && is_file($dest)) {
        return true;
    }
    if ($destRel === 'podium-rows.json' && is_file($dest)) {
        return true;
    }
    $dir = dirname($dest);
    if (!is_dir($dir) && !mkdir($dir, 0755, true) && !is_dir($dir)) {
        return false;
    }
    $nieuw = file_get_contents($src);
    if ($nieuw === false) {
        return false;
    }
    if (is_file($dest)) {
        if (sha1_file($dest) === sha1($nieuw)) {
            return true; // al gelijk: niets doen
        }
        // Bestaand sitebestand wijkt af: niet stil overschrijven, maar met backup + melden.
        $ok = dev_schrijf($dest, $nieuw, historie_map(dirname($siteRoot), $siteRoot));
        if ($ok) {
            $GLOBALS['ILL_BIJGEWERKT'][] = str_replace('\\', '/', $destRel);
        }
        return $ok;
    }
    return dev_schrijf($dest, $nieuw);
}

/** Sitebestanden die bij deze actie zijn vervangen (met backup in .historie/). @return list<string> */
function bijgewerkte_bestanden(): array
{
    return array_values(array_unique($GLOBALS['ILL_BIJGEWERKT'] ?? []));
}

/**
 * Zet ontbrekende foto-paden in site-JSON om naar bestaande multimedia/images/….
 */
function rewrite_missing_site_fotos(string $siteRoot, string $relJson): void
{
    $relJson = str_replace('\\', '/', ltrim($relJson, '/'));
    $path = $siteRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relJson);
    if (!is_file($path)) {
        return;
    }
    $raw = file_get_contents($path);
    if ($raw === false) {
        return;
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        return;
    }
    $changed = false;
    $fix = static function (&$node) use (&$fix, $siteRoot, &$changed): void {
        if (!is_array($node)) {
            return;
        }
        if (isset($node['foto']) && is_string($node['foto']) && $node['foto'] !== '') {
            $rel = str_replace('\\', '/', ltrim($node['foto'], '/'));
            $full = $siteRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $rel);
            if (!is_file($full)) {
                $base = basename($rel);
                $candidates = [
                    'multimedia/images/' . $base,
                    'multimedia/' . $base,
                ];
                if (preg_match('/\.(jpe?g|png)$/i', $base)) {
                    $webp = (string) preg_replace('/\.(jpe?g|png)$/i', '.webp', $base);
                    array_unshift($candidates, 'multimedia/images/' . $webp, 'multimedia/' . $webp);
                }
                foreach ($candidates as $cand) {
                    $candFull = $siteRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $cand);
                    if (is_file($candFull)) {
                        $node['foto'] = $cand;
                        $changed = true;
                        break;
                    }
                }
            }
        }
        foreach ($node as &$v) {
            $fix($v);
        }
        unset($v);
    };
    $fix($data);
    if ($changed) {
        dev_schrijf(
            $path,
            json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT) . "\n",
        );
    }
}

/**
 * PWA-standaard op elke Naar-site-actie (backbone-manifest met index.php).
 *
 * @return array{copied: string[], missed: string[]}
 */
function sync_pwa_baseline(string $methodiekRoot, string $siteRoot): array
{
    $map = [
        'backbone/manifest.webmanifest' => 'manifest.webmanifest',
        'backbone/sw.js' => 'sw.js',
        'backbone/icons/icon-192.png' => 'icons/icon-192.png',
        'backbone/icons/icon-512.png' => 'icons/icon-512.png',
        'scripts/pwa.js' => 'scripts/pwa.js',
    ];
    $copied = [];
    $missed = [];
    foreach ($map as $src => $dest) {
        if (copy_bron_naar($methodiekRoot, $siteRoot, $src, $dest)) {
            $copied[] = $dest;
        } else {
            $missed[] = $dest;
        }
    }
    return ['copied' => $copied, 'missed' => $missed];
}

/** Manifest-link + theme-color in index als die nog ontbreken. */
function ensure_pwa_head(string $index): string
{
    if (str_contains($index, 'manifest.webmanifest')) {
        return $index;
    }
    $block = "    <link rel=\"manifest\" href=\"manifest.webmanifest\" />\n"
        . "    <meta name=\"theme-color\" content=\"#1e293b\" />\n"
        . "    <link rel=\"apple-touch-icon\" href=\"icons/icon-192.png\" />\n";
    $pattern = '/(<meta name="viewport"[^>]*>\s*\n)/';
    if (preg_match($pattern, $index)) {
        return (string) preg_replace($pattern, '$1' . $block, $index, 1);
    }
    return $index;
}

function patch_between(string $content, string $start, string $end, string $inner): string
{
    $pattern = '/' . preg_quote($start, '/') . '.*?' . preg_quote($end, '/') . '/s';
    if (!preg_match($pattern, $content)) {
        return $content;
    }
    $replacement = $start . "\n" . $inner . "\n" . $end;
    return (string) preg_replace($pattern, dev_repl($replacement), $content, 1);
}

/** Alle (opgestapelde) <?xml encoding="…" ?>-PI's weg; die horen niet in HTML/PHP. */
function strip_xml_encoding_pi(string $html): string
{
    return (string) preg_replace('/<\?xml\s+encoding\s*=\s*["\'][^"\']*["\']\s*\?>[ \t]*\n?/i', '', $html);
}

function font_role_inner_is_markup(string $innerHtml): bool
{
    return (bool) preg_match('/<[a-zA-Z!\\/]/', $innerHtml);
}

/**
 * Chunk van één element op id (balanced tags) — ook Campo div#PR* zonder section.sectie.
 * @return array{start: int, chunk: string}|null
 */
function font_role_element_chunk_by_id(string $index, string $id): ?array
{
    if ($id === '' || !preg_match('/^[a-zA-Z][\w-]*$/', $id)) {
        return null;
    }
    $qid = preg_quote($id, '/');
    if (!preg_match(
        '/<(div|article|section)\b[^>]*\bid="' . $qid . '"[^>]*>/i',
        $index,
        $m,
        PREG_OFFSET_CAPTURE,
    )) {
        return null;
    }
    $tag = strtolower($m[1][0]);
    $start = (int) $m[0][1];
    $pos = $start + strlen($m[0][0]);
    $depth = 1;
    $tokenRe = '/<\/?' . preg_quote($tag, '/') . '\b[^>]*>/i';
    while ($depth > 0 && preg_match($tokenRe, $index, $tm, PREG_OFFSET_CAPTURE, $pos)) {
        $token = $tm[0][0];
        $at = (int) $tm[0][1];
        $selfClosing = (bool) preg_match('/\/\s*>$/', $token);
        if ($token[1] === '/') {
            $depth--;
        } elseif (!$selfClosing) {
            $depth++;
        }
        $pos = $at + strlen($token);
        if ($depth === 0) {
            return ['start' => $start, 'chunk' => substr($index, $start, $pos - $start)];
        }
    }

    return null;
}

/**
 * @param array{kind?: string, id?: string}|null $onderdeel
 * @return array{start: int, chunk: string}|null  null = hele index (zelfde rollen als keuzelijst)
 */
function font_role_scope_chunk(string $index, ?array $onderdeel): ?array
{
    if ($onderdeel === null) {
        return null;
    }
    $kind = (string) ($onderdeel['kind'] ?? '');
    $id = trim((string) ($onderdeel['id'] ?? ''));
    if ($kind === 'rij' && $id !== '') {
        // section.sectie (backbone) óf Campo-podiumrij (div.geen-leeg / geen-gecentreerd, …)
        $chunk = font_role_element_chunk_by_id($index, $id);
        if ($chunk !== null) {
            return $chunk;
        }

        // Rij-id niet gevonden → niet hard falen: overzet op hele index (rollen uit keuzelijst).
        return null;
    }
    if ($kind === 'footer') {
        if (preg_match('/(<footer\b[^>]*>.*?<\/footer>)/is', $index, $m, PREG_OFFSET_CAPTURE)) {
            return ['start' => (int) $m[1][1], 'chunk' => $m[1][0]];
        }
        if (preg_match('/(<[^>]*class="[^"]*geen-footer[^"]*"[^>]*>.*?<\/[^>]+>)/is', $index, $m, PREG_OFFSET_CAPTURE)) {
            return ['start' => (int) $m[1][1], 'chunk' => $m[1][0]];
        }

        return null;
    }
    if ($kind === 'menubalk') {
        return null;
    }

    return null;
}

/**
 * @param DOMDocument $dom
 * @param array{kind?: string, id?: string}|null $onderdeel
 */
function font_role_scope_element(DOMDocument $dom, ?array $onderdeel): ?DOMElement
{
    if ($onderdeel === null) {
        return null;
    }
    $kind = (string) ($onderdeel['kind'] ?? '');
    $id = trim((string) ($onderdeel['id'] ?? ''));
    $xpath = new DOMXPath($dom);
    if ($kind === 'rij' && $id !== '' && preg_match('/^[a-zA-Z][\w-]*$/', $id)) {
        $nodes = $xpath->query(
            '//section[contains(concat(" ", normalize-space(@class), " "), " sectie ") and @id="' . $id . '"][not(ancestor::*[contains(@class, "illustrator-unwrapped-template")])]',
        );
        if ($nodes !== false && $nodes->length > 0 && $nodes->item(0) instanceof DOMElement) {
            return $nodes->item(0);
        }
        // Campo / losse podiumrij: zelfde id op div/article (geen section.sectie).
        $nodes = $xpath->query(
            '//*[@id="' . $id . '" and (self::div or self::article or self::section)][not(ancestor::*[contains(@class, "illustrator-unwrapped-template")])]',
        );
        if ($nodes !== false && $nodes->length > 0 && $nodes->item(0) instanceof DOMElement) {
            return $nodes->item(0);
        }

        return null;
    }
    if ($kind === 'footer') {
        $nodes = $xpath->query('//footer | //*[contains(concat(" ", normalize-space(@class), " "), " geen-footer ")]');
        if ($nodes !== false && $nodes->length > 0 && $nodes->item(0) instanceof DOMElement) {
            return $nodes->item(0);
        }

        return null;
    }
    if ($kind === 'menubalk') {
        return null;
    }

    return null;
}

/**
 * data-role attr-pattern: zelfde normalisatie als collectFontRolesFromHtml (case + sub/subkop).
 */
function font_role_data_role_pattern(string $role): string
{
    $lower = strtolower(trim($role));
    $aliases = [$lower];
    if ($lower === 'sub' || $lower === 'subkop') {
        $aliases = ['sub', 'subkop'];
    }
    $parts = array_map(static fn(string $a): string => preg_quote($a, '/'), array_unique($aliases));

    return '(?i:' . implode('|', $parts) . ')';
}

/**
 * @param array{kind?: string, id?: string}|null $onderdeel
 */
function font_role_element_in_onderdeel(DOMNode $node, ?array $onderdeel, ?DOMElement $scopeRoot): bool
{
    if ($onderdeel === null) {
        return true;
    }
    $kind = (string) ($onderdeel['kind'] ?? '');
    if ($kind === 'menubalk') {
        $el = $node;
        while ($el !== null) {
            if ($el instanceof DOMElement) {
                $class = $el->getAttribute('class');
                if (preg_match('/\b(logobalk|navbalk|menubalk)\b/', $class)) {
                    return true;
                }
                if (preg_match('/\bpodium__vulling\b/', $class)) {
                    return false;
                }
            }
            $el = $el->parentNode;
        }

        return false;
    }
    if ($scopeRoot instanceof DOMElement) {
        return $scopeRoot->contains($node);
    }

    return false;
}

/* ---------- dataroles.css -------------------------------------------------
 * Eén blok per data-role, door illustrator geschreven en met de hand te bewerken:
 *   /* @role ptxt #1a2b3c4d *\/
 *   @font-face { … }
 *   :root [data-role="ptxt" i] { font-family: …; font-size: calc(var(--xw) * 11); … }
 *   /* @role-end ptxt *\/
 * De vingerafdruk (#…) is sha1 van de blokinhoud zoals de illustrator hem schreef.
 * Klopt hij niet meer, dan is het blok met de hand gewijzigd → vraag samenvoegen/overschrijven.
 * :root + attribuut = specificiteit (0,2,0): wint van gewone site-CSS, verliest van #id
 * (daarmee maak je per element een uitzondering). De "i"-vlag maakt de rol hoofdletter-ongevoelig.
 */

const DATAROLES_REL = 'scripts/dataroles.css';

/* ---------- invoegpunt <!-- @inject-hier --> --------------------------- */

/** Eén invoegpunt; na een injectie staat het direct BOVEN het nieuwe blok. Handmatig verplaatsbaar. */
const INJECT_HIER = '<!-- @inject-hier -->';

/**
 * Oud markerpaar → één invoegpunt op de plek van -end (eerste injectie komt dus waar
 * ze vroeger ook kwam). De inhoud tussen de markers blijft staan.
 */
function migreer_inject_markers(string $index): string
{
    $re = '/<!-- @examples-inject-start -->(.*?)<!-- @examples-inject-end -->/s';
    return (string) preg_replace_callback($re, static function (array $m): string {
        $inner = trim($m[1]);
        return ($inner === '' ? '' : $inner . "\n") . INJECT_HIER;
    }, $index, 1);
}

/** Zet $blok direct onder het invoegpunt (zelfde inspringing als de marker). */
function inject_na_marker(string $index, string $blok): string
{
    $pos = strpos($index, INJECT_HIER);
    if ($pos === false) {
        return $index;
    }
    $regelStart = strrpos(substr($index, 0, $pos), "\n");
    $inspring = substr($index, $regelStart === false ? 0 : $regelStart + 1, $pos - ($regelStart === false ? 0 : $regelStart + 1));
    $inspring = preg_match('/^[ \t]*$/', $inspring) ? $inspring : '';
    $na = $pos + strlen(INJECT_HIER);
    return substr($index, 0, $na) . "\n" . $inspring . trim($blok) . substr($index, $na);
}

/**
 * Zet $blok als laatste kind in de podiumrij met id $rijId (bron-scanner, geen markers nodig).
 * Heeft de rij geen eigen `position` in haar style, dan krijgt ze position:relative, zodat
 * een vrij geplaatst (absolute) snippet ten opzichte van de rij staat.
 * @return array{html: string, error: string, relatief: bool}
 */
function inject_in_rij(string $index, string $rijId, string $blok): array
{
    $els = ill_scan_elementen($index);
    $rij = ill_scan_rij($index, $els, $rijId);
    if ($rij === null) {
        return ['html' => $index, 'error' => "Rij $rijId niet gevonden in de index.", 'relatief' => false];
    }
    $el = $els[$rij['root']];
    if ($el['sluit'] < 0) {
        return ['html' => $index, 'error' => "Rij $rijId heeft geen eindtag </{$el['tag']}>.", 'relatief' => false];
    }
    $sluitStart = strripos(substr($index, 0, $el['sluit']), '</' . $el['tag']);
    if ($sluitStart === false || $sluitStart < $el['end']) {
        return ['html' => $index, 'error' => "Eindtag van rij $rijId niet gevonden.", 'relatief' => false];
    }
    // Inspringing: die van de eindtag + één niveau.
    $regelStart = strrpos(substr($index, 0, $sluitStart), "\n");
    $voor = substr($index, $regelStart === false ? 0 : $regelStart + 1, $sluitStart - ($regelStart === false ? 0 : $regelStart + 1));
    $eigenRegel = $regelStart !== false && preg_match('/^[ \t]*$/', $voor) === 1;
    $kindInspring = ($eigenRegel ? $voor : '') . '  ';
    $regels = preg_split('/\R/', trim($blok)) ?: [];
    $blokIn = implode("\n", array_map(static fn (string $r): string => $r === '' ? '' : $kindInspring . $r, $regels));
    if ($eigenRegel) {
        // Eindtag staat op een eigen regel: blok erboven op eigen regels.
        $html = substr($index, 0, $regelStart + 1) . $blokIn . "\n" . substr($index, $regelStart + 1);
    } else {
        $html = substr($index, 0, $sluitStart) . "\n" . $blokIn . "\n" . substr($index, $sluitStart);
    }

    // Openingstag ligt vóór het invoegpunt: offsets kloppen nog.
    $open = substr($html, $el['start'], $el['end'] - $el['start']);
    $style = trim((string) ill_attr_lees($open, 'style'));
    $relatief = false;
    if (!preg_match('/(?:^|;)\s*position\s*:/i', $style)) {
        $style = ($style === '' ? '' : rtrim($style, '; ') . '; ') . 'position: relative';
        $html = substr_replace($html, ill_tag_zet_attr($open, 'style', $style), $el['start'], $el['end'] - $el['start']);
        $relatief = true;
    }
    return ['html' => $html, 'error' => '', 'relatief' => $relatief];
}

/** @return array<string,string> opgeschoonde declaraties uit de preview-style (zonder schaal-tokens). */
function font_role_decl_map(string $payloadStyle): array
{
    $uit = [];
    foreach (preg_split('/\s*;\s*/', trim($payloadStyle), -1, PREG_SPLIT_NO_EMPTY) ?: [] as $paar) {
        $pos = strpos($paar, ':');
        if ($pos === false) {
            continue;
        }
        $k = strtolower(trim(substr($paar, 0, $pos)));
        $v = trim(substr($paar, $pos + 1));
        if ($k === '' || $v === '' || in_array($k, FONT_ROLE_SCHAAL_TOKENS, true)) {
            continue;
        }
        // Laatste declaratie wint, net als in de browser en in het illustrator-voorbeeld
        // (eerder won een var()-font-size → op mobiel veel kleinere tekst dan getoond).
        unset($uit[$k]);
        $uit[$k] = $v;
    }
    return $uit;
}

/** Relatieve url(...) in @font-face vanaf index.php → vanaf scripts/ (één map dieper). */
function font_role_face_vanuit_scripts(string $css): string
{
    return (string) preg_replace_callback('/url\(\s*(["\']?)([^"\')]+)\1\s*\)/i', static function (array $m): string {
        $u = trim($m[2]);
        if (preg_match('#^(?:[a-z][a-z0-9+.-]*:|/|\.\./|\#)#i', $u)) {
            return $m[0];
        }
        return 'url("../' . ltrim($u, './') . '")';
    }, $css);
}

function datarole_selector(string $role): string
{
    return ':root [data-role="' . $role . '" i]';
}

/** @param array<string,string> $decls */
function datarole_regel(string $role, array $decls): string
{
    $r = datarole_selector($role) . " {\n";
    foreach ($decls as $k => $v) {
        $r .= '  ' . $k . ': ' . $v . ";\n";
    }
    return $r . '}';
}

/**
 * Elk rolblok zet al deze tekst-eigenschappen, zodat een rol nergens iets van zijn plek erft
 * (rij, kop, paneel). Wat het paneel niet zet, krijgt deze neutrale waarde.
 */
const DATAROLE_VOLLEDIG = [
    'font-family' => 'system-ui, sans-serif',
    'font-size' => 'var(--fh)',
    'font-weight' => '400',
    'font-style' => 'normal',
    'color' => 'rgb(0, 0, 0)',
    '-webkit-text-fill-color' => 'currentcolor',
    'letter-spacing' => 'normal',
    'text-transform' => 'none',
    'line-height' => '1.4',
];

/**
 * Vult ontbrekende tekst-eigenschappen aan: eerst uit het bestaande rolblok ($oud, zodat
 * handwerk zoals line-height niet verdwijnt), anders de neutrale waarde uit DATAROLE_VOLLEDIG.
 * Kleur en fill volgen elkaar: staat er maar één, dan krijgt de ander dezelfde waarde.
 * @param array<string,string> $decls
 * @param array<string,string> $oud
 * @return array<string,string>
 */
function datarole_volledig(array $decls, array $oud = []): array
{
    if (isset($decls['color']) && !isset($decls['-webkit-text-fill-color'])) {
        $decls['-webkit-text-fill-color'] = $decls['color'];
    } elseif (isset($decls['-webkit-text-fill-color']) && !isset($decls['color'])
        && !preg_match('/^(transparent|currentcolor)$/i', $decls['-webkit-text-fill-color'])) {
        $decls['color'] = $decls['-webkit-text-fill-color'];
    }
    foreach (DATAROLE_VOLLEDIG as $k => $v) {
        if (!isset($decls[$k])) {
            $decls[$k] = $oud[$k] ?? $v;
        }
    }
    return $decls;
}

/**
 * Basisregel voor élke data-role (ook rollen zonder blok): specificiteit 0 via :where(),
 * dus elk rolblok wint. Staat één keer bovenaan dataroles.css; met de hand aanpasbaar.
 */
function datarole_basis(): string
{
    $r = "/* @role-basis\n   Vangnet voor elke data-role, ook nieuwe: tekst erft niets van de ouder. */\n:where([data-role]) {\n";
    foreach (DATAROLE_VOLLEDIG as $k => $v) {
        $r .= '  ' . $k . ': ' . $v . ";\n";
    }
    return $r . "}\n/* De ouder telt niet mee voor de regelhoogte: alleen die van de rol. */\n"
        . ":where(:has(> [data-role])) {\n  line-height: 0;\n}\n/* @role-basis-end */";
}

/** Zet de basisregel bovenaan (na de eerste kopcommentaar), als hij er nog niet staat. */
function datarole_zorg_voor_basis(string $css): string
{
    if (str_contains($css, '@role-basis')) {
        return $css;
    }
    if (preg_match('/^\s*\/\*.*?\*\/\s*/s', $css, $m)) {
        return $m[0] . datarole_basis() . "\n\n" . substr($css, strlen($m[0]));
    }
    return datarole_basis() . "\n\n" . $css;
}

function datarole_hash(string $body): string
{
    return substr(sha1(trim($body)), 0, 8);
}

function datarole_blok(string $role, string $body): string
{
    $body = trim($body);
    return '/* @role ' . $role . ' #' . datarole_hash($body) . " */\n" . $body . "\n/* @role-end " . $role . ' */';
}

/** @return array{start:int,len:int,hash:string,body:string}|null */
function datarole_zoek(string $css, string $role): ?array
{
    $q = preg_quote($role, '/');
    if (!preg_match('/\/\* @role ' . $q . ' #([0-9a-f]{8}) \*\/\n(.*?)\n?\/\* @role-end ' . $q . ' \*\//is', $css, $m, PREG_OFFSET_CAPTURE)) {
        return null;
    }
    return ['start' => (int) $m[0][1], 'len' => strlen($m[0][0]), 'hash' => $m[1][0], 'body' => $m[2][0]];
}

/** @return array<string,string> */
function datarole_decls_uit_regel(string $body, string $role): array
{
    $sel = preg_quote(datarole_selector($role), '/');
    if (!preg_match('/' . $sel . '\s*\{([^}]*)\}/i', $body, $m)) {
        return [];
    }
    $uit = [];
    foreach (parse_style_declarations($m[1]) as $k => $v) {
        $uit[strtolower($k)] = $v;
    }
    return $uit;
}

/**
 * Nieuwe blokinhoud.
 * - De hoofdregel is altijd precies wat het paneel nu zet (weggehaalde eigenschappen verdwijnen ook).
 * - Extra regels in het blok en de regel na "/* handmatig *\/" blijven staan (behalve bij overschrijven).
 * - Samenvoegen na handwerk: eigenschappen die jij in de hoofdregel had toegevoegd en die het paneel
 *   niet zet, verhuizen naar de handmatig-regel. Die staat ná de hoofdregel en wint dus in de cascade.
 * - Nieuwe @font-face vervangt de oude; zonder nieuwe blijft de oude.
 * @param array<string,string> $decls
 * @param string|null $oudBody  null = overschrijven / nieuw blok
 */
function datarole_body(string $role, array $decls, string $fontFace, ?string $oudBody, bool $samenvoegen = false): string
{
    $faces = $fontFace !== '' ? [$fontFace] : [];
    $sel = preg_quote(datarole_selector($role), '/');
    $extra = [];
    $rest = '';
    if ($oudBody !== null) {
        if ($faces === [] && preg_match_all('/@font-face\s*\{[^}]*\}/i', $oudBody, $fm)) {
            $faces = $fm[0];
        }
        $rest = (string) preg_replace('/@font-face\s*\{[^}]*\}/i', '', $oudBody);
        if (preg_match('/\/\* handmatig \*\/\s*' . $sel . '\s*\{([^}]*)\}/i', $rest, $hm)) {
            foreach (parse_style_declarations($hm[1]) as $k => $v) {
                $extra[strtolower($k)] = $v;
            }
            $rest = str_replace($hm[0], '', $rest);
        }
        if ($samenvoegen) {
            $extra = array_merge($extra, array_diff_key(datarole_decls_uit_regel($rest, $role), $decls));
        }
        $rest = trim((string) preg_replace('/' . $sel . '\s*\{[^}]*\}/i', '', $rest, 1));
    }
    $delen = array_merge($faces, [datarole_regel($role, $decls)]);
    if ($extra !== []) {
        $delen[] = "/* handmatig */\n" . datarole_regel($role, $extra);
    }
    if ($rest !== '') {
        $delen[] = $rest;
    }
    return implode("\n", $delen);
}

/** Link naar dataroles.css als laatste stylesheet; ?v= ververst bij elke wijziging. */
function datarole_zorg_voor_link(string $html): string
{
    $v = (string) time();
    if (preg_match('/scripts\/dataroles\.css(\?v=[^"\']*)?/', $html)) {
        return (string) preg_replace('/scripts\/dataroles\.css(\?v=[^"\']*)?/', 'scripts/dataroles.css?v=' . $v, $html, 1);
    }
    $link = '    <link rel="stylesheet" href="scripts/dataroles.css?v=' . $v . '" />' . "\n";
    if (str_contains($html, '<!-- @examples-css-end -->')) {
        return str_replace('<!-- @examples-css-end -->', $link . '<!-- @examples-css-end -->', $html);
    }
    return (string) preg_replace('/<\/head>/i', dev_repl($link) . '</head>', $html, 1);
}

/* ---------- knopstijlen (data-knop) in dataroles.css -----------------------
 * Eén blok per knopstijl, naast de rolblokken. Een knopstijl regelt álles van een knop:
 * tekst (lettertype, grootte, kleur …), vlak (kleur, dekking, glas), rand, hoek, ruimte,
 * minimale maat, hover en focus. De knop zelf draagt data-knop="<naam>"; de tekst erin
 * heeft geen data-role en erft dus van de knop.
 *   /* @knop primair #1a2b3c4d *\/
 *   /* @knop-data {"tekst":{…},"vlak":{…},…} *\/   ← wat het paneel inleest
 *   @font-face { … }
 *   :root [data-knop="primair" i] { … }  :hover { … }  :focus-visible { … }
 *   /* handmatig *\/ …                            ← blijft staan bij opslaan
 *   /* @knop-end primair *\/
 * De vingerafdruk werkt als bij de rolblokken: klopt hij niet, dan is het blok met de hand
 * gewijzigd en vraagt de illustrator overschrijven of handwerk behouden.
 */

/** Ondergrens van de aanraakmaat: 1.5rem = 24px (WCAG 2.5.8, AA), ook op een smal scherm. */
const KNOP_MIN_REM = '1.5rem';

function knop_basis(): string
{
    return "/* @knop-basis\n"
        . "   Vangnet voor elke knop (data-knop=\"naam\"): vorm, gedrag en minimale aanraakmaat.\n"
        . "   :where() = specificiteit 0, dus elk @knop-blok hieronder wint. */\n"
        . ":where([data-knop]) {\n"
        . "  display: inline-flex;\n"
        . "  align-items: center;\n"
        . "  justify-content: center;\n"
        . "  box-sizing: border-box;\n"
        . "  min-height: max(calc(var(--xw) * 35), " . KNOP_MIN_REM . ");\n"
        . "  appearance: none;\n"
        . "  text-decoration: none;\n"
        . "  cursor: pointer;\n"
        . "  transition: background-color 0.2s ease, color 0.2s ease;\n"
        . "}\n"
        . ":where([data-knop]):disabled {\n  cursor: progress;\n  opacity: 0.75;\n}\n"
        . "/* Tekst in een knop volgt de knopstijl, ook als hij (nog) een data-role heeft:\n"
        . "   (0,3,0) wint van een rolblok (0,2,0); een #id-uitzondering wint nog steeds. */\n"
        . ":root [data-knop] [data-role] {\n"
        . "  font: inherit;\n"
        . "  color: inherit;\n"
        . "  -webkit-text-fill-color: inherit;\n"
        . "  letter-spacing: inherit;\n"
        . "  text-transform: inherit;\n"
        . "}\n"
        . "@media (prefers-reduced-motion: reduce) {\n  :where([data-knop]) {\n    transition: none;\n  }\n}\n"
        . "/* @knop-basis-end */";
}

/** Zet de knop-basis direct na de role-basis (of bovenaan), als hij er nog niet staat. */
function knop_zorg_voor_basis(string $css): string
{
    if (str_contains($css, '@knop-basis')) {
        return $css;
    }
    $pos = strpos($css, '/* @role-basis-end */');
    if ($pos !== false) {
        $na = $pos + strlen('/* @role-basis-end */');
        return substr($css, 0, $na) . "\n\n" . knop_basis() . substr($css, $na);
    }
    return knop_basis() . "\n\n" . $css;
}

/** @return array{start:int,len:int,hash:string,body:string}|null */
function knop_zoek(string $css, string $naam): ?array
{
    $q = preg_quote($naam, '/');
    if (!preg_match('/\/\* @knop ' . $q . ' #([0-9a-f]{8}) \*\/\n(.*?)\n?\/\* @knop-end ' . $q . ' \*\//is', $css, $m, PREG_OFFSET_CAPTURE)) {
        return null;
    }
    return ['start' => (int) $m[0][1], 'len' => strlen($m[0][0]), 'hash' => $m[1][0], 'body' => $m[2][0]];
}

function knop_blok(string $naam, string $body): string
{
    $body = trim($body);
    return '/* @knop ' . $naam . ' #' . datarole_hash($body) . " */\n" . $body . "\n/* @knop-end " . $naam . ' */';
}

function knop_getal(float $v): string
{
    $s = rtrim(rtrim(number_format($v, 3, '.', ''), '0'), '.');
    return $s === '-0' ? '0' : $s;
}

/** "#rrggbb" + dekking → hex (dekkend) of rgb(r g b / a). */
function knop_kleur(string $hex, float $a = 1.0): string
{
    if ($a >= 1) {
        return $hex;
    }
    $h = substr($hex, 1);
    return 'rgb(' . hexdec(substr($h, 0, 2)) . ' ' . hexdec(substr($h, 2, 2)) . ' ' . hexdec(substr($h, 4, 2)) . ' / ' . knop_getal($a) . ')';
}

/**
 * Controleert en normaliseert een knopstijl uit het paneel. Fout → string met de reden.
 * @return array<string,mixed>|string
 */
function knop_stijl_valideer($s)
{
    if (!is_array($s)) {
        return 'Knopstijl ontbreekt.';
    }
    $fout = '';
    $getal = static function ($groep, string $k, float $min, float $max) use ($s, &$fout): float {
        $v = $s[$groep][$k] ?? null;
        if (!is_numeric($v) || (float) $v < $min || (float) $v > $max) {
            $fout = $fout ?: "$groep.$k moet tussen $min en $max liggen.";
            return $min;
        }
        return (float) $v;
    };
    $hex = static function ($groep, string $k) use ($s, &$fout): string {
        $v = $s[$groep][$k] ?? null;
        if (!is_string($v) || !preg_match('/^#[0-9a-f]{6}$/i', $v)) {
            $fout = $fout ?: "$groep.$k moet een kleur als #rrggbb zijn.";
            return '#000000';
        }
        return strtolower($v);
    };
    $font = (string) ($s['tekst']['font'] ?? '');
    if ($font !== 'system-ui' && !preg_match('/^[A-Za-z0-9][A-Za-z0-9 _-]{0,59}$/', $font)) {
        $fout = $fout ?: 'Ongeldig lettertype.';
    }
    $gewicht = (int) ($s['tekst']['gewicht'] ?? 0);
    if ($gewicht < 100 || $gewicht > 900 || $gewicht % 100 !== 0) {
        $fout = $fout ?: 'Fontgewicht moet 100, 200 … 900 zijn.';
    }
    $ondergrond = (string) ($s['ondergrond'] ?? '');
    if (!in_array($ondergrond, ['glas-foto', 'licht', 'donker'], true)) {
        $fout = $fout ?: 'Ongeldige ondergrond.';
    }
    $uit = [
        'tekst' => [
            'font' => $font,
            'grootte' => $getal('tekst', 'grootte', 0.3, 4),
            'gewicht' => $gewicht,
            'kleur' => $hex('tekst', 'kleur'),
            'spatie' => $getal('tekst', 'spatie', -0.1, 0.5),
            'hoofdletters' => !empty($s['tekst']['hoofdletters']),
        ],
        'vlak' => [
            'kleur' => $hex('vlak', 'kleur'),
            'dekking' => $getal('vlak', 'dekking', 0, 1),
            'volgtRijGlas' => !empty($s['vlak']['volgtRijGlas']),
            'blur' => $getal('vlak', 'blur', 0, 40),
        ],
        'rand' => [
            'dikte' => $getal('rand', 'dikte', 0, 0.5),
            'kleur' => $hex('rand', 'kleur'),
            'dekking' => $getal('rand', 'dekking', 0, 1),
            'hoek' => $getal('rand', 'hoek', 0, 3),
        ],
        'ruimte' => [
            'y' => $getal('ruimte', 'y', 0, 3),
            'x' => $getal('ruimte', 'x', 0, 6),
            'minHoogte' => $getal('ruimte', 'minHoogte', 10, 200),
        ],
        'hover' => [
            'vlak' => $hex('hover', 'vlak'),
            'tekst' => $hex('hover', 'tekst'),
        ],
        'focus' => [
            'kleur' => $hex('focus', 'kleur'),
            'dikte' => $getal('focus', 'dikte', 0.05, 0.5),
            'afstand' => $getal('focus', 'afstand', 0, 1),
        ],
        'ondergrond' => $ondergrond,
    ];
    return $fout !== '' ? $fout : $uit;
}

/**
 * CSS-regels van één knopstijl. Moet gelijk blijven aan knopCss() in illustrator-knop-css.js
 * (de preview in de illustrator).
 * @param array<string,mixed> $s  gevalideerde stijl
 */
function knop_css(string $naam, array $s): string
{
    $sel = ':root [data-knop="' . $naam . '" i]';
    $fh = static fn (float $n): string => $n == 0 ? '0' : 'calc(var(--fh) * ' . knop_getal($n) . ')';
    $t = $s['tekst'];
    $v = $s['vlak'];
    $r = $s['rand'];
    $ru = $s['ruimte'];
    $family = $t['font'] === 'system-ui' ? 'system-ui, sans-serif' : '"' . $t['font'] . '", system-ui, sans-serif';
    $h = substr($v['kleur'], 1);
    $rgb = hexdec(substr($h, 0, 2)) . ' ' . hexdec(substr($h, 2, 2)) . ' ' . hexdec(substr($h, 4, 2));
    $decls = [
        'font-family' => $family,
        'font-size' => $fh($t['grootte']),
        'font-weight' => (string) $t['gewicht'],
        'font-style' => 'normal',
        'color' => $t['kleur'],
        '-webkit-text-fill-color' => 'currentcolor',
        'letter-spacing' => knop_getal($t['spatie']) . 'em',
        'text-transform' => $t['hoofdletters'] ? 'uppercase' : 'none',
        'line-height' => '1.2',
        'min-height' => 'max(calc(var(--xw) * ' . knop_getal($ru['minHoogte']) . '), ' . KNOP_MIN_REM . ')',
        'padding' => $fh($ru['y']) . ' ' . $fh($ru['x']),
    ];
    if ($v['volgtRijGlas']) {
        // Glas per rij (illustrator: Glas) gaat voor; anders de waarden van deze stijl.
        $decls['background-color'] = 'rgb(' . $rgb . ' / var(--glas-dekking, ' . knop_getal($v['dekking']) . '))';
        $blur = 'blur(calc(var(--xw) * var(--glas-blur-mil, ' . knop_getal($v['blur']) . ')))';
    } else {
        $decls['background-color'] = knop_kleur($v['kleur'], $v['dekking']);
        $blur = $v['blur'] > 0 && $v['dekking'] < 1 ? 'blur(calc(var(--xw) * ' . knop_getal($v['blur']) . '))' : 'none';
    }
    $decls['backdrop-filter'] = $blur;
    $decls['-webkit-backdrop-filter'] = $blur;
    $decls['border'] = $r['dikte'] > 0 ? $fh($r['dikte']) . ' solid ' . knop_kleur($r['kleur'], $r['dekking']) : '0';
    $decls['border-radius'] = $fh($r['hoek']);

    $regel = static function (string $sel, array $d): string {
        $o = $sel . " {\n";
        foreach ($d as $k => $w) {
            $o .= '  ' . $k . ': ' . $w . ";\n";
        }
        return $o . '}';
    };
    return implode("\n", [
        $regel($sel, $decls),
        $regel($sel . ':hover', ['background-color' => $s['hover']['vlak'], 'color' => $s['hover']['tekst']]),
        $regel($sel . ':focus-visible', [
            'outline' => $fh($s['focus']['dikte']) . ' solid ' . $s['focus']['kleur'],
            'outline-offset' => $fh($s['focus']['afstand']),
        ]),
    ]);
}

/** @font-face van een lettertype zoals het al in dataroles.css staat (rolblok of knopblok), of ''. */
function knop_font_face(string $css, string $font): string
{
    if ($font === 'system-ui' || !preg_match_all('/@font-face\s*\{[^}]*\}/i', $css, $m)) {
        return '';
    }
    foreach ($m[0] as $face) {
        if (preg_match('/font-family\s*:\s*["\']?([^;"\']+)["\']?\s*;/i', $face, $fm) && trim($fm[1]) === $font) {
            return $face;
        }
    }
    return '';
}

/**
 * Nieuwe blokinhoud: data-comment, @font-face, de regels, en het handwerk na "/* handmatig *\/"
 * uit het oude blok (tenzij overschrijven).
 * @param array<string,mixed> $s
 */
function knop_body(string $naam, array $s, string $face, ?string $oudBody): string
{
    $json = json_encode($s, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    $delen = ['/* @knop-data ' . $json . ' */'];
    if ($face !== '') {
        $delen[] = $face;
    }
    $delen[] = knop_css($naam, $s);
    if ($oudBody !== null && ($p = strpos($oudBody, '/* handmatig */')) !== false) {
        $delen[] = rtrim(substr($oudBody, $p));
    }
    return implode("\n", $delen);
}

/**
 * data-knop="<naam>" zetten op de knop (<a> of <button>) die direct om de tekst met id $id staat.
 * Gerichte vervanging van alleen die openingstag; de rest van index.php blijft gelijk.
 * @return array{html: string, error: string}
 */
function knop_toewijzen_in_index(string $index, string $id, string $naam): array
{
    $qid = preg_quote($id, '/');
    if (preg_match_all('/<[a-zA-Z][\w-]*\b[^>]*\sid="' . $qid . '"[^>]*>/', $index, $m, PREG_OFFSET_CAPTURE) !== 1) {
        return ['html' => $index, 'error' => 'Tekst #' . $id . ' niet (eenduidig) gevonden in index.php.'];
    }
    $start = (int) $m[0][0][1];
    $voor = substr($index, 0, $start);
    if (!preg_match('/<(a|button)\b[^>]*>\s*$/i', $voor, $om, PREG_OFFSET_CAPTURE)) {
        return ['html' => $index, 'error' => '#' . $id . ' staat niet direct in een <a> of <button>.'];
    }
    $open = $om[0][0];
    $pos = (int) $om[0][1];
    $tag = rtrim($open);
    $tag = preg_match('/\sdata-knop="[^"]*"/', $tag)
        ? (string) preg_replace('/\sdata-knop="[^"]*"/', ' data-knop="' . $naam . '"', $tag, 1)
        : (string) preg_replace('/^<(a|button)\b/i', '<$1 data-knop="' . $naam . '"', $tag, 1);
    $nieuw = $tag . substr($open, strlen(rtrim($open)));
    return ['html' => substr($index, 0, $pos) . $nieuw . substr($index, $pos + strlen($open)), 'error' => ''];
}

/** Klassen van glyph/CAT-markup die de illustrator beheert (worden vervangen bij een overzet). */
const FONT_ROLE_BEHEER_CLASS = '/^(tekst-div$|fontlab-|cat-|menu-glas)/';

/**
 * Inline-eigenschappen die de illustrator beheert. Schaal-tokens (--xw, --yh, --fh, --hr …)
 * horen in :root van de site (standaard.css) en worden nooit meer per element overschreven.
 */
const FONT_ROLE_BEHEER_STYLE = '/^(--lab-|--fx-|--cat-|--crystal|--sier|--glyph|font-|color$|-webkit-text-|letter-spacing$|text-transform$|text-shadow$|opacity$|--tekst|--lijn$)/';
const FONT_ROLE_SCHAAL_TOKENS = ['--xw', '--yh', '--fh', '--hr', '--tekst', '--tekst-zacht', '--lijn'];

/** Eigen tekst van een data-role-element: data-tekst > hoofdlaag (glyph/SVG) > textContent. */
function font_role_eigen_tekst(DOMElement $el): string
{
    if ($el->hasAttribute('data-tekst')) {
        return $el->getAttribute('data-tekst');
    }
    $xp = new DOMXPath($el->ownerDocument);
    $cls = static fn (string $c): string => 'contains(concat(" ", normalize-space(@class), " "), " ' . $c . ' ")';
    $hoofd = $xp->query('.//*[' . $cls('fontlab-glyph__vlak') . ' or ' . $cls('fontlab-sier__vlak') . ' or ' . $cls('fontlab-crystal__body') . ']', $el);
    if ($hoofd !== false && $hoofd->length > 0) {
        return trim((string) $hoofd->item(0)->textContent);
    }
    return trim((string) $el->textContent);
}

/** Vervang $van (of HOOFDLETTER-variant) door $naar in alle tekstnodes en tekst-attributen. */
/** Niet-lege regels, getrimd, samengevoegd met \n (vergelijkingsvorm voor meerregelige tekst). */
function tekst_regels_norm(string $t): string
{
    $r = array_filter(array_map('trim', preg_split('/\R/u', $t) ?: []), static fn (string $x): bool => $x !== '');
    return implode("\n", $r);
}

/** Tekst van een SVG-<text>: regels uit <tspan>'s, anders de eigen tekstknopen. */
function font_role_svg_tekst_van(DOMElement $tel): string
{
    $regels = [];
    $heeftTspan = false;
    foreach ($tel->childNodes as $c) {
        if ($c instanceof DOMElement && strtolower($c->localName) === 'tspan') {
            $heeftTspan = true;
            $regels[] = trim((string) $c->textContent);
        } elseif ($c instanceof DOMText) {
            $regels[] = (string) $c->nodeValue;
        }
    }
    return $heeftTspan ? implode("\n", array_filter($regels, static fn ($r) => trim($r) !== '')) : implode('', $regels);
}

/** Inhoud van een SVG-<text> vervangen; meer regels → <tspan x dy>; animatie-kinderen blijven. */
function font_role_zet_svg_tekst(DOMElement $tel, string $tekst): void
{
    foreach (iterator_to_array($tel->childNodes) as $c) {
        if ($c instanceof DOMText || ($c instanceof DOMElement && strtolower($c->localName) === 'tspan')) {
            $tel->removeChild($c);
        }
    }
    $regels = $tekst === '' ? [] : explode("\n", tekst_regels_norm($tekst));
    $doc = $tel->ownerDocument;
    if (count($regels) <= 1) {
        $tel->appendChild($doc->createTextNode($regels[0] ?? ''));
        return;
    }
    $x = $tel->getAttribute('x') !== '' ? $tel->getAttribute('x') : '0';
    foreach ($regels as $i => $regel) {
        $ts = $doc->createElement('tspan');
        $ts->setAttribute('x', $x);
        $ts->setAttribute('dy', $i === 0 ? '0' : '1.2em');
        $ts->appendChild($doc->createTextNode($regel));
        $tel->appendChild($ts);
    }
}

function font_role_vervang_tekst(DOMNode $root, string $van, string $naar): void
{
    $van = trim($van);
    if ($van === '' || $van === $naar) {
        return;
    }
    // SVG-lagen: hele <text> vervangen (SVG breekt zelf niet af → regels als <tspan>'s).
    $vn = tekst_regels_norm($van);
    $svgParen = [
        $vn => $naar,
        mb_strtoupper($vn, 'UTF-8') => mb_strtoupper($naar, 'UTF-8'),
        mb_strtolower($vn, 'UTF-8') => mb_strtolower($naar, 'UTF-8'),
    ];
    $sdoc = $root instanceof DOMDocument ? $root : $root->ownerDocument;
    $sxp = new DOMXPath($sdoc);
    foreach (iterator_to_array($sxp->query('.//*[local-name()="text"]', $root) ?: []) as $tel) {
        if (!$tel instanceof DOMElement) {
            continue;
        }
        $k = tekst_regels_norm(font_role_svg_tekst_van($tel));
        if (array_key_exists($k, $svgParen)) {
            font_role_zet_svg_tekst($tel, $svgParen[$k]);
        }
    }
    $paren = [
        $van => $naar,
        mb_strtoupper($van, 'UTF-8') => mb_strtoupper($naar, 'UTF-8'),
        mb_strtolower($van, 'UTF-8') => mb_strtolower($naar, 'UTF-8'),
    ];
    $doc = $root instanceof DOMDocument ? $root : $root->ownerDocument;
    $xp = new DOMXPath($doc);
    foreach (iterator_to_array($xp->query('.//text()', $root) ?: []) as $t) {
        $v = (string) $t->nodeValue;
        $kern = trim($v);
        if ($kern === '' || !array_key_exists($kern, $paren)) {
            continue;
        }
        $voor = substr($v, 0, strlen($v) - strlen(ltrim($v)));
        $na = substr($v, strlen(rtrim($v)));
        $t->nodeValue = $voor . $paren[$kern] . $na;
    }
    foreach (iterator_to_array($xp->query('.//@aria-label | .//@data-label | .//@title', $root) ?: []) as $a) {
        $kern = trim((string) $a->value);
        if (array_key_exists($kern, $paren)) {
            $a->value = $paren[$kern];
        }
    }
}

/** Eigen klassen behouden, beheerde klassen vervangen door die van de overzet. */
function font_role_merge_class(string $bestaand, string $payload): string
{
    $uit = preg_split('/\s+/', trim($payload), -1, PREG_SPLIT_NO_EMPTY) ?: [];
    foreach (preg_split('/\s+/', trim($bestaand), -1, PREG_SPLIT_NO_EMPTY) ?: [] as $c) {
        if (!preg_match(FONT_ROLE_BEHEER_CLASS, $c)) {
            $uit[] = $c;
        }
    }
    if ($uit === [] && trim($bestaand) !== '') {
        return trim($bestaand);
    }
    return implode(' ', array_values(array_unique($uit)));
}

/**
 * Eigen eigenschappen behouden (bv. --i), beheerde vervangen. Dubbele declaraties uit de
 * preview opgeschoond; bij font-size wint een schaalbare var(--xw)/var(--fh)-waarde van px.
 */
function font_role_merge_style(string $bestaand, string $payload): string
{
    $pay = [];
    foreach (preg_split('/\s*;\s*/', trim($payload), -1, PREG_SPLIT_NO_EMPTY) ?: [] as $paar) {
        $pos = strpos($paar, ':');
        if ($pos === false) {
            continue;
        }
        $k = strtolower(trim(substr($paar, 0, $pos)));
        $v = trim(substr($paar, $pos + 1));
        if ($k === '' || $v === '' || in_array($k, FONT_ROLE_SCHAAL_TOKENS, true)) {
            continue;
        }
        // Laatste declaratie wint, net als in de browser en in het illustrator-voorbeeld
        // (eerder won een var()-font-size → op mobiel veel kleinere tekst dan getoond).
        unset($pay[$k]);
        $pay[$k] = $v;
    }
    $uit = [];
    foreach (parse_style_declarations($bestaand) as $k => $v) {
        $kl = strtolower($k);
        if (isset($pay[$kl]) || preg_match(FONT_ROLE_BEHEER_STYLE, $kl) || in_array($kl, FONT_ROLE_SCHAAL_TOKENS, true)) {
            continue;
        }
        $uit[$k] = $v;
    }
    $uit += $pay;
    $delen = [];
    foreach ($uit as $k => $v) {
        $delen[] = $k . ': ' . $v . ';';
    }
    return implode(' ', $delen);
}

/**
 * Preview-payload ontleden: [style, @font-face-css] (zelfde regels als patch_font_role_dom).
 * @return array{0:string,1:string}
 */
function font_role_payload_stijl(string $innerHtml): array
{
    if (trim($innerHtml) === '' || !font_role_inner_is_markup($innerHtml)) {
        return ['', ''];
    }
    $payload = $innerHtml;
    $face = '';
    if (preg_match('/^\s*<style\b[^>]*>([\s\S]*?)<\/style>\s*/i', $payload, $stm)) {
        $face = trim($stm[1]);
        $payload = substr($payload, strlen($stm[0]));
    }
    $style = '';
    if (preg_match('/^<([a-zA-Z][\w:-]*)\b([^>]*)>/i', $payload, $tm) && preg_match('/\bstyle="([^"]*)"/i', $tm[2], $sm)) {
        $style = html_entity_decode($sm[1], ENT_QUOTES | ENT_HTML5, 'UTF-8');
    }
    return [$style, $face];
}

/**
 * index.php laden als DOM (zelfde instellingen als de overzet). null = parse mislukt.
 */
function index_html_naar_dom(string $index): ?DOMDocument
{
    $prev = libxml_use_internal_errors(true);
    $dom = new DOMDocument();
    $loaded = $dom->loadHTML(
        '<?xml encoding="utf-8" ?>' . strip_xml_encoding_pi($index),
        LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING
    );
    libxml_clear_errors();
    libxml_use_internal_errors($prev);
    return $loaded ? $dom : null;
}

/**
 * DOM terug naar index.php-tekst. null = serialiseren mislukt.
 * - de kunstmatige xml-encoding PI van loadHTML gaat eruit (saveHTML zet hem ná de doctype,
 *   dus overal zoeken; anders stapelt hij op en breekt index.php met short_open_tag aan);
 * - libxml schrijft niet-ASCII-tekens als entiteit (é → &eacute;, → → &rarr;, 🔊 → &#128266;),
 *   ook in commentaar. Die gaan terug naar het UTF-8-teken zelf, zodat index.php handleesbaar
 *   blijft. Blijven staan: &amp; &lt; &gt; &quot; &#39; &nbsp; (nodig of onzichtbaar) en elke
 *   entiteit die al letterlijk in de bron stond.
 */
function index_dom_naar_html(DOMDocument $dom, string $index): ?string
{
    $html = $dom->saveHTML();
    if ($html === false) {
        return null;
    }
    $html = strip_xml_encoding_pi($html);
    $houden = ['&amp;', '&lt;', '&gt;', '&quot;', '&#39;', '&#039;', '&apos;', '&nbsp;', '&#160;', '&#xa0;'];
    return (string) preg_replace_callback('/&(?:#\d{1,7}|#x[0-9a-f]{1,6}|[a-z][a-z0-9]{1,31});/i', static function (array $m) use ($index, $houden): string {
        if (in_array(strtolower($m[0]), $houden, true) || str_contains($index, $m[0])) {
            return $m[0];
        }
        $teken = html_entity_decode($m[0], ENT_QUOTES | ENT_HTML5, 'UTF-8');
        // Onbekende entiteit of een teken dat in HTML-tekst escaped moet blijven: ongemoeid.
        return ($teken === $m[0] || strpbrk($teken, '<>&"\'') !== false) ? $m[0] : $teken;
    }, $html);
}

/**
 * Tekst van één tekst-element (op id) in index.php zetten, plus de spiegels
 * (data-tekst-for="<id>", bv. het mobiele menu). Alleen elementen met data-role en
 * zonder eigen kind-elementen (platte tekst); opmaak blijft ongemoeid.
 * DOM alleen ter controle; het schrijven is een gerichte vervanging van de inhoud, zodat de
 * rest van index.php byte-voor-byte gelijk blijft (saveHTML zou é, →, · enz. als entiteiten
 * terugschrijven, ook in commentaar).
 * @return array{html: string, gezet: int, error: string}
 */
function tekst_opslaan_in_index(string $index, string $id, string $tekst): array
{
    if (!class_exists('DOMDocument')) {
        return ['html' => $index, 'gezet' => 0, 'error' => 'Tekst opslaan vereist PHP ext-dom (pakket php-xml).'];
    }
    $dom = index_html_naar_dom($index);
    if ($dom === null) {
        return ['html' => $index, 'gezet' => 0, 'error' => 'DOM parse mislukt'];
    }
    $xp = new DOMXPath($dom);
    $bron = $xp->query('//*[@id="' . $id . '"]');
    if ($bron === false || $bron->length !== 1 || !$bron->item(0) instanceof DOMElement) {
        return ['html' => $index, 'gezet' => 0, 'error' => ($bron !== false && $bron->length > 1)
            ? 'Id #' . $id . ' komt meer dan eens voor in index.php.'
            : 'Element #' . $id . ' staat niet in index.php.'];
    }
    $el = $bron->item(0);
    // Knoptekst heeft geen data-role (opmaak komt uit de knopstijl), maar is wel bewerkbaar.
    $inKnop = $el->parentNode instanceof DOMElement && $el->parentNode->hasAttribute('data-knop');
    if (!$el->hasAttribute('data-role') && !$inKnop) {
        return ['html' => $index, 'gezet' => 0, 'error' => '#' . $id . ' heeft geen data-role; alleen tekst-elementen zijn hier te bewerken.'];
    }
    $doelen = [$el];
    foreach ($xp->query('//*[@data-tekst-for="' . $id . '"]') ?: [] as $sp) {
        if ($sp instanceof DOMElement) {
            $doelen[] = $sp;
        }
    }
    foreach ($doelen as $d) {
        foreach ($d->childNodes as $c) {
            if ($c instanceof DOMElement) {
                return ['html' => $index, 'gezet' => 0, 'error' => '#' . $id . ' bevat markup (' . $c->localName . '); bewerk deze tekst via "Teksten per taal".'];
            }
        }
    }
    // Openingstags in de bron: het element zelf en de spiegels. Inhoud loopt tot de eerste
    // "</" (er zijn geen kind-elementen, gecontroleerd hierboven).
    $qid = preg_quote($id, '/');
    $re = '/<([a-zA-Z][\w-]*)\b(?=[^>]*\s(?:id|data-tekst-for)="' . $qid . '")[^>]*>/';
    if (!preg_match_all($re, $index, $tags, PREG_OFFSET_CAPTURE) || count($tags[0]) !== count($doelen)) {
        return ['html' => $index, 'gezet' => 0, 'error' => 'Kon #' . $id . ' niet eenduidig vinden in de broncode van index.php.'];
    }
    $nieuw = htmlspecialchars($tekst, ENT_NOQUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $html = $index;
    // Van achter naar voor, zodat eerdere offsets kloppen.
    for ($i = count($tags[0]) - 1; $i >= 0; $i--) {
        $open = $tags[0][$i][0];
        $start = (int) $tags[0][$i][1];
        $tag = strtolower($tags[1][$i][0]);
        $na = $start + strlen($open);
        $eind = strpos($html, '</', $na);
        if ($eind === false || strtolower(substr($html, $eind + 2, strlen($tag))) !== $tag) {
            return ['html' => $index, 'gezet' => 0, 'error' => 'Kon het einde van #' . $id . ' niet vinden in index.php.'];
        }
        $openNieuw = (string) preg_replace('/\sdata-tekst="[^"]*"/', '', $open);
        $html = substr($html, 0, $start) . $openNieuw . $nieuw . substr($html, $eind);
    }
    return ['html' => $html, 'gezet' => count($doelen), 'error' => ''];
}

/**
 * Glas van één podiumrij (paneel- en knopdoorzichtigheid) in de style van de rij zetten:
 * --glas-dekking (0–1) en --glas-blur-mil (× --xw), en bij fotorijen eventueel
 * --rij-veil-kleur/-dekking en --rij-rand-mil/-kleur. $tokens = naam => waarde;
 * null = declaratie weghalen (sitestandaard). Tokens die niet in $tokens staan blijven.
 * Gerichte vervanging in de broncode: alleen het style-attribuut van de openingstag verandert.
 * @return array{html: string, style: string, error: string}
 */
function rij_glas_in_index(string $index, string $id, array $tokens): array
{
    $qid = preg_quote($id, '/');
    $re = '/<[a-zA-Z][\w-]*\b[^>]*\sid="' . $qid . '"[^>]*>/';
    if (!preg_match_all($re, $index, $tags, PREG_OFFSET_CAPTURE) || count($tags[0]) !== 1) {
        return ['html' => $index, 'style' => '', 'error' => count($tags[0] ?? []) > 1
            ? 'Id #' . $id . ' komt meer dan eens voor in index.php.'
            : 'Rij #' . $id . ' staat niet in index.php.'];
    }
    $open = $tags[0][0][0];
    $start = (int) $tags[0][0][1];
    $style = '';
    if (preg_match('/\sstyle="([^"]*)"/', $open, $m)) {
        $style = $m[1];
    }
    // Beheerde tokens eruit; de rest van de style blijft in volgorde staan.
    $beheerd = array_map('strtolower', array_keys($tokens));
    $decls = array_values(array_filter(
        array_map('trim', explode(';', $style)),
        static function (string $d) use ($beheerd): bool {
            if ($d === '') {
                return false;
            }
            $naam = strtolower(trim(explode(':', $d, 2)[0]));
            return !in_array($naam, $beheerd, true);
        }
    ));
    foreach ($tokens as $naam => $waarde) {
        if ($waarde !== null) {
            $decls[] = $naam . ': ' . $waarde;
        }
    }
    $nieuweStyle = implode('; ', $decls);
    if (preg_match('/\sstyle="[^"]*"/', $open)) {
        $openNieuw = $nieuweStyle === ''
            ? (string) preg_replace('/\sstyle="[^"]*"/', '', $open, 1)
            : (string) preg_replace_callback('/\sstyle="[^"]*"/', static fn () => ' style="' . $nieuweStyle . '"', $open, 1);
    } elseif ($nieuweStyle !== '') {
        $openNieuw = (string) preg_replace('/\s*(\/?)>$/', ' style="' . $nieuweStyle . '"$1>', $open, 1);
    } else {
        $openNieuw = $open;
    }
    $html = substr($index, 0, $start) . $openNieuw . substr($index, $start + strlen($open));
    return ['html' => $html, 'style' => $nieuweStyle, 'error' => ''];
}

/**
 * Brontekst (nl) van een tekst-id bijwerken in i18n/*.nl.json waar die id al in staat
 * (module-bestanden én text.nl.json). Andere talen worden nooit aangeraakt.
 * @return list<string> bijgewerkte bestanden (relatief aan de site)
 */
function tekst_opslaan_in_i18n_nl(string $siteRoot, string $id, string $tekst, string $historieMap): array
{
    $uit = [];
    foreach (glob($siteRoot . DIRECTORY_SEPARATOR . 'i18n' . DIRECTORY_SEPARATOR . '*.nl.json') ?: [] as $pad) {
        $j = json_decode((string) file_get_contents($pad), true);
        if (!is_array($j) || !isset($j[$id])) {
            continue;
        }
        if (is_array($j[$id])) {
            if (($j[$id]['text'] ?? null) === $tekst) {
                continue;
            }
            $j[$id]['text'] = $tekst;
        } else {
            if ($j[$id] === $tekst) {
                continue;
            }
            $j[$id] = $tekst;
        }
        $json = json_encode($j, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($json !== false && dev_schrijf($pad, $json . "\n", $historieMap)) {
            $uit[] = 'i18n/' . basename($pad);
        }
    }
    return $uit;
}

/**
 * DOM-gebaseerde patch: zet innerHtml (SVG/glyph-markup) of platte tekst in alle
 * [data-role="$role"]-elementen (binnen onderdeel als opgegeven).
 * Vereist ext-dom; bij ontbrekende ext-dom valt caller terug op regex (alleen tekst).
 * @param array{kind?: string, id?: string}|null $onderdeel
 * @return array{html: string, patched: int, error: string}
 */
function patch_font_role_dom(string $index, string $role, string $tekst, string $innerHtml, ?array $onderdeel = null): array
{
    if (!class_exists('DOMDocument')) {
        return ['html' => $index, 'patched' => 0, 'error' => 'ext-dom ontbreekt'];
    }
    $role = trim($role);
    if ($role === '') {
        return ['html' => $index, 'patched' => 0, 'error' => 'Lege data-role'];
    }

    $useMarkup = trim($innerHtml) !== '' && font_role_inner_is_markup($innerHtml);
    $payload = $useMarkup ? $innerHtml : htmlspecialchars($tekst, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

    // Uit de payload (preview-export): leading <style> (@font-face) en een wrappend
    // element met class/style/data-role halen. Class/style gaan op het data-role element
    // zelf; de binnenste markup (glyph/SVG) wordt als kindfragment ingevoegd.
    $payloadStyle = '';
    $payloadClass = '';
    $fontFaceCss = '';
    if ($useMarkup) {
        if (preg_match('/^\s*<style\b[^>]*>([\s\S]*?)<\/style>\s*/i', $payload, $stm)) {
            $fontFaceCss = $stm[1];
            $payload = substr($payload, strlen($stm[0]));
        }
        // greedy ([\s\S]*) zodat geneste </span> in de inner markup heel blijft
        if (preg_match('/^<([a-zA-Z][\w:-]*)\b([^>]*)>([\s\S]*)<\/\1>\s*$/i', $payload, $tm)) {
            $attrs = $tm[2];
            $payload = $tm[3]; // binnenste markup
            if (preg_match('/\bstyle="([^"]*)"/i', $attrs, $sm)) {
                $payloadStyle = html_entity_decode($sm[1], ENT_QUOTES | ENT_HTML5, 'UTF-8');
            }
            if (preg_match('/\bclass="([^"]*)"/i', $attrs, $cm)) {
                $payloadClass = html_entity_decode($cm[1], ENT_QUOTES | ENT_HTML5, 'UTF-8');
            }
        }
    }

    $dom = index_html_naar_dom($index);
    if ($dom === null) {
        return ['html' => $index, 'patched' => 0, 'error' => 'DOM parse mislukt'];
    }

    $xpath = new DOMXPath($dom);
    $rolePat = strtolower($role);
    $aliases = [$rolePat];
    if ($rolePat === 'sub' || $rolePat === 'subkop') {
        $aliases = ['sub', 'subkop'];
    }
    $roleCond = 'translate(@data-role, "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz") = "' . $aliases[0] . '"';
    if (count($aliases) > 1) {
        $roleCond .= ' or translate(@data-role, "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz") = "' . $aliases[1] . '"';
    }

    $scopeRoot = font_role_scope_element($dom, $onderdeel);
    $nodes = $xpath->query('//*[@data-role][' . $roleCond . ']');
    if ($nodes === false) {
        return ['html' => $index, 'patched' => 0, 'error' => 'XPath fout'];
    }

    $patched = 0;
    foreach (iterator_to_array($nodes) as $node) {
        if (!$node instanceof DOMElement) {
            continue;
        }
        if (!font_role_element_in_onderdeel($node, $onderdeel, $scopeRoot)) {
            continue;
        }
        // Opmaak is gedeeld per data-role, de TEKST hoort bij het element (tekst-id).
        // Eerst de eigen tekst bewaren, dan de lagen van de overzet met díe tekst vullen.
        $eigen = font_role_eigen_tekst($node);
        if ($eigen === '') {
            $eigen = $tekst;
        }
        while ($node->firstChild !== null) {
            $node->removeChild($node->firstChild);
        }
        // Class samenvoegen: eigen klassen (bv. rijz) blijven, glyph/CAT-klassen worden vervangen.
        $class = font_role_merge_class($node->getAttribute('class'), $payloadClass);
        if ($class !== '') {
            $node->setAttribute('class', $class);
        }
        // Opmaak van de rol staat in scripts/dataroles.css; inline blijven alleen eigen
        // eigenschappen van het element (bv. --i). Beheerde inline-resten worden opgeruimd.
        $style = font_role_merge_style($node->getAttribute('style'), '');
        if ($style !== '') {
            $node->setAttribute('style', $style);
        } else {
            $node->removeAttribute('style');
        }
        // Fase 5: effecten worden NIET meer als lagen in index.php gebakken. De rol krijgt
        // --effect-* in dataroles.css en effect-decorator.js bouwt de lagen bij het laden op
        // uit de echte tekst. Hier dus altijd platte tekst (eigen tekst per id); oude
        // gebakken lagen van deze rol worden zo meteen teruggezet naar tekst.
        while ($node->firstChild !== null) {
            $node->removeChild($node->firstChild);
        }
        $node->appendChild($dom->createTextNode($eigen));
        $node->removeAttribute('data-tekst');
        $node->removeAttribute('data-effect-actief');
        $patched++;
    }

    if ($patched < 1) {
        return ['html' => $index, 'patched' => 0, 'error' => ''];
    }

    $html = index_dom_naar_html($dom, $index);
    if ($html === null) {
        return ['html' => $index, 'patched' => 0, 'error' => 'DOM serialize mislukt'];
    }

    // @font-face staat voortaan in scripts/dataroles.css; een oude <style> van dezelfde
    // familie in <head> wordt opgeruimd (die stapelden zich op).
    if ($fontFaceCss !== '' && preg_match('/font-family\s*:\s*"([^"]+)"/i', $fontFaceCss, $fm)) {
        $faceId = 'illustrator-font-role-face-' . preg_replace('/[^a-z0-9_-]/i', '-', $fm[1]);
        $html = (string) preg_replace('/[ \t]*<style id="' . preg_quote($faceId, '/') . '">.*?<\/style>\s*\n?/s', '', $html);
    }

    return ['html' => $html, 'patched' => $patched, 'error' => ''];
}

/**
 * Fallback zonder ext-dom: alleen platte tekst (geen SVG innerHtml).
 * @param array{kind?: string, id?: string}|null $onderdeel
 * @return array{html: string, patched: int, error: string}
 */
function patch_font_role_text_regex(string $index, string $role, string $tekst, string $innerHtml, ?array $onderdeel = null): array
{
    // Zonder ext-dom kan de opmaak niet veilig per element worden overgezet, en tekst
    // schrijven per data-role zou de eigen tekst van elk element overschrijven.
    return [
        'html' => $index,
        'patched' => 0,
        'error' => 'Overzet vereist PHP ext-dom (pakket php-xml). sudo apt install php8.3-xml en herstart PHP.',
    ];
}

/**
 * Werk site-index bij: nodes met data-role="$role" (optioneel binnen onderdeel).
 * @param array{kind?: string, id?: string}|null $onderdeel
 * @return array{html: string, patched: int, error: string}
 */
function patch_font_role_in_index(string $index, string $role, string $tekst, string $innerHtml, ?array $onderdeel = null): array
{
    // Met ext-dom: innerHtml (SVG/glyph-markup) echt als markup invoegen.
    if (class_exists('DOMDocument')) {
        return patch_font_role_dom($index, $role, $tekst, $innerHtml, $onderdeel);
    }
    // Zonder ext-dom: alleen platte tekst, geen DOM-herschrijving van de hele pagina.
    return patch_font_role_text_regex($index, $role, $tekst, $innerHtml, $onderdeel);
}

/** Verwijder backbone-placeholdertekst bij Toevoegen (markers in index.php). */
/** Bewaar bestaande hero-rij bij Vervang blok (geen-leeg / headsection). */
function preserve_hero_from_existing(string $existing, string $incoming): string
{
    $incoming = trim($incoming);
    if ($incoming === '' || str_contains($incoming, 'data-podium-hero-beelden')) {
        return $incoming;
    }
  if (!preg_match_all(
        '/<div\s[^>]*\bgeen-leeg\b[^>]*data-podium-hero[^>]*\/?>\s*(?:<\/div>)?/is',
        $existing,
        $matches,
    )) {
        return $incoming;
    }
    $heroes = implode("\n            ", array_unique($matches[0]));
    if (str_contains($incoming, $heroes)) {
        return $incoming;
    }
    return $heroes . "\n            " . $incoming;
}

function extract_inject_inner(string $index): string
{
    $startInj = '<!-- @examples-inject-start -->';
    $endInj = '<!-- @examples-inject-end -->';
    $pattern = '/' . preg_quote($startInj, '/') . '(.*?)' . preg_quote($endInj, '/') . '/s';
    if (!preg_match($pattern, $index, $m)) {
        return '';
    }
    return trim($m[1]);
}

/** Eerste <tag …>…</tag> vanaf $html, met nest-diepte. */
function extract_tag_block(string $html, string $tag, string $openRegex): string
{
    $tag = strtolower($tag);
    if (!preg_match($openRegex, $html, $m, PREG_OFFSET_CAPTURE)) {
        return '';
    }
    $start = (int) $m[0][1];
    $open = $m[0][0];
    if (preg_match('/\/\s*>$/', $open)) {
        return $open;
    }
    $i = $start + strlen($open);
    $depth = 1;
    $len = strlen($html);
    $openRe = '/^<' . preg_quote($tag, '/') . '\b[^>]*>/i';
    $closeRe = '/^<\/' . preg_quote($tag, '/') . '\b[^>]*>/i';
    while ($i < $len && $depth > 0) {
        $lt = strpos($html, '<', $i);
        if ($lt === false) {
            break;
        }
        $rest = substr($html, $lt);
        if (preg_match($closeRe, $rest, $cm)) {
            $depth--;
            $i = $lt + strlen($cm[0]);
            continue;
        }
        if (preg_match($openRe, $rest, $om)) {
            if (!preg_match('/\/\s*>$/', $om[0])) {
                $depth++;
            }
            $i = $lt + strlen($om[0]);
            continue;
        }
        $gt = strpos($html, '>', $lt);
        $i = $gt === false ? $len : $gt + 1;
    }
    return trim(substr($html, $start, $i - $start));
}

function extract_div_block(string $html, string $openRegex): string
{
    return extract_tag_block($html, 'div', $openRegex);
}

/** Hero-rij ná @examples-inject-end (blijft buiten inject). */
function extract_hero_after_inject(string $index): string
{
    $end = '<!-- @examples-inject-end -->';
    $pos = strpos($index, $end);
    if ($pos === false) {
        return '';
    }
    $after = substr($index, $pos + strlen($end));
    return extract_div_block($after, '/<div\b[^>]*\bdata-podium-hero\b[^>]*>/i');
}

/** Vaste hero buiten inject: klassiek ná -end, of (Campo) vóór -start. */
function extract_hero_outside_inject(string $index): string
{
    $after = extract_hero_after_inject($index);
    if ($after !== '') {
        return $after;
    }
    $start = '<!-- @examples-inject-start -->';
    $pos = strpos($index, $start);
    if ($pos === false) {
        // Eén invoegpunt (@inject-hier): de vaste hero mag overal staan.
        return extract_div_block($index, '/<div\b[^>]*\bdata-podium-hero\b[^>]*>/i');
    }
    $before = substr($index, 0, $pos);
    return extract_div_block($before, '/<div\b[^>]*\bdata-podium-hero\b[^>]*>/i');
}

/** Optionele hero-kopie (tagline/panelen) binnen #s1. */
function extract_hero_paneel(string $html): string
{
    return extract_div_block($html, '/<div\b[^>]*\bhero-paneel-stack\b[^>]*>/i');
}

/**
 * Site-hero beelden uit multimedia/images (hero1.webp, …).
 *
 * @return string[]
 */
function find_site_hero_beelden(string $siteRoot): array
{
    $dir = $siteRoot . DIRECTORY_SEPARATOR . 'multimedia' . DIRECTORY_SEPARATOR . 'images';
    if (!is_dir($dir)) {
        $dir = $siteRoot . DIRECTORY_SEPARATOR . 'multimedia';
    }
    if (!is_dir($dir)) {
        return [];
    }
    $prefix = str_contains($dir, DIRECTORY_SEPARATOR . 'images')
        ? 'multimedia/images/'
        : 'multimedia/';
    $found = [];
    foreach (scandir($dir) ?: [] as $f) {
        if (preg_match('/^hero\d*\.(webp|png|jpe?g|gif)$/i', $f)) {
            $found[] = $prefix . $f;
        }
    }
    natcasesort($found);
    return array_values($found);
}

/**
 * CAM-template/#s1 die buiten @examples-inject staan terug in inject zetten.
 * Voorkomt dubbele id's en “vervang blok” dat de menu-markup mist.
 */
function fold_orphan_cam_into_inject(string $index): string
{
    $startInj = '<!-- @examples-inject-start -->';
    $endInj = '<!-- @examples-inject-end -->';
    $startPos = strpos($index, $startInj);
    $endPos = strpos($index, $endInj);
    if ($startPos === false || $endPos === false || $endPos < $startPos) {
        return $index;
    }
    $before = substr($index, 0, $startPos);
    $after = substr($index, $endPos + strlen($endInj));
    $outside = $before . $after;
    if (!str_contains($outside, 'id="cam-sjabloon"') && !preg_match('/sectie--hero-kop/', $outside)) {
        return $index;
    }

    $tpl = '';
    if (preg_match('/<template\s+id="cam-sjabloon">[\s\S]*?<\/template>/i', $outside, $m)) {
        $tpl = $m[0];
    }
    $heroKop = '';
    if (preg_match('/<section\b[^>]*\bsectie--hero-kop\b[^>]*>[\s\S]*?<\/section>/i', $outside, $m)) {
        $heroKop = $m[0];
    }
    if ($tpl === '' && $heroKop === '') {
        return $index;
    }

    if ($tpl !== '') {
        $before = str_replace($tpl, '', $before);
        $after = str_replace($tpl, '', $after);
    }
    if ($heroKop !== '') {
        $before = str_replace($heroKop, '', $before);
        $after = str_replace($heroKop, '', $after);
    }

    $inner = extract_inject_inner($index);
    if ($tpl !== '' && !str_contains($inner, 'id="cam-sjabloon"')) {
        $piece = $tpl . ($heroKop !== '' ? "\n" . $heroKop : '');
        $inner = trim($piece . "\n" . $inner);
    } elseif ($heroKop !== '' && !preg_match('/sectie--hero-kop/', $inner)) {
        if (str_contains($inner, 'id="cam-sjabloon"')) {
            $inner = preg_replace(
                '/(<template\s+id="cam-sjabloon">[\s\S]*?<\/template>)/i',
                '$1' . "\n" . $heroKop,
                $inner,
                1,
            ) ?? ($inner . "\n" . $heroKop);
        } else {
            $inner = trim($heroKop . "\n" . $inner);
        }
    }

    return $before . $startInj . "\n" . $inner . "\n            " . $endInj . $after;
}

/**
 * Zorg dat na inject een data-podium-hero staat (beeldvullend achter transparante #s1).
 * Zonder dit: lichte hero-tekst op lege/witte achtergrond.
 */
function ensure_podium_hero(string $index, string $siteRoot, string $heroTokens = ''): string
{
    $endInj = '<!-- @examples-inject-end -->';
    $heeftPaar = str_contains($index, $endInj);
    if (!$heeftPaar && !str_contains($index, INJECT_HIER)) {
        return $index;
    }

    $beelden = find_site_hero_beelden($siteRoot);
    $beeldenAttr = $beelden !== [] ? implode(',', $beelden) : '';

    $existing = extract_hero_outside_inject($index);
    if ($existing !== '') {
        $patched = $existing;
        // Vaste hero = PR1 (i18n site-breed); geen id="home".
        if (!preg_match('/\sid\s*=\s*["\'][^"\']+["\']/i', $patched)) {
            $patched = (string) preg_replace(
                '/(<div\b[^>]*\bdata-podium-hero\b)/i',
                '$1 id="PR1"',
                $patched,
                1,
            );
        }
        if ($beeldenAttr !== '' && !preg_match('/\bdata-podium-hero-beelden\s*=/i', $patched)) {
            $patched = (string) preg_replace(
                '/(<div\b[^>]*\bdata-podium-hero\b)/i',
                '$1 data-podium-hero-beelden="' . htmlspecialchars($beeldenAttr, ENT_QUOTES, 'UTF-8') . '"',
                $patched,
                1,
            );
        }
        if ($patched !== $existing) {
            $index = str_replace($existing, $patched, $index);
        }
        return $index;
    }

    if (!$heeftPaar) {
        return $index; // @inject-hier: geen hero automatisch bijplaatsen; staat er een, dan is die hierboven bijgewerkt
    }

    // Hero per ongeluk in inject: haal eruit en plaats erna.
    $inner = extract_inject_inner($index);
    $misplaced = extract_div_block($inner, '/<div\b[^>]*\bdata-podium-hero\b[^>]*>/i');
    if ($misplaced !== '') {
        $inner2 = trim(str_replace($misplaced, '', $inner));
        $index = patch_between($index, '<!-- @examples-inject-start -->', $endInj, $inner2);
        if ($beeldenAttr !== '' && !preg_match('/\bdata-podium-hero-beelden\s*=/i', $misplaced)) {
            $misplaced = (string) preg_replace(
                '/(<div\b[^>]*\bdata-podium-hero\b)/i',
                '$1 data-podium-hero-beelden="' . htmlspecialchars($beeldenAttr, ENT_QUOTES, 'UTF-8') . '"',
                $misplaced,
                1,
            );
        }
        $pos = strpos($index, $endInj);
        if ($pos !== false) {
            $pos += strlen($endInj);
            return substr($index, 0, $pos) . "\n          " . $misplaced . substr($index, $pos);
        }
        return $index;
    }

    $tokens = trim($heroTokens);
    if ($tokens === '') {
        $tokens = '--hero-inset-mil: 0; --hero-rand-mil: 0; --hero-veil-dekking: 0; --hero-blur-mil: 0; --hero-wissel-ms: 8000; --hero-fade-ms: 1800';
    }
    $beeldenPart = $beeldenAttr !== ''
        ? "\n            data-podium-hero-beelden=\"" . htmlspecialchars($beeldenAttr, ENT_QUOTES, 'UTF-8') . "\""
        : '';
    $hero = "\n          <div\n"
        . "            class=\"geen-leeg\"\n"
        . "            id=\"PR1\"\n"
        . "            data-podium-hero{$beeldenPart}\n"
        . "            style=\"" . htmlspecialchars($tokens, ENT_QUOTES, 'UTF-8') . "\"\n"
        . "            role=\"img\"\n"
        . "            aria-label=\"Hero\"\n"
        . "          ></div>";
    $pos = strpos($index, $endInj);
    if ($pos === false) {
        return $index;
    }
    $pos += strlen($endInj);
    return substr($index, 0, $pos) . $hero . substr($index, $pos);
}

function is_placeholder_sectie(string $sec): bool
{
    if (str_contains($sec, 'sectie--hero-kop')) {
        return false;
    }
    if (preg_match('/\b(gridshell|stapel-wrap|collectie|geen-footer|kolom--)/i', $sec)) {
        return false;
    }
    $text = trim(html_entity_decode(strip_tags($sec), ENT_QUOTES | ENT_HTML5, 'UTF-8'));
    return $text === '';
}

function max_sectie_n(string $html): int
{
    $n = 1;
    if (preg_match_all('/\bid="s(\d+)"/', $html, $m)) {
        $n = max(array_map('intval', $m[1]));
    }
    return $n;
}

/** Bestaande inhoud (stapel/footer/secties) zonder template en hero-kop. */
function keep_cam_content(string $bestaand): string
{
    $rest = preg_replace('/<template\s+id="cam-sjabloon">[\s\S]*?<\/template>/i', '', $bestaand) ?? '';
    $rest = preg_replace('/<section\b[^>]*sectie--hero-kop[\s\S]*?<\/section>/i', '', $rest) ?? '';
    if (preg_match_all('/<section\b[^>]*\bsectie\b[^>]*>[\s\S]*?<\/section>/i', $rest, $m)) {
        foreach ($m[0] as $sec) {
            if (is_placeholder_sectie($sec)) {
                $rest = str_replace($sec, '', $rest);
            }
        }
    }
    return trim($rest);
}

function wrap_loose_rows_as_secties(string $html, int $startN): string
{
    $remain = trim($html);
    if ($remain === '') {
        return '';
    }
    $n = max(2, $startN);
    $out = [];
    while ($remain !== '') {
        $remain = ltrim($remain);
        if ($remain === '') {
            break;
        }
        if (str_starts_with($remain, '<!--')) {
            $end = strpos($remain, '-->');
            if ($end === false) {
                break;
            }
            $remain = substr($remain, $end + 3);
            continue;
        }
        if (preg_match('/^<section\b/i', $remain)) {
            $block = extract_tag_block($remain, 'section', '/^<section\b[^>]*>/i');
            if ($block === '') {
                break;
            }
            if (!is_placeholder_sectie($block)) {
                $out[] = $block;
            }
            $remain = trim(substr($remain, strlen($block)));
            continue;
        }
        if (preg_match('/^<footer\b/i', $remain)) {
            $block = extract_tag_block($remain, 'footer', '/^<footer\b[^>]*>/i');
            if ($block === '') {
                break;
            }
            $out[] = $block;
            $remain = trim(substr($remain, strlen($block)));
            continue;
        }
        if (preg_match('/^<div\b/i', $remain)) {
            $block = extract_tag_block($remain, 'div', '/^<div\b[^>]*>/i');
            if ($block === '') {
                break;
            }
            $out[] = '<section class="sectie" id="s' . $n . '">' . "\n" . $block . "\n" . '</section>';
            $n++;
            $remain = trim(substr($remain, strlen($block)));
            continue;
        }
        $out[] = $remain;
        break;
    }
    return implode("\n", $out);
}

/** CAM: elke podiumrij (stapel, …) is een .sectie zodat het menu opnieuw rijst. */
function ensure_cam_row_secties(string $inject): string
{
    if (!preg_match('/<template\s+id="cam-sjabloon">/i', $inject)) {
        return $inject;
    }
    $tpl = '';
    if (preg_match('/<template\s+id="cam-sjabloon">[\s\S]*?<\/template>/i', $inject, $m)) {
        $tpl = $m[0];
        $inject = str_replace($m[0], "\n", $inject);
    }
    $startN = max_sectie_n($tpl . $inject) + 1;
    if ($startN < 2) {
        $startN = 2;
    }
    $body = wrap_loose_rows_as_secties(trim($inject), $startN);
    return trim($tpl . "\n" . $body);
}

/** Voeg initPodiumHero toe als carousel-hero in de index staat. */
/** @return array<string, string> */
function parse_style_declarations(string $style): array
{
    $out = [];
    foreach (preg_split('/\s*;\s*/', trim($style), -1, PREG_SPLIT_NO_EMPTY) ?: [] as $pair) {
        $pos = strpos($pair, ':');
        if ($pos === false) {
            continue;
        }
        $key = trim(substr($pair, 0, $pos));
        $val = trim(substr($pair, $pos + 1));
        if ($key !== '') {
            $out[$key] = $val;
        }
    }
    return $out;
}

function merge_style_strings(string $basis, string $nieuw): string
{
    $map = parse_style_declarations($basis);
    foreach (parse_style_declarations($nieuw) as $k => $v) {
        $map[$k] = $v;
    }
    $parts = [];
    foreach ($map as $k => $v) {
        $parts[] = $k . ': ' . $v;
    }
    return implode('; ', $parts);
}

/** Relatief pad naar een bestaand merkllogo in de site. */
function find_site_logo(string $siteRoot): string
{
    $voorkeur = [
        'multimedia/menu/logo-new.png',
        'multimedia/menu/logo.png',
        'multimedia/menu/logo.svg',
        'multimedia/menu/logo.webp',
        'multimedia/menu/LogotitelTrp.png',
        'multimedia/menu/camporosas.svg',
    ];
    foreach ($voorkeur as $rel) {
        if (is_file($siteRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $rel))) {
            return $rel;
        }
    }
    $menu = $siteRoot . DIRECTORY_SEPARATOR . 'multimedia' . DIRECTORY_SEPARATOR . 'menu';
    if (is_dir($menu)) {
        foreach (scandir($menu) ?: [] as $f) {
            if ($f === '.' || $f === '..') {
                continue;
            }
            if (preg_match('/\.(png|svg|webp|jpg|jpeg)$/i', $f) && !preg_match('/cart|homepage|whatsapp/i', $f)) {
                return 'multimedia/menu/' . $f;
            }
        }
    }
    return '';
}

function site_naam_from_index(string $index): string
{
    if (preg_match('/<title>([^<]+)<\/title>/i', $index, $m)) {
        $t = trim(html_entity_decode($m[1], ENT_QUOTES | ENT_HTML5, 'UTF-8'));
        if ($t !== '' && !str_starts_with($t, 'Nieuwe site')) {
            return $t;
        }
    }
    if (preg_match('/aria-label="([^"]+)"/i', $index, $m)) {
        $t = trim(html_entity_decode($m[1], ENT_QUOTES | ENT_HTML5, 'UTF-8'));
        if ($t !== '' && strcasecmp($t, 'Hero') !== 0) {
            return $t;
        }
    }
    return '';
}

function normalize_merk_logo_rel(string $raw): string
{
    $raw = str_replace('\\', '/', trim($raw));
    if (preg_match('#(multimedia/.+)$#i', $raw, $m)) {
        return $m[1];
    }
    return ltrim($raw, '/');
}

function merk_logo_op_site(string $siteRoot, string $rel): ?string
{
    $rel = normalize_merk_logo_rel($rel);
    if ($rel === '' || str_contains($rel, '..') || !str_starts_with($rel, 'multimedia/')) {
        return null;
    }
    $full = $siteRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $rel);
    return is_file($full) ? $rel : null;
}

function slot_soort(string $raw): string
{
    $s = trim($raw);
    if ($s === '') {
        return 'leeg';
    }
    if (str_contains($s, '<')) {
        return 'html';
    }
    if (preg_match('#(multimedia/.+\.(png|svg|webp|jpe?g|gif))$#i', $s) || preg_match('/\.(png|svg|webp|jpe?g|gif)$/i', $s)) {
        return 'beeld';
    }
    return 'tekst';
}

function sanitize_slot_html(string $html): string
{
    $html = preg_replace('#<script\b[^>]*>[\s\S]*?</script>#i', '', $html) ?? $html;
    $html = preg_replace('#<iframe\b[^>]*>[\s\S]*?</iframe>#i', '', $html) ?? $html;
    $html = preg_replace('#\s+on\w+\s*=\s*("[^"]*"|\'[^\']*\'|[^\s>]+)#i', '', $html) ?? $html;
    $html = preg_replace('#javascript\s*:#i', '', $html) ?? $html;
    return trim($html);
}

function slot_plain(string $raw): string
{
    $s = trim($raw);
    $soort = slot_soort($s);
    if ($soort === 'html') {
        return trim(html_entity_decode(strip_tags($s), ENT_QUOTES | ENT_HTML5, 'UTF-8'));
    }
    if ($soort === 'beeld') {
        return '';
    }
    return $s;
}

function parse_nav_labels(string $nav): array
{
    $parts = preg_split('/[\n,]+/', $nav) ?: [];
    $out = [];
    foreach ($parts as $p) {
        $t = trim((string) $p);
        if ($t !== '') {
            $out[] = $t;
        }
    }
    return $out;
}

function slots_path(string $siteRoot): string
{
    return $siteRoot . DIRECTORY_SEPARATOR . 'menu-slots.json';
}

function read_slots(string $siteRoot, string $index): array
{
    $slots = ['logo' => '', 'naam' => '', 'nav' => ''];
    $path = slots_path($siteRoot);
    if (is_file($path)) {
        $j = json_decode((string) file_get_contents($path), true);
        if (is_array($j)) {
            $slots['logo'] = (string) ($j['logo'] ?? '');
            $slots['naam'] = (string) ($j['naam'] ?? '');
            $slots['nav'] = (string) ($j['nav'] ?? '');
        }
    }
    if ($slots['logo'] === '') {
        $slots['logo'] = find_site_logo($siteRoot);
    }
    if ($slots['naam'] === '') {
        $slots['naam'] = site_naam_from_index($index);
    }
    return $slots;
}

function write_slots(string $siteRoot, array $slots): void
{
    $data = json_encode([
        'logo' => (string) ($slots['logo'] ?? ''),
        'naam' => (string) ($slots['naam'] ?? ''),
        'nav' => (string) ($slots['nav'] ?? ''),
    ], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    dev_schrijf(slots_path($siteRoot), $data ?: '{}');
}

function replace_inner_by_class(string $html, string $class, string $inner, string $tag = 'div'): string
{
    $tag = strtolower($tag);
    $re = '/<' . preg_quote($tag, '/') . '\s[^>]*class="[^"]*\b' . preg_quote($class, '/') . '\b[^"]*"[^>]*>/i';
    if (!preg_match($re, $html, $m, PREG_OFFSET_CAPTURE)) {
        return $html;
    }
    $openStart = (int) $m[0][1];
    $open = $m[0][0];
    $fromOpen = substr($html, $openStart);
    $block = extract_tag_block($fromOpen, $tag, '/^<' . preg_quote($tag, '/') . '\b/i');
    if ($block === '') {
        return $html;
    }
    return substr($html, 0, $openStart) . $open . $inner . '</' . $tag . '>' . substr($html, $openStart + strlen($block));
}

function bouw_logo_cam_inner(string $logo, string $alt): string
{
    $src = htmlspecialchars($logo, ENT_QUOTES, 'UTF-8');
    $a = htmlspecialchars($alt !== '' ? $alt : 'Logo', ENT_QUOTES, 'UTF-8');
    return '<a href="#s1" class="rijz rijz--beeld" style="--i: 0">'
        . '<img src="' . $src . '" width="160" height="160" alt="' . $a . '" />'
        . '</a>';
}

function bouw_naam_cam_inner(string $naam): string
{
    $soort = slot_soort($naam);
    if ($soort === 'beeld') {
        $src = htmlspecialchars(trim($naam), ENT_QUOTES, 'UTF-8');
        return '<a href="#s1" class="rijz rijz--beeld" style="--i: 0"><img src="' . $src . '" alt="" /></a>';
    }
    if ($soort === 'html') {
        $inner = sanitize_slot_html($naam);
        if (preg_match('/<a\b/i', $inner)) {
            return $inner;
        }
        return '<a href="#s1" class="rijz rijz--slot" style="--i: 0">' . $inner . '</a>';
    }
    $esc = htmlspecialchars(trim($naam), ENT_QUOTES, 'UTF-8');
    return '<a href="#s1" class="rijz rijz--tekst" style="--i: 0">' . $esc . '</a>';
}

function wrap_nav_html(string $h): string
{
    $inner = sanitize_slot_html($h);
    $inner = (string) preg_replace('/^<ul\b[^>]*>/i', '', $inner);
    $inner = (string) preg_replace('/<\/ul>\s*$/i', '', $inner);
    $inner = trim($inner);
    if (preg_match('/<li[\s>]/i', $inner)) {
        return $inner;
    }
    if (preg_match_all('/<(?:a|span)\b[\s\S]*?<\/(?:a|span)>/i', $inner, $m) && count($m[0]) > 1) {
        return implode('', array_map(static fn ($p) => '<li>' . $p . '</li>', $m[0]));
    }
    return '<li>' . $inner . '</li>';
}

function apply_slots_to_cam_template(string $tpl, array $slots): string
{
    $logo = (string) ($slots['logo'] ?? '');
    $naam = (string) ($slots['naam'] ?? '');
    $nav = (string) ($slots['nav'] ?? '');
    $alt = slot_plain($naam);
    if ($logo !== '' || $naam !== '') {
        $tpl = replace_inner_by_class($tpl, 'logobalk__logo', bouw_logo_cam_inner($logo, $alt));
    }
    if ($naam !== '') {
        $tpl = replace_inner_by_class($tpl, 'logobalk__naam', bouw_naam_cam_inner($naam));
    }
    $soortNav = slot_soort($nav);
    if ($soortNav === 'html') {
        $tpl = (string) preg_replace('/\sdata-menu-labels="[^"]*"/i', '', $tpl);
        $inner = wrap_nav_html($nav);
        $tpl = (string) preg_replace(
            '/<ul([^>]*)>[\s\S]*?<\/ul>/i',
            '<ul data-slot="html">' . $inner . '</ul>',
            $tpl,
            1,
        );
    } elseif ($soortNav === 'tekst') {
        $labels = parse_nav_labels($nav);
        $esc = htmlspecialchars(implode(',', $labels), ENT_QUOTES, 'UTF-8');
        if (preg_match('/\sdata-menu-labels="/i', $tpl)) {
            $tpl = (string) preg_replace('/\sdata-menu-labels="[^"]*"/i', dev_repl(' data-menu-labels="' . $esc . '"'), $tpl, 1);
        } else {
            $tpl = (string) preg_replace('/<template(\s+id="cam-sjabloon")/i', '<template$1' . dev_repl(' data-menu-labels="' . $esc . '"'), $tpl, 1);
        }
        $tpl = (string) preg_replace('/<ul([^>]*)>[\s\S]*?<\/ul>/i', '<ul></ul>', $tpl, 1);
    }
    return $tpl;
}

function bouw_menubalk_nav_rij(string $nav): string
{
    if (slot_soort($nav) === 'html') {
        $h = sanitize_slot_html($nav);
        if (preg_match('/<(a|ul|button)\b/i', $h)) {
            return $h;
        }
        return '<span class="slot-tekst">' . $h . '</span>';
    }
    $bits = [];
    foreach (parse_nav_labels($nav) as $lab) {
        $u = strtoupper($lab);
        if ($u === 'HOME') {
            $bits[] = '<a href="index.php">HOME</a>';
        } elseif ($u === 'WEBSHOP') {
            $bits[] = '<a href="webshop.html" class="menubalk__mod menubalk__mod--webshop">WEBSHOP</a>';
        } elseif ($u === 'GALERIJ') {
            $bits[] = '<a href="galerij.html" class="menubalk__mod menubalk__mod--galerij">GALERIJ</a>';
        } elseif ($u === 'INFO') {
            $bits[] = '<div class="menubalk__groep menubalk__groep--info">'
                . '<button type="button" class="menubalk__knop" aria-haspopup="true" aria-expanded="false">INFO</button>'
                . '<ul class="menubalk__sub"><li><a href="#">CONTACT</a></li><li><a href="#">OVER</a></li></ul>'
                . '</div>';
        } else {
            $bits[] = '<a href="#">' . htmlspecialchars($lab, ENT_QUOTES, 'UTF-8') . '</a>';
        }
    }
    return implode("\n      ", $bits);
}

function apply_slots_to_menubalk(string $html, array $slots): string
{
    $logo = (string) ($slots['logo'] ?? '');
    $naam = (string) ($slots['naam'] ?? '');
    $nav = (string) ($slots['nav'] ?? '');
    $alt = slot_plain($naam);
    if ($logo !== '') {
        $src = htmlspecialchars($logo, ENT_QUOTES, 'UTF-8');
        $a = htmlspecialchars($alt !== '' ? $alt : 'Logo', ENT_QUOTES, 'UTF-8');
        $html = replace_inner_by_class($html, 'menubalk__logo', '<img src="' . $src . '" alt="' . $a . '" />');
    }
    $soortNaam = slot_soort($naam);
    if ($soortNaam === 'beeld') {
        $src = htmlspecialchars(trim($naam), ENT_QUOTES, 'UTF-8');
        $html = replace_inner_by_class($html, 'menubalk__naam', '<img src="' . $src . '" alt="" />');
    } elseif ($soortNaam === 'html') {
        $html = (string) preg_replace(
            '/(<div class=")([^"]*\bmenubalk__naam\b[^"]*)(")/i',
            '$1menubalk__naam$3',
            $html,
            1,
        );
        $html = replace_inner_by_class($html, 'menubalk__naam', sanitize_slot_html($naam));
    } elseif ($soortNaam === 'tekst') {
        $html = (string) preg_replace(
            '/(<div class=")([^"]*\bmenubalk__naam\b[^"]*)(")/i',
            '$1menubalk__naam$3',
            $html,
            1,
        );
        $html = replace_inner_by_class(
            $html,
            'menubalk__naam',
            '<span class="menubalk__naam-tekst">' . htmlspecialchars($naam, ENT_QUOTES, 'UTF-8') . '</span>',
        );
    }
    if (slot_soort($nav) !== 'leeg') {
        $html = replace_inner_by_class($html, 'menubalk__nav--rij', bouw_menubalk_nav_rij($nav), 'nav');
    }
    return $html;
}

function apply_slots_to_index(string $index, array $slots): string
{
    if (preg_match('/<template\s+id="cam-sjabloon">[\s\S]*?<\/template>/i', $index, $m)) {
        $index = str_replace($m[0], apply_slots_to_cam_template($m[0], $slots), $index);
    }
    if (str_contains($index, 'menubalk--1')) {
        $index = apply_slots_to_menubalk($index, $slots);
    }
    return $index;
}

/**
 * @return array{0: string[], 1: string[]}
 */
function slot_assets_needed(string $html, string $methodiekRoot): array
{
    $css = [];
    $copy = [];
    $typ = (bool) preg_match('/txtDisplay|typografie-demo__/i', $html);
    $fa = (bool) preg_match('/fontart-hero|\bfa-svg\b|slot-tekst/i', $html);
    if ($typ) {
        $css[] = 'scripts/glas-knop.css';
        $css[] = 'scripts/typografie-demo.css';
        $copy[] = 'scripts/glas-knop.css';
        $copy[] = 'scripts/typografie-demo.css';
    }
    if ($fa) {
        $css[] = 'scripts/fontart-slot.css';
        $copy[] = 'scripts/fontart-slot.css';
    }
    // Fonts worden NIET meegekopieerd: een site gebruikt alleen fonts uit zijn eigen
    // multimedia/fonts/ (met weblicentie, zie LICENTIE.txt).
    return [$css, $copy];
}

/** CAM-sjabloon: template + één transparante kop; demo-logo/naam → site-merk. */
function sanitize_cam_inject(string $html, array $slots = [], string $heroPaneel = ''): string
{
    if (!preg_match('/<template\s+id="cam-sjabloon">[\s\S]*?<\/template>/i', $html, $m)) {
        return $html;
    }
    $tpl = apply_slots_to_cam_template($m[0], $slots);
    $paneel = trim($heroPaneel);
    $inner = $paneel !== ''
        ? $paneel . "\n  <div class=\"inhoud\"></div>"
        : '<div class="inhoud"></div>';
    return $tpl . "\n<section class=\"sectie sectie--hero-kop\" id=\"s1\" aria-label=\"Menu over hero\">\n  "
        . $inner
        . "\n</section>";
}

function ensure_css_markers(string $index): string
{
    if (str_contains($index, '<!-- @examples-css-start -->')) {
        return $index;
    }
    $block = "    <!-- @examples-css-start -->\n    <link rel=\"stylesheet\" href=\"scripts/standaard.css?v=1\" />\n<!-- @examples-css-end -->\n";
    if (preg_match('/<\/head>/i', $index)) {
        return (string) preg_replace('/<\/head>/i', $block . '</head>', $index, 1);
    }
    return $index;
}

function patch_hero_tokens_in_index(string $index, string $tokens): string
{
    $tokens = trim($tokens);
    if ($tokens === '' || !str_contains($index, 'data-podium-hero')) {
        return $index;
    }
    $pattern = '/<div\s([^>]*\bgeen-leeg\b[^>]*data-podium-hero[^>]*)>/is';
    if (!preg_match($pattern, $index, $m, PREG_OFFSET_CAPTURE)) {
        return $index;
    }
    $attrs = $m[1][0];
    $start = (int) $m[0][1];
    $len = strlen($m[0][0]);
    if (preg_match('/\sstyle="([^"]*)"/i', $attrs, $sm)) {
        $merged = merge_style_strings($sm[1], $tokens);
        $attrs = (string) preg_replace('/\sstyle="[^"]*"/i', dev_repl(' style="' . $merged . '"'), $attrs, 1);
    } else {
        $attrs .= ' style="' . $tokens . '"';
    }
    $tag = '<div ' . trim($attrs) . '>';
    return substr_replace($index, $tag, $start, $len);
}

/** Geen CAM-init in app.js als er geen sjabloon/sectie in de pagina staat. */
function prune_cam_inits(array $inits, string $index): array
{
    if (!str_contains($index, 'id="cam-sjabloon"') || !str_contains($index, 'class="sectie')) {
        $inits = array_values(array_filter(
            $inits,
            static fn ($n) => !in_array($n, ['initCamMenuGelaagd', 'initCamMenuLogoOnly', 'initCamMenuGlas'], true),
        ));
    }
    return $inits;
}

function ensure_hero_init(array $inits, string $index): array
{
    if (!str_contains($index, 'data-podium-hero-beelden')) {
        return $inits;
    }
    if (!in_array('initPodiumHero', $inits, true)) {
        array_unshift($inits, 'initPodiumHero');
    } else {
        $inits = array_values(array_unique(array_merge(
            ['initPodiumHero'],
            array_filter($inits, static fn ($n) => $n !== 'initPodiumHero'),
        )));
    }
    return $inits;
}

function strip_backbone_dev(string $inner): string
{
    $start = '<!-- @backbone-dev-start -->';
    $end = '<!-- @backbone-dev-end -->';
    if (str_contains($inner, $start) && str_contains($inner, $end)) {
        $pattern = '/' . preg_quote($start, '/') . '.*?' . preg_quote($end, '/') . '/s';
        $inner = (string) preg_replace($pattern, '', $inner);
    } elseif (str_contains($inner, 'Nieuwe site') && str_contains($inner, 'kop-cel')) {
        $pattern = '/\s*<div class="gridshell gridshell--g01">\s*<header class="cel cel--span kop-cel">[\s\S]*?Nieuwe site[\s\S]*?<\/header>\s*<div class="cel cel--span geen-leeg"[\s\S]*?<\/div>\s*<\/div>/';
        $inner = (string) preg_replace($pattern, '', $inner, 1);
    }
    return trim($inner);
}

/**
 * @param string[] $cssRel
 */
function css_rels_from_index(string $index): array
{
    if (!preg_match('/<!-- @examples-css-start -->(.*)<!-- @examples-css-end -->/s', $index, $m)) {
        return [];
    }
    preg_match_all('/href="(scripts\/[^"?]+\.css)/', $m[1], $mm);
    return $mm[1] ?? [];
}

/** @param string[] $cssRel */
function build_css_block(array $cssRel, string $siteRoot = ''): string
{
    $lines = [];
    $seen = [];
    foreach ($cssRel as $rel) {
        $rel = str_replace('\\', '/', $rel);
        if (!str_starts_with($rel, 'scripts/') || !str_ends_with($rel, '.css')) {
            continue;
        }
        if (isset($seen[$rel])) {
            continue;
        }
        $seen[$rel] = true;
        $ver = '1';
        if ($siteRoot !== '') {
            $full = $siteRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $rel);
            if (is_file($full)) {
                $ver = (string) filemtime($full);
            }
        }
        $lines[] = '    <link rel="stylesheet" href="' . htmlspecialchars($rel, ENT_QUOTES, 'UTF-8') . '?v=' . $ver . '" />';
    }
    return implode("\n", $lines);
}

function inits_from_app(string $app): array
{
    if (!preg_match('/\/\/ @examples-init-start(.*?)\/\/ @examples-init-end/s', $app, $m)) {
        return [];
    }
    preg_match_all('/\b(init[A-Za-z0-9]+)\s*\(/', $m[1], $mm);
    return $mm[1] ?? [];
}

function normalize_cat_preset_slug(string $raw): string
{
    $s = strtolower(trim($raw));
    $s = preg_replace('/\s+/', '-', $s) ?? '';
    $s = preg_replace('/[^a-z0-9_-]/', '', $s) ?? '';
    if (strlen($s) > 32) {
        $s = substr($s, 0, 32);
    }
    if ($s === '' || !preg_match('/^[a-z0-9]/', $s)) {
        return '';
    }
    return $s;
}

function list_cat_presets_scripts(string $methodiekRoot): array
{
    $dir = $methodiekRoot . DIRECTORY_SEPARATOR . 'scripts';
    $presets = [];
    foreach (glob($dir . DIRECTORY_SEPARATOR . 'cat-config.*.json') ?: [] as $path) {
        $base = basename($path);
        if (preg_match('/^cat-config\.([a-z0-9][a-z0-9_-]{0,31})\.json$/i', $base, $m)) {
            $presets[] = strtolower($m[1]);
        }
    }
    $presets = array_values(array_unique($presets));
    sort($presets, SORT_STRING);
    return $presets !== [] ? $presets : ['kristal'];
}

function ensure_cat_markers(string $index): string
{
    $start = '<!-- @examples-cat-start -->';
    $end = '<!-- @examples-cat-end -->';
    if (str_contains($index, $start) && str_contains($index, $end)) {
        return $index;
    }
    $block = "    $start\n    <meta name=\"cat-preset\" content=\"kristal\" />\n    $end\n    ";
    if (str_contains($index, '<!-- @examples-css-start -->')) {
        return str_replace('<!-- @examples-css-start -->', $block . '    <!-- @examples-css-start -->', $index);
    }
    return (string) preg_replace('/<head>/i', "<head>\n$block", $index, 1);
}

function patch_cat_preset_meta(string $index, string $slug): string
{
    $index = ensure_cat_markers($index);
    $start = '<!-- @examples-cat-start -->';
    $end = '<!-- @examples-cat-end -->';
    $inner = "\n    <meta name=\"cat-preset\" content=\"" . htmlspecialchars($slug, ENT_QUOTES, 'UTF-8') . "\" />\n    ";
    return patch_between($index, $start, $end, $inner);
}

/** @return string[] */
function copy_cat_core_bundle(string $methodiekRoot, string $siteRoot): array
{
    $out = [];
    foreach ([
        'scripts/cat.css',
        'scripts/cat-prisma.css',
        'scripts/cat-svg.css',
        'scripts/cat-glyphs.js',
        'scripts/cat-tokens.js',
        'scripts/cat-effect-phase.js',
        'scripts/cat-crystal.js',
        'scripts/cat-merge.js',
        'scripts/cat-config.js',
        'scripts/text-roles.js',
        'scripts/cat-svg.js',
        'scripts/cat-rows.js',
        'scripts/cam-site-boot.js',
        'podium-rows.json',
    ] as $rel) {
        if (copy_bron($methodiekRoot, $siteRoot, $rel)) {
            $out[] = $rel;
        }
    }
    return $out;
}

/** @return string[] */
function copy_cat_preset_bundle(string $methodiekRoot, string $siteRoot, string $slug): array
{
    $out = copy_cat_core_bundle($methodiekRoot, $siteRoot);
    foreach (['.json', '.css', '.js'] as $ext) {
        $rel = "scripts/cat-config.$slug$ext";
        if (copy_bron($methodiekRoot, $siteRoot, $rel) && !in_array($rel, $out, true)) {
            $out[] = $rel;
        }
    }
    return $out;
}

/** @param string[] $css */
function ensure_cat_css_for_preset(array $css, string $slug): array
{
    foreach (['scripts/cat.css', 'scripts/cat-prisma.css', 'scripts/cat-svg.css', "scripts/cat-config.$slug.css"] as $rel) {
        if (!in_array($rel, $css, true)) {
            $css[] = $rel;
        }
    }
    return array_values(array_filter(
        $css,
        static fn ($rel) => !preg_match('/^scripts\/cat-config\.[a-z0-9_-]+\.css$/', $rel)
            || $rel === "scripts/cat-config.$slug.css",
    ));
}

function ensure_cam_assets(array $css, array $inits, string $index, string $catPreset = 'kristal'): array
{
    if (str_contains($index, 'id="cam-sjabloon"')) {
        foreach (['scripts/standaard.css', 'scripts/cam.css', 'scripts/cam-demo.css'] as $rel) {
            if (!in_array($rel, $css, true)) {
                $css[] = $rel;
            }
        }
        $css = ensure_cat_css_for_preset($css, $catPreset);
        if (
            !in_array('initCamMenuGelaagd', $inits, true) &&
            !in_array('initCamMenuGlas', $inits, true) &&
            !in_array('initCamMenuLogoOnly', $inits, true)
        ) {
            $inits[] = 'initCamMenuGelaagd';
        }
    }
    return [$css, $inits];
}

/**
 * @param string[] $initNames
 * @param array $initMap
 */
function build_app_js_blocks(array $initNames, array $initMap): array
{
    $defs = $initMap['inits'] ?? [];
    $byModule = [];
    foreach ($initNames as $name) {
        $d = $defs[$name] ?? null;
        if (!is_array($d) || !empty($d['examplesOnly'])) {
            continue;
        }
        $mod = $d['module'] ?? '';
        if ($mod === '') {
            continue;
        }
        if (!isset($byModule[$mod])) {
            $byModule[$mod] = ['named' => [], 'calls' => []];
        }
        foreach ($d['named'] ?? [] as $n) {
            $byModule[$mod]['named'][$n] = true;
        }
        if (isset($d['extraModules']) && is_array($d['extraModules'])) {
            foreach ($d['extraModules'] as $ex) {
                $em = $ex['module'] ?? '';
                if ($em === '') {
                    continue;
                }
                if (!isset($byModule[$em])) {
                    $byModule[$em] = ['named' => [], 'calls' => []];
                }
                foreach ($ex['named'] ?? [] as $n) {
                    $byModule[$em]['named'][$n] = true;
                }
            }
        }
        $call = $d['call'] ?? '';
        if ($call !== '' && !in_array($call, $byModule[$mod]['calls'], true)) {
            $byModule[$mod]['calls'][] = $call;
        }
    }
    $importLines = [];
    $callLines = [];
    ksort($byModule);
    foreach ($byModule as $mod => $info) {
        $names = array_keys($info['named']);
        sort($names);
        if (!$names) {
            continue;
        }
        $importLines[] = 'import { ' . implode(', ', $names) . ' } from "' . $mod . '";';
        foreach ($info['calls'] as $c) {
            $callLines[] = $c;
        }
    }
    $callLines = array_values(array_unique($callLines));
    if (!$importLines) {
        $importLines[] = 'import { initSpiegel } from "./spiegel.js";';
        $importLines[] = 'import { initPwa } from "./pwa.js";';
        $callLines[] = 'initSpiegel();';
        $callLines[] = 'initPwa();';
    }
    return [implode("\n", $importLines), implode("\n", $callLines)];
}

$method = $_SERVER['REQUEST_METHOD'] ?? '';

if ($method === 'GET') {
    $action = $_GET['action'] ?? 'sites';
    if ($action === 'sites') {
        echo json_encode(['ok' => true, 'sites' => list_sites($websitesRoot)]);
        exit;
    }
    if ($action === 'merk') {
        $siteId = normalize_site_id((string) ($_GET['site'] ?? ''));
        if ($siteId === '') {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Ongeldige site']);
            exit;
        }
        $siteRoot = $websitesRoot . DIRECTORY_SEPARATOR . $siteId;
        $indexPath = site_index_path($siteRoot);
        $index = $indexPath ? (string) file_get_contents($indexPath) : '';
        $slots = read_slots($siteRoot, $index);
        echo json_encode([
            'ok' => true,
            'site' => $siteId,
            'logo' => $slots['logo'],
            'naam' => $slots['naam'],
            'nav' => $slots['nav'],
        ]);
        exit;
    }
    if ($action === 'presets') {
        echo json_encode(['ok' => true, 'presets' => list_cat_presets_scripts($methodiekRoot)]);
        exit;
    }
    if ($action === 'inject') {
        $siteId = normalize_site_id((string) ($_GET['site'] ?? ''));
        if ($siteId === '') {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Ongeldige site']);
            exit;
        }
        $siteRoot = $websitesRoot . DIRECTORY_SEPARATOR . $siteId;
        $indexPath = site_index_path($siteRoot);
        if ($indexPath === null) {
            http_response_code(404);
            echo json_encode(['ok' => false, 'error' => 'Site ontbreekt']);
            exit;
        }
        $index = file_get_contents($indexPath);
        if ($index === false) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'error' => 'index onleesbaar']);
            exit;
        }
        echo json_encode([
            'ok' => true,
            'site' => $siteId,
            'html' => extract_inject_inner($index),
            'hero' => extract_hero_after_inject($index),
        ]);
        exit;
    }
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Onbekende action']);
    exit;
}

if ($method !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'GET of POST vereist']);
    exit;
}

$raw = $GLOBALS['METHODIK_APPLY_BODY'] ?? file_get_contents('php://input');
if ($raw === false || strlen($raw) > 800_000) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Body te groot of onleesbaar']);
    exit;
}

$data = json_decode($raw, true);
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Ongeldige JSON']);
    exit;
}

$siteId = normalize_site_id((string) ($data['site'] ?? ''));
if ($siteId === '') {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Ongeldige sitenaam']);
    exit;
}

$siteRoot = $websitesRoot . DIRECTORY_SEPARATOR . $siteId;
if (!is_dir($siteRoot)) {
    http_response_code(404);
    echo json_encode(['ok' => false, 'error' => "Site ontbreekt: websites/$siteId"]);
    exit;
}

$applyMode = (string) ($data['applyMode'] ?? 'full');

if ($applyMode === 'tekst-opslaan') {
    // Tekst van één element (tekst-id) opslaan: index.php + i18n/*.nl.json. Opmaak blijft.
    $id = trim((string) ($data['id'] ?? ''));
    $tekst = trim(str_replace(["\r\n", "\r"], "\n", (string) ($data['tekst'] ?? '')));
    if ($id === '' || !preg_match('/^[A-Za-z][\w-]*$/', $id)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Geen geldig tekst-id; dit element heeft geen id in index.php.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    if ($tekst === '' || mb_strlen($tekst, 'UTF-8') > 5000) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => $tekst === '' ? 'Lege tekst wordt niet opgeslagen.' : 'Tekst is te lang (max. 5000 tekens).'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $indexPath = site_index_path($siteRoot);
    $index = $indexPath !== null ? file_get_contents($indexPath) : false;
    if ($index === false) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'index.php ontbreekt of is onleesbaar'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $res = tekst_opslaan_in_index($index, $id, $tekst);
    if ($res['error'] !== '') {
        http_response_code(422);
        echo json_encode(['ok' => false, 'error' => $res['error']], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $historie = historie_map($websitesRoot, $siteRoot);
    if (!dev_schrijf($indexPath, $res['html'], $historie)) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'index schrijven mislukt'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    echo json_encode([
        'ok' => true,
        'id' => $id,
        'gezet' => $res['gezet'],
        'i18n' => tekst_opslaan_in_i18n_nl($siteRoot, $id, $tekst, $historie),
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($applyMode === 'rij-glas') {
    // Glas per podiumrij: --glas-dekking / --glas-blur-mil in de style van de rij (index.php).
    $id = trim((string) ($data['id'] ?? ''));
    if ($id === '' || !preg_match('/^[A-Za-z][\w-]*$/', $id)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Geen geldig rij-id.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $getal = static function ($v, float $min, float $max): ?float {
        if ($v === null || $v === '') {
            return null;
        }
        if (!is_numeric($v)) {
            return NAN;
        }
        $f = (float) $v;
        return ($f < $min || $f > $max) ? NAN : $f;
    };
    $dekking = $getal($data['dekking'] ?? null, 0.0, 1.0);
    $blurMil = $getal($data['blurMil'] ?? null, 0.0, 40.0);
    if (($dekking !== null && is_nan($dekking)) || ($blurMil !== null && is_nan($blurMil))) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Dekking moet tussen 0 en 1 liggen, vervaging tussen 0 en 40.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $fmt = static fn (float $v): string => rtrim(rtrim(number_format($v, 3, '.', ''), '0'), '.');
    /** @var array<string, string|null> $tokens  naam => waarde (null = weghalen) */
    $tokens = [
        '--glas-dekking' => $dekking === null ? null : $fmt($dekking),
        '--glas-blur-mil' => $blurMil === null ? null : $fmt($blurMil),
    ];
    // Sluier en rand (fotorij): alleen als de client ze meestuurt, anders blijven ze staan.
    if (array_key_exists('sluier', $data)) {
        $s = is_array($data['sluier']) ? $data['sluier'] : [];
        $hex = static function ($v): ?string {
            if ($v === null || $v === '') {
                return null;
            }
            return is_string($v) && preg_match('/^#[0-9a-f]{6}$/i', $v) ? strtolower($v) : '';
        };
        $vk = $hex($s['veilKleur'] ?? null);
        $rk = $hex($s['randKleur'] ?? null);
        $vd = $getal($s['veilDekking'] ?? null, 0.0, 1.0);
        $rm = $getal($s['randMil'] ?? null, 0.0, 200.0);
        if ($vk === '' || $rk === '' || ($vd !== null && is_nan($vd)) || ($rm !== null && is_nan($rm))) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Sluier/rand: kleur als #rrggbb, dekking 0–1, rand 0–200.'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        $tokens['--rij-veil-kleur'] = $vk;
        $tokens['--rij-veil-dekking'] = $vd === null ? null : $fmt($vd);
        $tokens['--rij-rand-mil'] = $rm === null ? null : $fmt($rm);
        $tokens['--rij-rand-kleur'] = $rk;
    }
    $indexPath = site_index_path($siteRoot);
    $index = $indexPath !== null ? file_get_contents($indexPath) : false;
    if ($index === false) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'index.php ontbreekt of is onleesbaar'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $res = rij_glas_in_index($index, $id, $tokens);
    if ($res['error'] !== '') {
        http_response_code(422);
        echo json_encode(['ok' => false, 'error' => $res['error']], JSON_UNESCAPED_UNICODE);
        exit;
    }
    if ($res['html'] !== $index) {
        $historie = historie_map($websitesRoot, $siteRoot);
        if (!dev_schrijf($indexPath, $res['html'], $historie)) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'error' => 'index schrijven mislukt'], JSON_UNESCAPED_UNICODE);
            exit;
        }
    }
    echo json_encode(['ok' => true, 'id' => $id, 'style' => $res['style']], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($applyMode === 'knop-stijl') {
    // Knopstijl opslaan: @knop-blok in scripts/dataroles.css (+ knop-basis en link in index.php).
    $naam = strtolower(trim((string) ($data['naam'] ?? '')));
    if (!preg_match('/^[a-z][a-z0-9-]{0,30}$/', $naam)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Naam van de knopstijl: kleine letters, cijfers en -, beginnend met een letter.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $stijl = knop_stijl_valideer($data['stijl'] ?? null);
    if (is_string($stijl)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => $stijl], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $cssPath = $siteRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, DATAROLES_REL);
    $cssOud = is_file($cssPath) ? (string) file_get_contents($cssPath) : '';
    $face = knop_font_face($cssOud, $stijl['tekst']['font']);
    if ($stijl['tekst']['font'] !== 'system-ui' && $face === '') {
        http_response_code(422);
        echo json_encode(['ok' => false, 'error' => 'Lettertype "' . $stijl['tekst']['font'] . '" heeft geen @font-face in ' . DATAROLES_REL . '. Zet het eerst over via een data-role.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $blokOud = knop_zoek($cssOud, $naam);
    $keuze = (string) ($data['conflict'] ?? '');
    $handmatig = $blokOud !== null && datarole_hash($blokOud['body']) !== $blokOud['hash'];
    if ($handmatig && !in_array($keuze, ['samenvoegen', 'overschrijven'], true)) {
        http_response_code(409);
        echo json_encode([
            'ok' => false,
            'conflict' => true,
            'naam' => $naam,
            'error' => 'Het blok voor knopstijl "' . $naam . '" in ' . DATAROLES_REL . ' is met de hand gewijzigd.',
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $houdOud = $blokOud !== null && $keuze !== 'overschrijven';
    $blok = knop_blok($naam, knop_body($naam, $stijl, $face, $houdOud ? $blokOud['body'] : null));
    if ($blokOud !== null) {
        $cssNieuw = substr($cssOud, 0, $blokOud['start']) . $blok . substr($cssOud, $blokOud['start'] + $blokOud['len']);
    } else {
        $kop = $cssOud === ''
            ? "/* dataroles.css — opmaak per data-role en per knopstijl (illustrator). Met de hand bewerken mag:\n   de illustrator herkent wijzigingen en vraagt dan samenvoegen of overschrijven. */\n"
            : rtrim($cssOud) . "\n";
        $cssNieuw = $kop . "\n" . $blok . "\n";
    }
    $cssNieuw = knop_zorg_voor_basis(datarole_zorg_voor_basis($cssNieuw));
    $historie = historie_map($websitesRoot, $siteRoot);
    if ($cssNieuw !== $cssOud && !dev_schrijf($cssPath, $cssNieuw, $historie)) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => DATAROLES_REL . ' schrijven mislukt'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    // Link (en ?v=) in index.php, zodat de browser de nieuwe stijl laadt.
    $indexPath = site_index_path($siteRoot);
    $index = $indexPath !== null ? file_get_contents($indexPath) : false;
    if ($index !== false) {
        $html = datarole_zorg_voor_link($index);
        if ($html !== $index && !dev_schrijf($indexPath, $html, $historie)) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'error' => 'index schrijven mislukt'], JSON_UNESCAPED_UNICODE);
            exit;
        }
    }
    echo json_encode(['ok' => true, 'naam' => $naam, 'css' => $blok], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($applyMode === 'knop-toewijzen') {
    // Knopstijl van één knop zetten: data-knop op de <a>/<button> rond de tekst met dit id.
    $id = trim((string) ($data['id'] ?? ''));
    $naam = strtolower(trim((string) ($data['naam'] ?? '')));
    if (!preg_match('/^[A-Za-z][\w-]*$/', $id) || !preg_match('/^[a-z][a-z0-9-]{0,30}$/', $naam)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Geen geldig tekst-id of stijlnaam.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $indexPath = site_index_path($siteRoot);
    $index = $indexPath !== null ? file_get_contents($indexPath) : false;
    if ($index === false) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'index.php ontbreekt of is onleesbaar'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $res = knop_toewijzen_in_index($index, $id, $naam);
    if ($res['error'] !== '') {
        http_response_code(422);
        echo json_encode(['ok' => false, 'error' => $res['error']], JSON_UNESCAPED_UNICODE);
        exit;
    }
    if ($res['html'] !== $index && !dev_schrijf($indexPath, $res['html'], historie_map($websitesRoot, $siteRoot))) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'index schrijven mislukt'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    echo json_encode(['ok' => true, 'id' => $id, 'naam' => $naam], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($applyMode === 'font-role-patch') {
    $role = trim((string) ($data['role'] ?? ''));
    if ($role === '' || !preg_match('/^[a-z0-9][a-z0-9_-]*$/i', $role)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Ongeldige data-role']);
        exit;
    }
    $tekst = (string) ($data['tekst'] ?? '');
    $innerHtml = (string) ($data['innerHtml'] ?? '');
    $onderdeelRaw = $data['onderdeel'] ?? null;
    $onderdeel = null;
    if (is_array($onderdeelRaw)) {
        $kind = trim((string) ($onderdeelRaw['kind'] ?? ''));
        $id = trim((string) ($onderdeelRaw['id'] ?? ''));
        if ($kind !== '') {
            $onderdeel = ['kind' => $kind, 'id' => $id];
        }
    }
    $indexPath = site_index_path($siteRoot);
    if ($indexPath === null) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'index.php of index.html ontbreekt in site']);
        exit;
    }
    $index = file_get_contents($indexPath);
    if ($index === false) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => basename($indexPath) . ' onleesbaar']);
        exit;
    }
    // ---- dataroles.css: blok voor deze rol voorbereiden (vóór iets te schrijven) ----
    $roleKey = strtolower($role);
    [$payloadStyle, $payloadFace] = font_role_payload_stijl($innerHtml);
    // Fontlicenties: een site laadt alleen fonts uit zijn eigen multimedia/fonts/ (daar staan
    // alleen fonts met een weblicentie, zie LICENTIE.txt). Proef-fonts zonder weblicentie weigeren.
    if (preg_match_all('/url\(\s*["\']?([^"\')]+)["\']?\s*\)/i', $payloadFace, $fm)) {
        foreach ($fm[1] as $u) {
            $naam = rawurldecode(basename(rawurldecode((string) parse_url($u, PHP_URL_PATH))));
            $pad = $siteRoot . DIRECTORY_SEPARATOR . 'multimedia' . DIRECTORY_SEPARATOR . 'fonts' . DIRECTORY_SEPARATOR . $naam;
            if ($naam === '' || !is_file($pad)) {
                http_response_code(422);
                echo json_encode([
                    'ok' => false,
                    'error' => 'Lettertype "' . $naam . '" staat niet in multimedia/fonts van ' . $siteId
                        . '. Fonts zonder weblicentie kun je alleen proberen; koop eerst een licentie voor webgebruik en zet het bestand dan in websites/'
                        . $siteId . '/multimedia/fonts/ (en in LICENTIE.txt).',
                ], JSON_UNESCAPED_UNICODE);
                exit;
            }
        }
    }
    $decls = font_role_decl_map($payloadStyle);
    $cssPath = $siteRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, DATAROLES_REL);
    $cssOud = is_file($cssPath) ? (string) file_get_contents($cssPath) : '';
    $blokOud = datarole_zoek($cssOud, $roleKey);
    if ($decls !== []) {
        $decls = datarole_volledig($decls, $blokOud !== null ? datarole_decls_uit_regel($blokOud['body'], $roleKey) : []);
    }
    $keuze = (string) ($data['conflict'] ?? '');
    $handmatig = $blokOud !== null && datarole_hash($blokOud['body']) !== $blokOud['hash'];
    if ($handmatig && !in_array($keuze, ['samenvoegen', 'overschrijven'], true)) {
        http_response_code(409);
        echo json_encode([
            'ok' => false,
            'conflict' => true,
            'role' => $roleKey,
            'error' => 'Het blok voor data-role "' . $roleKey . '" in ' . DATAROLES_REL . ' is met de hand gewijzigd.',
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $cssNieuw = $cssOud;
    if ($decls !== [] || $payloadFace !== '') {
        $face = $payloadFace !== '' ? font_role_face_vanuit_scripts($payloadFace) : '';
        $houdOud = $blokOud !== null && $keuze !== 'overschrijven';
        $body = datarole_body($roleKey, $decls, $face, $houdOud ? $blokOud['body'] : null, $handmatig && $keuze === 'samenvoegen');
        $blok = datarole_blok($roleKey, $body);
        if ($blokOud !== null) {
            $cssNieuw = substr($cssOud, 0, $blokOud['start']) . $blok . substr($cssOud, $blokOud['start'] + $blokOud['len']);
        } else {
            $kop = $cssOud === ''
                ? "/* dataroles.css — opmaak per data-role (illustrator). Met de hand bewerken mag:\n   de illustrator herkent wijzigingen en vraagt dan samenvoegen of overschrijven. */\n"
                : rtrim($cssOud) . "\n";
            $cssNieuw = $kop . "\n" . $blok . "\n";
        }
        $cssNieuw = datarole_zorg_voor_basis($cssNieuw);
    }

    $result = patch_font_role_in_index($index, $role, $tekst, $innerHtml, $onderdeel);
    if ($result['error'] === '' && (int) $result['patched'] > 0 && $cssNieuw !== $cssOud) {
        if (!dev_schrijf($cssPath, $cssNieuw, historie_map($websitesRoot, $siteRoot))) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'error' => DATAROLES_REL . ' schrijven mislukt']);
            exit;
        }
        $result['html'] = datarole_zorg_voor_link($result['html']);
    }
    if ($result['error'] !== '') {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => $result['error']]);
        exit;
    }
    // SVG/glyph-overzet: cat-text.css (glyph/sier/crystal stijlen) mee ▸ site,
    // plus de SVG-filter defs (cat-svg-defs) die de overgezette <svg> nodig heeft
    // (cat-svg-float, cat-svg-lift-blur, cat-svg-spark-soft, cat-svg-glint, …).
    if (trim($innerHtml) !== '' && font_role_inner_is_markup($innerHtml)) {
        $catTextSrc = ($backboneRoot !== false)
            ? $backboneRoot . DIRECTORY_SEPARATOR . 'scripts' . DIRECTORY_SEPARATOR . 'cat-text.css'
            : false;
        if ($catTextSrc !== false && is_file($catTextSrc)) {
            copy_bron($backboneRoot, $siteRoot, 'scripts/cat-text.css');
        }
        // cat-svg.js + cat-svg.css mee ▸ site (runtime injecteert bij SVG-modus de defs).
        copy_bron($methodiekRoot, $siteRoot, 'scripts/cat-svg.js');
        copy_bron($methodiekRoot, $siteRoot, 'scripts/cat-svg.css');
        if (!str_contains($result['html'], 'scripts/cat-svg.css') && !str_contains($index, 'scripts/cat-svg.css')) {
            $svgCssLink = '    <link rel="stylesheet" href="scripts/cat-svg.css?v=1" />' . "\n";
            if (str_contains($result['html'], '<!-- @examples-css-end -->')) {
                $result['html'] = str_replace(
                    '<!-- @examples-css-end -->',
                    $svgCssLink . '<!-- @examples-css-end -->',
                    $result['html']
                );
            } elseif (preg_match('/<\/head>/i', $result['html'])) {
                $result['html'] = (string) preg_replace('/<\/head>/i', $svgCssLink . '</head>', $result['html'], 1);
            }
        }
        if (!str_contains($index, 'scripts/cat-text.css')) {
            $link = '    <link rel="stylesheet" href="scripts/cat-text.css?v=1" />' . "\n";
            if (str_contains($result['html'], '<!-- @examples-css-end -->')) {
                $result['html'] = str_replace(
                    '<!-- @examples-css-end -->',
                    $link . '<!-- @examples-css-end -->',
                    $result['html']
                );
            } elseif (preg_match('/<\/head>/i', $result['html'])) {
                $result['html'] = (string) preg_replace('/<\/head>/i', $link . '</head>', $result['html'], 1);
            }
        }
        // SVG-filter defs uit de illustrator als verborgen <div id="cat-svg-defs"> in <body>.
        if (strpos($result['html'], 'id="cat-svg-defs"') === false && strpos($result['html'], "id='cat-svg-defs'") === false) {
            $filtersSvg = $methodiekRoot . DIRECTORY_SEPARATOR . 'scripts' . DIRECTORY_SEPARATOR . 'cat-svg-filters.svg';
            if (is_file($filtersSvg)) {
                $defsRaw = (string) file_get_contents($filtersSvg);
                // Alleen de binnenste <defs>…</defs> houden, gewikkeld in een verborgen div.
                if (preg_match('/<defs>([\s\S]*?)<\/defs>/i', $defsRaw, $dm)) {
                    $defsHost = '<div id="cat-svg-defs" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none"><svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>' . $dm[1] . '</defs></svg></div>';
                    if (preg_match('/<body\b[^>]*>/i', $result['html'], $bm)) {
                        $result['html'] = (string) preg_replace('/<body\b[^>]*>/i', '$0' . "\n" . $defsHost, $result['html'], 1);
                    }
                }
            }
        }
    }
    if (!dev_schrijf($indexPath, $result['html'], historie_map($websitesRoot, $siteRoot))) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'index schrijven mislukt']);
        exit;
    }
    echo json_encode([
        'ok' => true,
        'bijgewerkt' => bijgewerkte_bestanden(),
        'patched' => $result['patched'],
        'index' => basename($indexPath),
        'scoped' => $onderdeel !== null,
    ]);
    exit;
}

$catPreset = normalize_cat_preset_slug((string) ($data['catPreset'] ?? ''));
if ($catPreset === '') {
    $catPreset = 'kristal';
}

if ($applyMode === 'cat-only') {
    $siteRoot = $websitesRoot . DIRECTORY_SEPARATOR . $siteId;
    if (!is_dir($siteRoot)) {
        http_response_code(404);
        echo json_encode(['ok' => false, 'error' => "Site ontbreekt: websites/$siteId"]);
        exit;
    }
    $indexPath = site_index_path($siteRoot);
    if ($indexPath === null) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'index ontbreekt']);
        exit;
    }
    $index = file_get_contents($indexPath);
    if ($index === false) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'index onleesbaar']);
        exit;
    }
    $jsonPath = $methodiekRoot . DIRECTORY_SEPARATOR . 'scripts' . DIRECTORY_SEPARATOR . "cat-config.$catPreset.json";
    if (!is_file($jsonPath)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => "Preset ontbreekt: scripts/cat-config.$catPreset.json — eerst Sync in font generator"]);
        exit;
    }
    $copied = copy_cat_preset_bundle($methodiekRoot, $siteRoot, $catPreset);
    rewrite_missing_site_fotos($siteRoot, "scripts/cat-config.$catPreset.json");
    rewrite_missing_site_fotos($siteRoot, 'podium-rows.json');
    if (str_contains($index, 'id="cam-sjabloon"')) {
        foreach (['scripts/cam.css', 'scripts/cam-demo.css', 'scripts/cam.js'] as $rel) {
            if (copy_bron($methodiekRoot, $siteRoot, $rel) && !in_array($rel, $copied, true)) {
                $copied[] = $rel;
            }
        }
    }
    echo json_encode([
        'ok' => true,
        'site' => $siteId,
        'catPreset' => $catPreset,
        'copied' => $copied,
        'bijgewerkt' => bijgewerkte_bestanden(),
        'indexUntouched' => true,
        'open' => "../websites/$siteId/" . basename($indexPath),
    ]);
    exit;
}

$html = (string) ($data['html'] ?? '');
if (trim($html) === '') {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Geen HTML om te plaatsen']);
    exit;
}

// injectMode 'replace' ("Vervang blok") vervallen: er is één invoegpunt, altijd toevoegen.
// inRij (bv. "PR2"): snippet als laatste kind ín die rij (vrij geplaatst), geen invoegpunt nodig.
$inRij = trim((string) ($data['inRij'] ?? ''));
if ($inRij !== '' && !preg_match('/^[A-Za-z][\w-]{0,63}$/', $inRij)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Ongeldige rij-id.'], JSON_UNESCAPED_UNICODE);
    exit;
}

$paths = $data['paths'] ?? [];
if (!is_array($paths)) {
    $paths = [];
}

$css = $data['css'] ?? [];
if (!is_array($css)) {
    $css = [];
}

$inits = $data['inits'] ?? [];
if (!is_array($inits)) {
    $inits = [];
}

$initMap = $data['initMap'] ?? [];
if (!is_array($initMap)) {
    $initMap = [];
}

$copied = [];
$missed = [];
foreach ($paths as $p) {
    if (!is_string($p)) {
        continue;
    }
    if (copy_bron($methodiekRoot, $siteRoot, $p)) {
        $copied[] = $p;
    } else {
        $missed[] = $p;
    }
}

$pwaSync = sync_pwa_baseline($methodiekRoot, $siteRoot);
foreach ($pwaSync['copied'] as $p) {
    if (!in_array($p, $copied, true)) {
        $copied[] = $p;
    }
}
foreach ($pwaSync['missed'] as $p) {
    if (!in_array($p, $missed, true)) {
        $missed[] = $p;
    }
}

$indexPath = site_index_path($siteRoot);
if ($indexPath === null) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'index.php of index.html ontbreekt in site']);
    exit;
}
$indexFile = basename($indexPath);

$index = file_get_contents($indexPath);
if ($index === false) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => "$indexFile onleesbaar"]);
    exit;
}
$indexOrigineel = $index;

$startInj = '<!-- @examples-inject-start -->';
$endInj = '<!-- @examples-inject-end -->';
// Oud markerpaar wordt herkend en omgezet naar één invoegpunt.
if (!str_contains($index, INJECT_HIER) && str_contains($index, $startInj) && str_contains($index, $endInj)) {
    $index = migreer_inject_markers($index);
}
$aantalHier = substr_count($index, INJECT_HIER);
if ($inRij === '' && $aantalHier !== 1) {
    http_response_code(400);
    echo json_encode([
        'ok' => false,
        'error' => $aantalHier === 0
            ? "$indexFile mist het invoegpunt. Zet de regel " . INJECT_HIER . " op de plek waar het blok moet komen."
            : "$indexFile bevat $aantalHier keer " . INJECT_HIER . ". Laat er één staan.",
    ]);
    exit;
}

$merkIn = is_array($data['merk'] ?? null) ? $data['merk'] : [];
$slots = read_slots($siteRoot, $index);
if ($merkIn) {
    $slots['logo'] = (string) ($merkIn['logo'] ?? $slots['logo']);
    $slots['naam'] = (string) ($merkIn['naam'] ?? $slots['naam']);
    $slots['nav'] = (string) ($merkIn['nav'] ?? $slots['nav']);
}
$logoNorm = merk_logo_op_site($siteRoot, $slots['logo']);
if ($logoNorm) {
    $slots['logo'] = $logoNorm;
} elseif ($slots['logo'] === '') {
    $slots['logo'] = find_site_logo($siteRoot);
}
$naamPlain = slot_plain($slots['naam']);
if ($slots['naam'] === '' || strcasecmp($naamPlain, 'Atelier Roos') === 0) {
    if (slot_soort($slots['naam']) !== 'html') {
        $slots['naam'] = site_naam_from_index($index);
    }
}
write_slots($siteRoot, $slots);

$heroPaneelKeep = extract_hero_paneel($index);

$incoming = trim($html);
if (str_contains($incoming, 'id="cam-sjabloon"')) {
    // CAM-menu: één sjabloon + hero-kop per pagina — bestaande vervangen, nieuwe onder het invoegpunt.
    $incoming = sanitize_cam_inject($incoming, $slots, $heroPaneelKeep);
    $index = (string) preg_replace('/[ \t]*<template\s+id="cam-sjabloon">[\s\S]*?<\/template>[ \t]*\R?/i', '', $index, 1);
    $index = (string) preg_replace('/[ \t]*<section\b[^>]*sectie--hero-kop[\s\S]*?<\/section>[ \t]*\R?/i', '', $index, 1);
} else {
    if (str_contains($incoming, 'menubalk--1')) {
        $incoming = apply_slots_to_menubalk($incoming, $slots);
    }
    if ($inRij === '' && str_contains($index, 'id="cam-sjabloon"')) {
        // CAM: elke podiumrij is een .sectie; nummering over de hele pagina.
        $incoming = wrap_loose_rows_as_secties($incoming, max_sectie_n($index) + 1);
    }
}
$rijRelatief = false;
if ($inRij !== '') {
    $inj = inject_in_rij($index, $inRij, $incoming);
    if ($inj['error'] !== '') {
        http_response_code(422);
        echo json_encode(['ok' => false, 'error' => $inj['error']], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $index = $inj['html'];
    $rijRelatief = $inj['relatief'];
} else {
    $index = inject_na_marker($index, $incoming);
}

if (str_contains($index, 'id="cam-sjabloon"')) {
    $camInner = extract_inject_inner($index);
    $camWrapped = ensure_cam_row_secties($camInner);
    if ($camWrapped !== '' && $camWrapped !== $camInner) {
        $index = patch_between($index, $startInj, $endInj, $camWrapped);
    }
}

$index = apply_slots_to_index($index, $slots);

[$slotCss, $slotCopy] = slot_assets_needed($index, $methodiekRoot);
foreach ($slotCopy as $rel) {
    if (copy_bron($methodiekRoot, $siteRoot, $rel) && !in_array($rel, $copied, true) && str_starts_with($rel, 'scripts/')) {
        $copied[] = $rel;
    }
}
foreach ($slotCss as $rel) {
    if (!in_array($rel, $css, true)) {
        $css[] = $rel;
    }
}

$index = ensure_css_markers($index);
$index = (string) preg_replace(
    // Possessief (++): de oude vorm liep vast (backtrack-limiet) → preg_replace gaf null → lege index.php.
    '/(?:[ \t]*<link rel="stylesheet"[^>]*>\s*)++(?=[ \t]*<!-- @examples-css-start -->)/i',
    '',
    $index,
);

copy_bron($methodiekRoot, $siteRoot, 'scripts/hero.js');
copy_bron($methodiekRoot, $siteRoot, 'scripts/standaard.css');

// cat-text.css (glyph/sier/crystal stijlen voor SVG-tekst overzet) altijd meekopiëren uit backbone.
if ($backboneRoot !== false && is_file($backboneRoot . DIRECTORY_SEPARATOR . 'scripts' . DIRECTORY_SEPARATOR . 'cat-text.css')) {
    copy_bron($backboneRoot, $siteRoot, 'scripts/cat-text.css');
    if (!in_array('scripts/cat-text.css', $css, true)) {
        $css[] = 'scripts/cat-text.css';
    }
}

$css = array_values(array_unique(array_merge(css_rels_from_index($index), $css)));
$applyCat = !empty($data['applyCat']);
if ($applyCat) {
    $jsonPath = $methodiekRoot . DIRECTORY_SEPARATOR . 'scripts' . DIRECTORY_SEPARATOR . "cat-config.$catPreset.json";
    if (!is_file($jsonPath)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => "Preset ontbreekt: scripts/cat-config.$catPreset.json — Sync in font generator"]);
        exit;
    }
    $index = patch_cat_preset_meta($index, $catPreset);
    foreach (copy_cat_preset_bundle($methodiekRoot, $siteRoot, $catPreset) as $rel) {
        if (!in_array($rel, $copied, true)) {
            $copied[] = $rel;
        }
    }
}
[$css, $inits] = ensure_cam_assets($css, $inits, $index, $catPreset);
if (str_contains($index, 'id="cam-sjabloon"')) {
    foreach ([
        'scripts/cam.css',
        'scripts/cam-demo.css',
        'scripts/cam.js',
        'scripts/cam-site-boot.js',
        'scripts/cat-config.js',
        'scripts/text-roles.js',
        'scripts/cat-svg.js',
        'scripts/cat-rows.js',
        'scripts/cat-tokens.js',
        'scripts/cat-merge.js',
        'scripts/cat-config.kristal.js',
        'scripts/cat-config.kristal.json',
        'scripts/cat-config.kristal.css',
        'podium-rows.json',
    ] as $rel) {
        copy_bron($methodiekRoot, $siteRoot, $rel);
    }
}
// Na alle copies: ontbrekende methodiek-foto's → bestaande site-paden.
rewrite_missing_site_fotos($siteRoot, "scripts/cat-config.$catPreset.json");
rewrite_missing_site_fotos($siteRoot, 'podium-rows.json');

$startCss = '<!-- @examples-css-start -->';
$endCss = '<!-- @examples-css-end -->';
if (str_contains($index, $startCss) && str_contains($index, $endCss)) {
    $index = patch_between($index, $startCss, $endCss, build_css_block($css, $siteRoot));
}

$heroTokens = trim((string) ($data['heroTokens'] ?? ''));
if ($heroTokens !== '') {
    $index = patch_hero_tokens_in_index($index, $heroTokens);
}

// CAM #s1 is transparant: zonder data-podium-hero erna blijft lichte tekst op leeg/wit.
$index = ensure_podium_hero($index, $siteRoot, $heroTokens);

$index = ensure_pwa_head($index);

$writeSiteFile = static function (string $path, string $data) use ($siteId, $websitesRoot, $siteRoot): ?string {
    $historie = historie_map($websitesRoot, $siteRoot);
    if (dev_schrijf($path, $data, $historie)) {
        return null;
    }
    $dir = dirname($path);
    if (is_dir($dir)) {
        @chmod($dir, 0775);
    }
    @chmod($path, is_file($path) ? 0664 : 0666);
    if (dev_schrijf($path, $data, $historie)) {
        return null;
    }
    $base = basename($path);
    $who = function_exists('posix_geteuid') ? (posix_getpwuid(posix_geteuid())['name'] ?? 'php') : 'php';
    return "Kon $base niet schrijven (PHP draait als $who). chmod -R a+rwX websites/$siteId — of start php -S localhost:8080 in WebDesign/ en open http://localhost:8080/illustrator/illustrator.html";
};

// Vangnet: nooit een lege of afgekapte index schrijven (bv. na een mislukte regex).
if (trim($index) === '' || (stripos($indexOrigineel, '</html>') !== false && stripos($index, '</html>') === false)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => "Interne fout: $indexFile zou leeg of afgekapt worden. Er is niets geschreven."]);
    exit;
}
$writeErr = $writeSiteFile($indexPath, $index);
if ($writeErr !== null) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => $writeErr]);
    exit;
}

$appPath = $siteRoot . DIRECTORY_SEPARATOR . 'scripts' . DIRECTORY_SEPARATOR . 'app.js';
if (!is_file($appPath)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'scripts/app.js ontbreekt']);
    exit;
}

$app = file_get_contents($appPath);
if ($app === false) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'app.js onleesbaar']);
    exit;
}

$inits = array_values(array_unique(array_merge(inits_from_app($app), $inits)));
[$cssIgnored, $inits] = ensure_cam_assets($css, $inits, $index, $catPreset);
$inits = ensure_hero_init($inits, $index);
$inits = prune_cam_inits($inits, $index);
[$importBlock, $initBlock] = build_app_js_blocks($inits, $initMap);
$startImp = '// @examples-imports-start';
$endImp = '// @examples-imports-end';
$startInit = '// @examples-init-start';
$endInit = '// @examples-init-end';

if (str_contains($app, $startImp) && str_contains($app, $endImp)) {
    $app = patch_between($app, $startImp, $endImp, $importBlock);
} else {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'app.js mist @examples-imports markers']);
    exit;
}

if (str_contains($app, $startInit) && str_contains($app, $endInit)) {
    $app = patch_between($app, $startInit, $endInit, $initBlock);
} else {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'app.js mist @examples-init markers']);
    exit;
}

$writeErr = $writeSiteFile($appPath, $app);
if ($writeErr !== null) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => $writeErr]);
    exit;
}

echo json_encode([
    'ok' => true,
    'bijgewerkt' => bijgewerkte_bestanden(),
    'site' => $siteId,
    'catPreset' => $applyCat ? $catPreset : null,
    'copied' => $copied,
    'missed' => $missed,
    'inits' => $inits,
    'inRij' => $inRij !== '' ? $inRij : null,
    'rijRelatief' => $rijRelatief,
    'open' => "../websites/$siteId/$indexFile",
]);
<?php
declare(strict_types=1);

/**
 * Illustrator — inline-stijl van elementen in één podiumrij bijwerken.
 *
 * POST {
 *   site, rij (bv. "PR2"), hash (sha1 van de index zoals de preview hem las),
 *   wijzigingen: [{ n, tag, decls: { "<css-eigenschap>": waarde|null } }]
 * }
 * n/tag komen uit data-ill-pad van illustrator-row-preview.php?annotate=1.
 *
 * Veiligheid: de client stuurt alleen getallen, kleuren en vaste sleutelwoorden;
 * de server bouwt zelf de CSS-tekst (geen vrije CSS → geen injectie). Alleen de
 * openingstag van het element verandert; de rest van het bestand blijft gelijk.
 * Schrijven: hash-check (409 bij tussentijdse wijziging), dan dev_schrijf():
 * back-up in <WebDesign>/.historie/<site>/ (buiten de webroot) + atomair.
 *
 * Antwoord: { ok, hash, gewijzigd, backup }
 */

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

require_once __DIR__ . '/scripts/dev-veilig.php';
// Alleen deze computer via localhost, same-origin, JSON (zie dev-veilig.php).
dev_guard();
dev_json_fouten();
require_once __DIR__ . '/scripts/illustrator-bron-scan.php';

function ill_fout(int $code, string $msg, array $extra = []): never
{
    http_response_code($code);
    echo json_encode(['ok' => false, 'error' => $msg] + $extra, JSON_UNESCAPED_UNICODE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    ill_fout(405, 'Alleen POST');
}

$data = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($data)) {
    ill_fout(400, 'Ongeldige JSON.');
}

$siteId = trim((string) ($data['site'] ?? ''));
$rijId = trim((string) ($data['rij'] ?? ''));
$hash = (string) ($data['hash'] ?? '');
$wijzigingen = $data['wijzigingen'] ?? null;

if (!preg_match('/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/', $siteId)) {
    ill_fout(400, 'Ongeldige site.');
}
if (!preg_match('/^[a-zA-Z][\w-]{0,63}$/', $rijId)) {
    ill_fout(400, 'Ongeldige rij-id.');
}
if (!preg_match('/^[0-9a-f]{40}$/', $hash)) {
    ill_fout(400, 'Hash ontbreekt — laad de preview opnieuw.');
}
if (!is_array($wijzigingen) || $wijzigingen === [] || count($wijzigingen) > 200) {
    ill_fout(400, 'Geen (of te veel) wijzigingen.');
}

$websitesRoot = realpath(__DIR__ . DIRECTORY_SEPARATOR . '..' . DIRECTORY_SEPARATOR . 'websites');
$siteRoot = $websitesRoot !== false ? realpath($websitesRoot . DIRECTORY_SEPARATOR . $siteId) : false;
if (
    $websitesRoot === false || $siteRoot === false
    || !str_starts_with($siteRoot, $websitesRoot . DIRECTORY_SEPARATOR) || !is_dir($siteRoot)
) {
    ill_fout(404, "Site ontbreekt: $siteId");
}
$indexPath = null;
foreach (['index.php', 'index.html'] as $naam) {
    if (is_file($siteRoot . DIRECTORY_SEPARATOR . $naam)) {
        $indexPath = $siteRoot . DIRECTORY_SEPARATOR . $naam;
        break;
    }
}
if ($indexPath === null) {
    ill_fout(404, 'index ontbreekt');
}

/* Zelfde historie-map als examples-apply.php: <WebDesign>/.historie/<site>/
 * (buiten de webroot, dus nooit mee-gedeployed). */
$root = realpath($websitesRoot . DIRECTORY_SEPARATOR . '..') ?: dirname($websitesRoot);
$historieMap = $root . DIRECTORY_SEPARATOR . '.historie' . DIRECTORY_SEPARATOR . basename($siteRoot);
if (!is_dir($historieMap)) {
    @mkdir($historieMap, 0775, true);
}

/* Exclusief slot op een apart lock-bestand: twee gelijktijdige opslagen worden
 * na elkaar afgehandeld; de tweede faalt dan netjes op de hash-check. */
$lock = @fopen($historieMap . DIRECTORY_SEPARATOR . '.illustrator.lock', 'c');
if ($lock === false || !flock($lock, LOCK_EX)) {
    ill_fout(500, 'Kon de site niet vergrendelen.');
}

$src = file_get_contents($indexPath);
if ($src === false) {
    ill_fout(500, 'index onleesbaar');
}
if (!hash_equals(sha1($src), $hash)) {
    ill_fout(409, 'De index is intussen gewijzigd — de preview wordt opnieuw geladen.', ['conflict' => true]);
}

$els = ill_scan_elementen($src);
$rij = ill_scan_rij($src, $els, $rijId);
if ($rij === null) {
    ill_fout(404, "Rij $rijId niet gevonden.");
}

/** @var array<int, array{start:int,end:int,tag:string}> $vervang offset → nieuwe openingstag */
$vervang = [];
foreach ($wijzigingen as $w) {
    if (!is_array($w)) {
        ill_fout(400, 'Ongeldige wijziging.');
    }
    $n = $w['n'] ?? null;
    if (!is_int($n) || $n < 0 || $n >= count($rij['leden'])) {
        ill_fout(400, 'Element buiten de rij.');
    }
    $el = $els[$rij['leden'][$n]];
    if (strtolower((string) ($w['tag'] ?? '')) !== $el['tag']) {
        ill_fout(409, 'Element komt niet overeen — de preview wordt opnieuw geladen.', ['conflict' => true]);
    }
    $decls = $w['decls'] ?? null;
    if (!is_array($decls) || $decls === []) {
        continue;
    }
    $css = [];
    foreach ($decls as $prop => $waarde) {
        $prop = (string) $prop;
        $res = ill_css_waarde($prop, $waarde);
        if ($res === false) {
            ill_fout(400, "Waarde voor «{$prop}» niet toegestaan.");
        }
        $css[$prop] = $res; // null = verwijderen
    }
    $open = $vervang[$el['start']]['open'] ?? substr($src, $el['start'], $el['end'] - $el['start']);
    $style = ill_style_samenvoegen((string) ill_attr_lees($open, 'style'), $css);
    $vervang[$el['start']] = [
        'end' => $el['end'],
        'open' => ill_tag_zet_attr($open, 'style', $style === '' ? null : $style),
    ];
}

if ($vervang === []) {
    echo json_encode(['ok' => true, 'hash' => $hash, 'gewijzigd' => 0]);
    exit;
}

krsort($vervang);
$nieuw = $src;
foreach ($vervang as $start => $v) {
    $nieuw = substr_replace($nieuw, $v['open'], $start, $v['end'] - $start);
}

if (!dev_schrijf($indexPath, $nieuw, $historieMap)) {
    ill_fout(500, basename($indexPath) . ' schrijven mislukt (back-up of schrijfrechten?)');
}
flock($lock, LOCK_UN);

echo json_encode([
    'ok' => true,
    'hash' => sha1($nieuw),
    'gewijzigd' => count($vervang),
    'backup' => '.historie/' . basename($siteRoot) . '/',
], JSON_UNESCAPED_UNICODE);

/* ------------------------------------------------------------------ */

/** Getal binnen grenzen, afgerond op 2 decimalen; anders null. */
function ill_getal(mixed $v, float $min, float $max): ?string
{
    if (!is_int($v) && !is_float($v)) {
        return null;
    }
    if (!is_finite((float) $v) || $v < $min || $v > $max) {
        return null;
    }
    $s = rtrim(rtrim(number_format((float) $v, 2, '.', ''), '0'), '.');
    return $s === '-0' ? '0' : $s;
}

/**
 * CSS-tekst voor één eigenschap uit een veilige client-waarde.
 * @return string|null|false  string = waarde, null = verwijderen, false = geweigerd
 */
function ill_css_waarde(string $prop, mixed $v): string|null|false
{
    if ($v === null) {
        return ill_css_eigenschap_bekend($prop) ? null : false;
    }
    // Maten in mil van de podiumbreedte → calc(var(--xw) * N)
    $maten = [
        'width', 'height', 'min-height', 'max-width',
        'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
        'margin-top', 'margin-bottom', 'top', 'left',
        'border-radius', 'border-width', 'gap', 'column-gap', 'row-gap',
    ];
    if (in_array($prop, $maten, true)) {
        if ($v === 'auto' && in_array($prop, ['width', 'height'], true)) {
            return 'auto';
        }
        if ($v === '100%' && $prop === 'max-width') {
            return '100%';
        }
        $n = ill_getal($v, -4000, 4000);
        if ($n === null) {
            return false;
        }
        return $n === '0' ? '0' : "calc(var(--xw) * $n)";
    }
    $enums = [
        'text-align' => ['left', 'center', 'right', 'justify'],
        'align-self' => ['auto', 'flex-start', 'center', 'flex-end', 'stretch'],
        'justify-self' => ['auto', 'start', 'center', 'end', 'stretch'],
        'margin-inline' => ['auto', '0 auto', 'auto 0', '0'],
        'justify-content' => ['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'start', 'end'],
        'align-items' => ['flex-start', 'center', 'flex-end', 'stretch', 'start', 'end'],
        'align-content' => ['flex-start', 'center', 'flex-end', 'start', 'end', 'space-between'],
        'position' => ['static', 'relative', 'absolute'],
        'border-style' => ['none', 'solid', 'dashed', 'dotted'],
    ];
    if (isset($enums[$prop])) {
        return is_string($v) && in_array($v, $enums[$prop], true) ? $v : false;
    }
    if ($prop === 'background-color' || $prop === 'border-color') {
        if (!is_array($v) || !is_string($v['hex'] ?? null) || !preg_match('/^#[0-9a-f]{6}$/i', $v['hex'])) {
            return false;
        }
        $a = ill_getal($v['alpha'] ?? 1, 0, 1);
        if ($a === null) {
            return false;
        }
        $hex = strtolower($v['hex']);
        if ($a === '1') {
            return $hex;
        }
        [$r, $g, $b] = sscanf($hex, '#%02x%02x%02x');
        return "rgb($r $g $b / $a)";
    }
    if ($prop === 'opacity') {
        $n = ill_getal($v, 0, 1);
        return $n ?? false;
    }
    // Bestaande schaal-tokens van gridshell/collectie: kale getallen
    $tokens = [
        '--g01-kol-menu-w' => [0, 1000], '--g01-kol-gal-w' => [0, 1000],
        '--g01-gap-mil' => [0, 200], '--collectie-k' => [1, 12], '--collectie-gap-mil' => [0, 200],
    ];
    if (isset($tokens[$prop])) {
        $n = ill_getal($v, $tokens[$prop][0], $tokens[$prop][1]);
        return $n ?? false;
    }
    if ($prop === 'grid-template-columns') {
        if (!is_array($v) || count($v) < 1 || count($v) > 8) {
            return false;
        }
        $delen = [];
        foreach ($v as $fr) {
            $n = ill_getal($fr, 0.1, 20);
            if ($n === null) {
                return false;
            }
            $delen[] = "minmax(0, {$n}fr)";
        }
        return implode(' ', $delen);
    }
    return false;
}

function ill_css_eigenschap_bekend(string $prop): bool
{
    return ill_css_waarde($prop, 0) !== false
        || ill_css_waarde($prop, 'auto') !== false
        || ill_css_waarde($prop, 'static') !== false
        || ill_css_waarde($prop, 'left') !== false
        || ill_css_waarde($prop, 'none') !== false
        || ill_css_waarde($prop, 'flex-start') !== false
        || ill_css_waarde($prop, ['hex' => '#000000', 'alpha' => 1]) !== false
        || ill_css_waarde($prop, [1]) !== false;
}

/**
 * Bestaande style-tekst + wijzigingen; volgorde van overige declaraties blijft.
 * @param array<string, string|null> $css
 */
function ill_style_samenvoegen(string $style, array $css): string
{
    $decls = [];
    foreach (ill_style_splits($style) as $d) {
        $p = strpos($d, ':');
        if ($p === false) {
            continue;
        }
        $naam = trim(substr($d, 0, $p));
        $sleutel = str_starts_with($naam, '--') ? $naam : strtolower($naam);
        $decls[$sleutel] = [$naam, trim(substr($d, $p + 1))];
    }
    foreach ($css as $prop => $waarde) {
        unset($decls[$prop]);
        if ($waarde !== null) {
            $decls[$prop] = [$prop, $waarde];
        }
    }
    $uit = [];
    foreach ($decls as [$naam, $waarde]) {
        $uit[] = "$naam: $waarde";
    }
    return $uit === [] ? '' : implode('; ', $uit) . ';';
}

/** Splits op ';' buiten haakjes en quotes. @return list<string> */
function ill_style_splits(string $style): array
{
    $delen = [];
    $huidig = '';
    $diepte = 0;
    $q = '';
    $len = strlen($style);
    for ($i = 0; $i < $len; $i++) {
        $c = $style[$i];
        if ($q !== '') {
            if ($c === $q) {
                $q = '';
            }
        } elseif ($c === '"' || $c === "'") {
            $q = $c;
        } elseif ($c === '(') {
            $diepte++;
        } elseif ($c === ')') {
            $diepte = max(0, $diepte - 1);
        } elseif ($c === ';' && $diepte === 0) {
            if (trim($huidig) !== '') {
                $delen[] = trim($huidig);
            }
            $huidig = '';
            continue;
        }
        $huidig .= $c;
    }
    if (trim($huidig) !== '') {
        $delen[] = trim($huidig);
    }
    return $delen;
}

<?php
declare(strict_types=1);

/* ============================================================
 * module:    illustrator-modules
 * doel:      optionele modules (WebDesign/backbone/modules/<naam>/module.json) in een
 *            site adopteren, bijwerken of verwijderen.
 * API:       GET  ?doen=lijst[&site=<id>]          → modules + status voor die site
 *            POST {doen, site, module, forceer?}   doen = toevoegen | bijwerken | verwijderen
 * regels:    - code      : Toevoegen/Bijwerken schrijft (backup in .historie/<site>/);
 *                          handmatig aangepaste bestanden → 409, tenzij forceer
 *            - inhoud    : alleen geplaatst als het ontbreekt
 *            - i18n      : alleen <module>.nl.* en .template.*, alleen als ze ontbreken;
 *                          andere talen nooit; Verwijderen laat ze staan
 *            - publiek   : publieke kopie van een databestand (data-map → webroot) verversen
 *            - data      : naar de data-map BUITEN de webroot, nooit overschreven of verwijderd
 *            - vereist   : ontbrekende gedeelde scripts uit illustrator/scripts
 *            - Verwijderen verplaatst alles uit de webroot naar .historie/<site>/modules-verwijderd/
 *            - registratie (hashes per bestand) in <data-map>/modules.json
 * ============================================================ */

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/scripts/dev-veilig.php';
require_once __DIR__ . '/scripts/data-pad.php';
dev_guard();

$WD = realpath(__DIR__ . '/..') ?: dirname(__DIR__);
$MODULES_ROOT = $WD . '/backbone/modules';
$WEBSITES_ROOT = $WD . '/websites';
$BRON_SCRIPTS = __DIR__ . '/scripts';

function uit(array $data, int $code = 200): never
{
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function norm_id(string $raw): string
{
    $s = strtolower(trim($raw));
    $s = preg_replace('/[^a-z0-9_-]/', '', $s) ?? '';
    return ($s !== '' && preg_match('/^[a-z0-9]/', $s) && strlen($s) <= 48) ? $s : '';
}

/** Relatief pad zonder .., zonder absolute start, zonder backslash/NUL. */
function veilig_rel(string $rel): bool
{
    if ($rel === '' || $rel[0] === '/' || str_contains($rel, '\\') || str_contains($rel, "\0")) {
        return false;
    }
    return !in_array('..', explode('/', rtrim($rel, '/')), true);
}

function historie_map(string $siteId): string
{
    global $WD;
    return $WD . '/.historie/' . $siteId;
}

/* ---------- modules lezen -------------------------------------- */

function module_dir(string $naam): string
{
    global $MODULES_ROOT;
    return $MODULES_ROOT . '/' . $naam;
}

function lees_module(string $naam): ?array
{
    $naam = norm_id($naam);
    if ($naam === '') {
        return null;
    }
    $pad = module_dir($naam) . '/module.json';
    if (!is_file($pad)) {
        return null;
    }
    $m = json_decode((string) file_get_contents($pad), true);
    if (!is_array($m) || ($m['naam'] ?? '') !== $naam) {
        return null;
    }
    foreach (['code', 'inhoud', 'dev', 'vereist'] as $k) {
        $m[$k] = array_values(array_filter((array) ($m[$k] ?? []), static fn ($r) => is_string($r) && veilig_rel($r)));
    }
    $data = [];
    foreach ((array) ($m['data'] ?? []) as $bron => $doel) {
        if (is_string($bron) && is_string($doel) && veilig_rel($bron) && veilig_rel($doel)) {
            $data[$bron] = $doel;
        }
    }
    $m['data'] = $data;
    $m['i18n'] = norm_id((string) ($m['i18n'] ?? ''));
    $publiek = [];
    foreach ((array) ($m['publiek'] ?? []) as $bron => $doel) {
        if (is_string($bron) && is_string($doel) && veilig_rel($bron) && veilig_rel($doel) && !str_ends_with($bron, '/')) {
            $publiek[$bron] = $doel;
        }
    }
    $m['publiek'] = $publiek;
    return $m;
}

/** @return list<string> */
function alle_modules(): array
{
    global $MODULES_ROOT;
    $uit = [];
    foreach (scandir($MODULES_ROOT) ?: [] as $n) {
        if ($n[0] !== '.' && is_file("$MODULES_ROOT/$n/module.json") && norm_id($n) === $n) {
            $uit[] = $n;
        }
    }
    sort($uit);
    return $uit;
}

/** @return list<string> relatieve bestandspaden onder $dir (geen dotfiles) */
function bestanden_onder(string $dir): array
{
    if (!is_dir($dir)) {
        return [];
    }
    $uit = [];
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS));
    foreach ($it as $f) {
        if (!$f->isFile()) {
            continue;
        }
        $rel = substr(str_replace('\\', '/', $f->getPathname()), strlen($dir) + 1);
        $delen = explode('/', $rel);
        if (array_filter($delen, static fn ($d) => $d !== '' && $d[0] === '.')) {
            continue;
        }
        $uit[] = $rel;
    }
    sort($uit);
    return $uit;
}

function onder_prefix(string $rel, array $prefixen): bool
{
    foreach ($prefixen as $p) {
        if (str_ends_with($p, '/') ? str_starts_with($rel, $p) : $rel === $p) {
            return true;
        }
    }
    return false;
}

/**
 * @param 'code'|'inhoud' $soort
 * @return array<string,string> rel (site) => absoluut bronpad
 */
function module_bestanden(array $m, string $soort): array
{
    $dir = module_dir($m['naam']);
    $uit = [];
    foreach ($m[$soort] as $entry) {
        $lijst = str_ends_with($entry, '/')
            ? array_map(static fn ($r) => $entry . $r, bestanden_onder($dir . '/' . rtrim($entry, '/')))
            : (is_file("$dir/$entry") ? [$entry] : []);
        foreach ($lijst as $rel) {
            if (basename($rel) === 'config.php') {
                continue; // sleutels nooit meeleveren
            }
            if ($soort === 'code' && onder_prefix($rel, $m['inhoud'])) {
                continue;
            }
            $uit[$rel] = "$dir/$rel";
        }
    }
    ksort($uit);
    return $uit;
}

/** @return array<string,string> i18n/<bestand> => bron */
function module_i18n(array $m): array
{
    if ($m['i18n'] === '') {
        return [];
    }
    $dir = module_dir($m['naam']) . '/i18n';
    $uit = [];
    foreach (bestanden_onder($dir) as $rel) {
        // Alleen de brontaal (nl) en het sjabloon; andere talen worden nooit aangeraakt.
        if (!str_contains($rel, '/') && preg_match('/^' . preg_quote($m['i18n'], '/') . '\.(nl|template)\./', $rel)) {
            $uit['i18n/' . $rel] = "$dir/$rel";
        }
    }
    return $uit;
}

/* ---------- site + data-map ------------------------------------ */

function site_root(string $siteId): ?string
{
    global $WEBSITES_ROOT;
    $id = norm_id($siteId);
    if ($id === '') {
        return null;
    }
    $r = realpath("$WEBSITES_ROOT/$id");
    if ($r === false || !is_file("$r/index.php")) {
        return null;
    }
    return $r;
}

/** Data-map van de site; met $maak wordt in ontwikkeling WebDesign/data/<site> aangemaakt. */
function data_map(string $siteRoot, bool $maak): ?string
{
    global $WD;
    try {
        return site_data_dir($siteRoot);
    } catch (Throwable) {
        if (!$maak) {
            return null;
        }
    }
    $pad = $WD . '/data/' . basename($siteRoot);
    if (!is_dir($pad) && !mkdir($pad, 0750, true) && !is_dir($pad)) {
        return null;
    }
    return realpath($pad) ?: $pad;
}

function lees_lock(?string $dataMap): array
{
    if ($dataMap === null || !is_file("$dataMap/modules.json")) {
        return [];
    }
    $l = json_decode((string) file_get_contents("$dataMap/modules.json"), true);
    return is_array($l) ? $l : [];
}

function schrijf_lock(string $dataMap, array $lock, string $siteId): void
{
    ksort($lock);
    $json = json_encode($lock, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT) . "\n";
    if (!dev_schrijf("$dataMap/modules.json", $json, historie_map($siteId))) {
        uit(['ok' => false, 'error' => 'Registratie (modules.json) schrijven mislukt.'], 500);
    }
}

/* ---------- schrijven / verplaatsen ----------------------------- */

/** @param list<string> $log */
function kopieer(string $bron, string $doel, ?string $historie, array &$log, string $rel): void
{
    $dir = dirname($doel);
    if (!is_dir($dir) && !mkdir($dir, 0755, true) && !is_dir($dir)) {
        uit(['ok' => false, 'error' => "Map maken mislukt: $rel"], 500);
    }
    $inhoud = file_get_contents($bron);
    if ($inhoud === false || !dev_schrijf($doel, $inhoud, $historie)) {
        uit(['ok' => false, 'error' => "Schrijven mislukt: $rel", 'gedaan' => $log], 500);
    }
    $log[] = $rel;
}

function verplaats(string $van, string $naar): bool
{
    $dir = dirname($naar);
    if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
        return false;
    }
    if (@rename($van, $naar)) {
        return true;
    }
    if (is_file($van)) { // ander bestandssysteem
        return copy($van, $naar) && unlink($van);
    }
    foreach (bestanden_onder($van) as $rel) {
        if (!verplaats("$van/$rel", "$naar/$rel")) {
            return false;
        }
    }
    return true;
}

function ruim_lege_mappen_op(string $dir, string $stop): void
{
    while ($dir !== $stop && str_starts_with($dir, $stop . '/') && is_dir($dir) && count(scandir($dir) ?: []) === 2) {
        @rmdir($dir);
        $dir = dirname($dir);
    }
}

/* ---------- menulink -------------------------------------------- */

/**
 * Zet de menulink direct na HOME (id="MN-home"), in de balk én in het mobiele paneel
 * (data-tekst-for="MN-home"). Rol en class worden van HOME overgenomen.
 * @return array{0:string,1:string} [html, melding]
 */
function menu_toevoegen(string $html, array $m): array
{
    $menu = $m['menu'] ?? null;
    if (!is_array($menu) || empty($menu['href']) || empty($menu['id'])) {
        return [$html, 'geen menulink in module.json'];
    }
    $href = htmlspecialchars((string) $menu['href'], ENT_QUOTES, 'UTF-8');
    $id = htmlspecialchars((string) $menu['id'], ENT_QUOTES, 'UTF-8');
    $tekst = htmlspecialchars((string) ($menu['tekst'] ?? $m['label']), ENT_QUOTES, 'UTF-8');
    $naam = $m['naam'];
    if (str_contains($html, 'href="' . $href . '"')) {
        return [$html, 'menulink stond er al'];
    }
    $geplaatst = 0;
    foreach (['id' => $id, 'data-tekst-for' => $id] as $attr => $waarde) {
        $re = '/^([ \t]*)<a\b[^>]*>\s*<span\b([^>]*)\b' . $attr . '="MN-home"([^>]*)>.*?<\/span>\s*<\/a>[ \t]*$/m';
        $html = preg_replace_callback($re, static function (array $mm) use ($attr, $waarde, $href, $tekst, $naam, &$geplaatst): string {
            $attrs = $mm[2] . ' ' . $mm[3];
            $class = preg_match('/\bclass="([^"]*)"/', $attrs, $c) ? $c[1] : 'tekst-div';
            $role = preg_match('/\bdata-role="([^"]*)"/', $attrs, $r) ? $r[1] : 'menu';
            $geplaatst++;
            return $mm[0] . "\n" . $mm[1] . '<a href="' . $href . '" data-module="' . $naam . '"><span '
                . $attr . '="' . $waarde . '" class="' . $class . '" data-role="' . $role . '">' . $tekst . '</span></a>';
        }, $html, 1) ?? $html;
    }
    if ($geplaatst === 0) {
        return [$html, 'geen HOME-link (id="MN-home") gevonden; zet zelf: <a href="' . $href . '" data-module="' . $naam
            . '"><span id="' . $id . '" class="tekst-div" data-role="menu">' . $tekst . '</span></a>'];
    }
    return [$html, "menulink geplaatst ({$geplaatst}×)"];
}

function menu_verwijderen(string $html, string $naam): string
{
    $re = '/^[ \t]*<a\b[^>]*\bdata-module="' . preg_quote($naam, '/') . '"[^>]*>.*?<\/a>[ \t]*\R/m';
    return preg_replace($re, '', $html) ?? $html;
}

/* ---------- status ---------------------------------------------- */

function status_module(array $m, string $siteRoot, array $lock): array
{
    $reg = $lock[$m['naam']] ?? null;
    $hashes = is_array($reg['hashes'] ?? null) ? $reg['hashes'] : [];
    $aangepast = $verouderd = $ontbreekt = [];
    $aanwezig = 0;
    foreach (module_bestanden($m, 'code') as $rel => $bron) {
        $doel = "$siteRoot/$rel";
        $mh = sha1_file($bron);
        $sh = is_file($doel) ? sha1_file($doel) : null;
        if ($sh !== null) {
            $aanwezig++;
        }
        if ($sh === $mh) {
            continue;
        }
        if ($sh === null) {
            $ontbreekt[] = $rel;
        } elseif (isset($hashes[$rel]) && $hashes[$rel] === $sh) {
            $verouderd[] = $rel;
        } else {
            $aangepast[] = $rel;
        }
    }
    $geinstalleerd = $reg !== null || $aanwezig > 0;
    $soort = !$geinstalleerd ? 'niet'
        : ($aangepast ? 'aangepast' : (($verouderd || $ontbreekt) ? 'update' : 'actueel'));
    $index = (string) @file_get_contents("$siteRoot/index.php");
    return [
        'soort' => $soort,
        'geregistreerd' => $reg !== null,
        'versie' => $reg['versie'] ?? null,
        'aangepast' => $aangepast,
        'verouderd' => $verouderd,
        'ontbreekt' => $geinstalleerd ? $ontbreekt : [],
        'menulink' => isset($m['menu']['href']) && str_contains($index, 'href="' . $m['menu']['href'] . '"'),
    ];
}

function module_info(array $m): array
{
    return [
        'naam' => $m['naam'],
        'label' => (string) ($m['label'] ?? $m['naam']),
        'versie' => (string) ($m['versie'] ?? ''),
        'omschrijving' => (string) ($m['omschrijving'] ?? ''),
        'systeem' => array_values((array) ($m['systeem'] ?? [])),
    ];
}

/* ---------- acties ---------------------------------------------- */

/** Ontbrekende gedeelde scripts uit illustrator/scripts. @return list<string> scripts die in de site afwijken (niet aangeraakt) */
function plaats_vereist(array $m, string $siteRoot, string $siteId, array &$log): array
{
    global $BRON_SCRIPTS;
    $afwijkend = [];
    foreach ($m['vereist'] as $rel) {
        if (!str_starts_with($rel, 'scripts/')) {
            continue;
        }
        $bron = $BRON_SCRIPTS . '/' . substr($rel, 8);
        $doel = "$siteRoot/$rel";
        if (!is_file($bron)) {
            continue;
        }
        if (!is_file($doel)) {
            kopieer($bron, $doel, historie_map($siteId), $log, $rel);
        } elseif (sha1_file($bron) !== sha1_file($doel)) {
            $afwijkend[] = $rel;
        }
    }
    return $afwijkend;
}

/** Inhoud, i18n en data: alleen wat ontbreekt. */
function plaats_ontbrekend(array $m, string $siteRoot, string $dataMap, array &$log, array &$dataLog): void
{
    foreach (module_bestanden($m, 'inhoud') + module_i18n($m) as $rel => $bron) {
        if (!is_file("$siteRoot/$rel")) {
            kopieer($bron, "$siteRoot/$rel", null, $log, $rel);
        }
    }
    $mdir = module_dir($m['naam']);
    foreach ($m['data'] as $bronRel => $doelRel) {
        $bronAbs = $mdir . '/' . rtrim($bronRel, '/');
        $lijst = str_ends_with($bronRel, '/') ? bestanden_onder($bronAbs) : [''];
        foreach ($lijst as $r) {
            $van = $r === '' ? $bronAbs : "$bronAbs/$r";
            $naar = rtrim("$dataMap/" . rtrim($doelRel, '/') . ($r === '' ? '' : "/$r"), '/');
            if (!is_file($van) || is_file($naar)) {
                continue;
            }
            $dir = dirname($naar);
            if (!is_dir($dir) && !mkdir($dir, 0750, true) && !is_dir($dir)) {
                uit(['ok' => false, 'error' => 'Data-map maken mislukt.'], 500);
            }
            if (!copy($van, $naar)) {
                uit(['ok' => false, 'error' => 'Data kopiëren mislukt.'], 500);
            }
            @chmod($naar, 0640);
            $dataLog[] = substr($naar, strlen($dataMap) + 1);
        }
    }
}

/** Publieke kopie (data-map → webroot) verversen, bv. galerij/data/items.json als fallback zonder PHP. */
function ververs_publiek(array $m, string $siteRoot, string $dataMap, string $siteId, array &$log): void
{
    foreach ($m['publiek'] as $bron => $doel) {
        if (is_file("$dataMap/$bron")) {
            $doelAbs = "$siteRoot/$doel";
            if (!is_file($doelAbs) || sha1_file($doelAbs) !== sha1_file("$dataMap/$bron")) {
                kopieer("$dataMap/$bron", $doelAbs, historie_map($siteId), $log, $doel);
            }
        }
    }
}

function registreer(array &$lock, array $m, string $siteRoot): void
{
    $hashes = [];
    foreach (module_bestanden($m, 'code') as $rel => $_) {
        if (is_file("$siteRoot/$rel")) {
            $hashes[$rel] = sha1_file("$siteRoot/$rel");
        }
    }
    $lock[$m['naam']] = [
        'versie' => (string) ($m['versie'] ?? ''),
        'bijgewerkt' => date('c'),
        'hashes' => $hashes,
    ];
}

/* ---------- routering -------------------------------------------- */

$method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));

if ($method === 'GET') {
    if (($_GET['doen'] ?? '') !== 'lijst') {
        uit(['ok' => false, 'error' => 'Onbekende GET'], 400);
    }
    $siteRoot = isset($_GET['site']) && $_GET['site'] !== '' ? site_root((string) $_GET['site']) : null;
    $dataMap = $siteRoot ? data_map($siteRoot, false) : null;
    $lock = lees_lock($dataMap);
    $uit = [];
    foreach (alle_modules() as $naam) {
        $m = lees_module($naam);
        if ($m === null) {
            continue;
        }
        $info = module_info($m);
        if ($siteRoot) {
            $info['status'] = status_module($m, $siteRoot, $lock);
        }
        $uit[] = $info;
    }
    uit(['ok' => true, 'modules' => $uit, 'dataMap' => $dataMap ? substr($dataMap, strlen($WD) + 1) : null]);
}

if ($method !== 'POST') {
    uit(['ok' => false, 'error' => 'GET of POST'], 405);
}

$raw = file_get_contents('php://input');
$in = json_decode((string) $raw, true);
if (!is_array($in) || strlen((string) $raw) > 10_000) {
    uit(['ok' => false, 'error' => 'Ongeldige JSON'], 400);
}
$doen = (string) ($in['doen'] ?? '');
$siteId = norm_id((string) ($in['site'] ?? ''));
$siteRoot = site_root($siteId);
$m = lees_module((string) ($in['module'] ?? ''));
if ($siteRoot === null) {
    uit(['ok' => false, 'error' => 'Onbekende website'], 400);
}
if ($m === null) {
    uit(['ok' => false, 'error' => 'Onbekende module'], 400);
}
$forceer = ($in['forceer'] ?? false) === true;
$historie = historie_map($siteId);
$dataMap = data_map($siteRoot, $doen !== 'verwijderen');
$lock = lees_lock($dataMap);
$status = status_module($m, $siteRoot, $lock);
$log = [];
$dataLog = [];

if ($doen === 'toevoegen' || $doen === 'bijwerken') {
    if ($dataMap === null) {
        uit(['ok' => false, 'error' => 'Data-map ontbreekt en kon niet worden gemaakt.'], 500);
    }
    if ($doen === 'toevoegen' && $status['soort'] !== 'niet') {
        uit(['ok' => false, 'error' => 'Module staat al in deze site; gebruik Bijwerken.', 'status' => $status], 409);
    }
    if ($doen === 'bijwerken' && $status['soort'] === 'niet') {
        uit(['ok' => false, 'error' => 'Module staat niet in deze site; gebruik Toevoegen.'], 409);
    }
    if ($status['aangepast'] && !$forceer) {
        uit([
            'ok' => false,
            'conflict' => true,
            'error' => 'Handmatig aangepaste bestanden; overschrijven maakt eerst een backup.',
            'bestanden' => $status['aangepast'],
        ], 409);
    }

    $afwijkend = plaats_vereist($m, $siteRoot, $siteId, $log);
    foreach (module_bestanden($m, 'code') as $rel => $bron) {
        $doel = "$siteRoot/$rel";
        if (!is_file($doel) || sha1_file($doel) !== sha1_file($bron)) {
            kopieer($bron, $doel, $historie, $log, $rel);
        }
    }
    plaats_ontbrekend($m, $siteRoot, $dataMap, $log, $dataLog);
    ververs_publiek($m, $siteRoot, $dataMap, $siteId, $log);

    $menuMelding = '';
    if ($doen === 'toevoegen') {
        $index = (string) file_get_contents("$siteRoot/index.php");
        [$nieuw, $menuMelding] = menu_toevoegen($index, $m);
        if ($nieuw !== $index) {
            if (!dev_schrijf("$siteRoot/index.php", $nieuw, $historie)) {
                uit(['ok' => false, 'error' => 'index.php schrijven mislukt', 'gedaan' => $log], 500);
            }
            $log[] = 'index.php';
        }
    }

    registreer($lock, $m, $siteRoot);
    schrijf_lock($dataMap, $lock, $siteId);
    uit([
        'ok' => true,
        'doen' => $doen,
        'geschreven' => $log,
        'data' => $dataLog,
        'dataMap' => substr($dataMap, strlen($WD) + 1),
        'menu' => $menuMelding,
        'scriptsAfwijkend' => $afwijkend,
        'status' => status_module($m, $siteRoot, $lock),
    ]);
}

if ($doen === 'verwijderen') {
    if ($status['soort'] === 'niet') {
        uit(['ok' => false, 'error' => 'Module staat niet in deze site.'], 409);
    }
    $archief = $historie . '/modules-verwijderd/' . $m['naam'] . '-' . date('Ymd-His');
    $teVerplaatsen = [];
    foreach (array_merge($m['code'], $m['inhoud']) as $entry) {
        $top = str_ends_with($entry, '/') ? rtrim($entry, '/') : $entry;
        $teVerplaatsen[$top] = true;
    }
    // i18n-bladen blijven staan (teksten; andere talen worden nooit aangeraakt).
    // Hele mappen eerst; bestanden binnen een al verplaatste map vallen vanzelf weg.
    $tops = array_keys($teVerplaatsen);
    sort($tops);
    foreach ($tops as $rel) {
        $van = "$siteRoot/$rel";
        if (!file_exists($van)) {
            continue;
        }
        if (!verplaats($van, "$archief/$rel")) {
            uit(['ok' => false, 'error' => "Verplaatsen mislukt: $rel", 'gedaan' => $log], 500);
        }
        $log[] = $rel;
        ruim_lege_mappen_op(dirname($van), $siteRoot);
    }
    $index = (string) file_get_contents("$siteRoot/index.php");
    $nieuw = menu_verwijderen($index, $m['naam']);
    if ($nieuw !== $index) {
        if (!dev_schrijf("$siteRoot/index.php", $nieuw, $historie)) {
            uit(['ok' => false, 'error' => 'index.php schrijven mislukt', 'gedaan' => $log], 500);
        }
        $log[] = 'index.php (menulink)';
    }
    if ($dataMap !== null && isset($lock[$m['naam']])) {
        unset($lock[$m['naam']]);
        schrijf_lock($dataMap, $lock, $siteId);
    }
    uit([
        'ok' => true,
        'doen' => $doen,
        'verplaatst' => $log,
        'archief' => substr($archief, strlen($WD) + 1),
        'dataBewaard' => $dataMap ? substr($dataMap, strlen($WD) + 1) : null,
    ]);
}

uit(['ok' => false, 'error' => 'Onbekende actie'], 400);

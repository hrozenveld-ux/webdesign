<?php
declare(strict_types=1);

/*
 * module:    webshop/php/catalogus
 * doel:      webshop-artikelen uit sqlite + artikelmap
 * gebruikt:  PDO-sqlite (terugval: sqlite3-programma), webshop/artikelen/{code}/, webshop/partners/
 * data:      sqlite in <data-map>/webshop/ (buiten de webroot, zie scripts/data-pad.php)
 */

require_once dirname(__DIR__, 2) . '/scripts/data-pad.php';

/** <data-map>/webshop — databases, bestellingen en config.php met sleutels. */
function webshopDataMap(bool $maak = false): string
{
    return site_data_dir(dirname(__DIR__, 2), 'webshop', $maak);
}

function sqlitePad(): string
{
    $map = webshopDataMap();
    $cfg = function_exists('config') ? config() : [];
    $naam = basename((string) ($cfg['sqlite'] ?? ''));   // alleen een bestandsnaam binnen de data-map
    if ($naam !== '' && is_file($map . '/' . $naam)) {
        return $map . '/' . $naam;
    }
    $alle = glob($map . '/*.sqlite') ?: [];
    sort($alle);
    if ($alle === []) {
        throw new RuntimeException('Geen .sqlite in de data-map van de webshop.');
    }
    return $alle[0];
}

function artikelenMap(): string
{
    return __DIR__ . '/../artikelen';
}

function geldigArtikelCode(string $code): bool
{
    return (bool) preg_match('/^[A-Za-z0-9][A-Za-z0-9._-]*$/', $code);
}

function catalogusPubliek(): array
{
    $rijen = sqliteJson(
        'SELECT p.code, p.webshop_titel, p.webshop_omschr, p.price_incl, p.category_id, c.label AS categorie_naam, c.sort_order'
        . ' FROM product p'
        . ' JOIN category c ON c.id = p.category_id'
        . ' WHERE p.webshop = 1 AND trim(p.webshop_titel) != \'\''
        . ' ORDER BY c.sort_order, p.webshop_titel'
    );
    $producten = [];
    $cats = [];
    foreach ($rijen as $rij) {
        $code = (string) ($rij['code'] ?? '');
        if (!geldigArtikelCode($code)) {
            continue;
        }
        $beelden = artikelBeelden($code);
        $catId = (string) ($rij['category_id'] ?? '');
        $catNaam = (string) ($rij['categorie_naam'] ?? $catId);
        if ($catId !== '' && !isset($cats[$catId])) {
            $cats[$catId] = ['id' => $catId, 'naam' => $catNaam];
        }
        $producten[] = [
            'id' => $code,
            'naam' => (string) $rij['webshop_titel'],
            'regel' => (string) ($rij['webshop_omschr'] ?? ''),
            'prijsCent' => (int) round(((float) ($rij['price_incl'] ?? 0)) * 100),
            'categorie' => $catId,
            'beeld' => $beelden['beeld'],
            'beelden' => $beelden['beelden'],
            'infoTekst' => artikelInfoTekst($code),
        ];
    }
    $categorieen = [['id' => 'alles', 'naam' => 'Alles'], ...array_values($cats)];
    return [
        'titel' => 'Winkel',
        'hoogte' => 'beeld',
        'info' => 'onder',
        'categorieen' => $categorieen,
        'producten' => $producten,
        'partners' => leesPartners(),
    ];
}

function partnersMap(): string
{
    return __DIR__ . '/../partners';
}

function leesPartners(): array
{
    $map = partnersMap();
    if (!is_dir($map)) {
        return [];
    }
    $uit = [];
    foreach (scandir($map) ?: [] as $id) {
        if ($id === '.' || $id === '..' || $id[0] === '.') {
            continue;
        }
        $dir = $map . '/' . $id;
        if (!is_dir($dir) || !geldigArtikelCode($id)) {
            continue;
        }
        $partner = leesPartnerMap($dir, $id);
        if ($partner) {
            $uit[] = $partner;
        }
    }
    usort($uit, static fn($a, $b) => strnatcasecmp($a['id'], $b['id']));
    return $uit;
}

function leesPartnerMap(string $dir, string $id): ?array
{
    $thema = '';
    $bestand = '';
    foreach (scandir($dir) ?: [] as $f) {
        if (!preg_match('/^(gold|platina)\.txt$/i', $f, $m)) {
            continue;
        }
        $thema = strtolower($m[1]);
        $bestand = $dir . '/' . $f;
        break;
    }
    if ($bestand === '' || $thema === '') {
        return null;
    }
    $t = file_get_contents($bestand);
    if ($t === false || strlen($t) > 8000) {
        return null;
    }
    $lijnen = preg_split('/\R/u', str_replace("\xEF\xBB\xBF", '', $t)) ?: [];
    $naam = trim((string) ($lijnen[0] ?? ''));
    $regel = trim((string) ($lijnen[1] ?? ''));
    $url = trim((string) ($lijnen[2] ?? ''));
    if ($naam === '' || !preg_match('#^https?://#i', $url)) {
        return null;
    }
    $beeld = partnerThemaBeeld($thema);
    if ($beeld === '') {
        return null;
    }
    return [
        'id' => $id,
        'thema' => $thema,
        'naam' => $naam,
        'regel' => $regel,
        'url' => $url,
        'beeld' => $beeld,
    ];
}

function partnerThemaBeeld(string $thema): string
{
    $map = partnersMap();
    foreach (['png', 'jpg', 'jpeg', 'webp'] as $ext) {
        $naam = $thema . '.' . $ext;
        if (is_file($map . '/' . $naam)) {
            return 'webshop/partners/' . rawurlencode($naam);
        }
    }
    return '';
}

function catalogusPrijzen(): array
{
    $uit = [];
    foreach (catalogusPubliek()['producten'] as $p) {
        $uit[$p['id']] = ['naam' => $p['naam'], 'prijsCent' => $p['prijsCent']];
    }
    return $uit;
}

function schrijfCatalogusJson(): string
{
    $pad = artikelenMap() . '/catalogus.json';
    $map = artikelenMap();
    if (!is_dir($map) && !mkdir($map, 0755, true) && !is_dir($map)) {
        throw new RuntimeException('Kan artikelmap niet maken.');
    }
    $ok = file_put_contents(
        $pad,
        json_encode(catalogusPubliek(), JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES),
        LOCK_EX
    );
    if ($ok === false) {
        throw new RuntimeException('Kan catalogus.json niet schrijven.');
    }
    return $pad;
}

function artikelBeelden(string $code): array
{
    $map = artikelenMap() . '/' . $code;
    if (!is_dir($map)) {
        return ['beeld' => '', 'beelden' => []];
    }
    $hoofdBestand = '';
    $hoofd = '';
    foreach (['png', 'jpg', 'jpeg', 'webp'] as $ext) {
        foreach ([$code . '.' . $ext, $code . '.' . strtoupper($ext)] as $naam) {
            if (is_file($map . '/' . $naam)) {
                $hoofdBestand = $naam;
                $hoofd = artikelUrl($code, $naam);
                break 2;
            }
        }
    }
    $rest = [];
    foreach (scandir($map) ?: [] as $f) {
        if ($f === '.' || $f === '..' || $f[0] === '.') {
            continue;
        }
        if (!preg_match('/\.(png|jpe?g|webp)$/i', $f)) {
            continue;
        }
        if ($hoofdBestand !== '' && strcasecmp($f, $hoofdBestand) === 0) {
            continue;
        }
        $rest[] = artikelUrl($code, $f);
    }
    natcasesort($rest);
    $beelden = $hoofd !== '' ? array_merge([$hoofd], array_values($rest)) : array_values($rest);
    return ['beeld' => $hoofd, 'beelden' => $beelden];
}

function artikelInfoTekst(string $code): string
{
    $pad = artikelenMap() . '/' . $code . '/info.txt';
    if (!is_file($pad)) {
        return '';
    }
    $t = file_get_contents($pad);
    if ($t === false || strlen($t) > 50000) {
        return '';
    }
    return trim($t);
}

function artikelUrl(string $code, string $bestand): string
{
    return 'webshop/artikelen/' . rawurlencode($code) . '/' . rawurlencode($bestand);
}

/**
 * Voert een vaste (letterlijke) leesquery uit. Eerst PDO-sqlite (alleen-lezen; werkt op
 * vrijwel elke hosting), anders het sqlite3-programma als terugval.
 * @return list<array<string,mixed>>
 */
function sqliteJson(string $sql): array
{
    $db = sqlitePad();
    if (!is_file($db)) {
        throw new RuntimeException('Sqlite-catalogus ontbreekt.');
    }
    if (class_exists('PDO') && in_array('sqlite', PDO::getAvailableDrivers(), true)) {
        return sqlitePdo($db, $sql);
    }
    return sqliteCli($db, $sql);
}

function sqlitePdo(string $db, string $sql): array
{
    $opties = [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC];
    if (defined('PDO::SQLITE_ATTR_OPEN_FLAGS') && defined('PDO::SQLITE_OPEN_READONLY')) {
        $opties[PDO::SQLITE_ATTR_OPEN_FLAGS] = PDO::SQLITE_OPEN_READONLY;
    }
    try {
        $pdo = new PDO('sqlite:' . $db, null, null, $opties);
        $pdo->exec('PRAGMA query_only = ON');
        return $pdo->query($sql)->fetchAll();
    } catch (PDOException $e) {
        throw new RuntimeException('Sqlite-fout: ' . $e->getMessage());
    }
}

function sqliteCli(string $db, string $sql): array
{
    $cmd = ['sqlite3', '-json', $db, $sql];
    $proc = function_exists('proc_open') ? @proc_open(
        $cmd,
        [1 => ['pipe', 'w'], 2 => ['pipe', 'w']],
        $pipes,
        null,
        null,
        ['bypass_shell' => true]
    ) : false;
    if (!is_resource($proc)) {
        throw new RuntimeException('Geen PDO-sqlite en geen sqlite3-programma beschikbaar.');
    }
    $uit = stream_get_contents($pipes[1]);
    $err = stream_get_contents($pipes[2]);
    fclose($pipes[1]);
    fclose($pipes[2]);
    $code = proc_close($proc);
    if ($code !== 0) {
        throw new RuntimeException(trim((string) $err) !== '' ? trim((string) $err) : 'sqlite3-fout');
    }
    $uit = trim((string) $uit);
    if ($uit === '') {
        return [];
    }
    $data = json_decode($uit, true);
    return is_array($data) ? $data : [];
}

if (PHP_SAPI === 'cli' && basename((string) ($argv[0] ?? '')) === 'catalogus.php') {
    echo schrijfCatalogusJson() . PHP_EOL;
}

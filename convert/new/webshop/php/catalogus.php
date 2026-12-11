<?php
declare(strict_types=1);

/*
 * module:    webshop/php/catalogus
 * doel:      webshop-artikelen uit sqlite + artikelmap
 * gebruikt:  sqlite3 CLI, webshop/artikelen/{code}/, webshop/partners/
 */

function sqlitePad(): string
{
    $cfg = function_exists('config') ? config() : [];
    $pad = (string) ($cfg['sqlite'] ?? '');
    if ($pad !== '' && is_file($pad)) {
        return $pad;
    }
    $lokaal = __DIR__ . '/../NL9665BV22.sqlite';
    return realpath($lokaal) ?: $lokaal;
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
    try {
        return catalogusUitSqlite();
    } catch (Throwable) {
        require_once __DIR__ . '/catalogus-camporosas.php';

        return catalogusUitCamporosas();
    }
}

function catalogusUitSqlite(): array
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

function sqliteJson(string $sql): array
{
    $db = sqlitePad();
    if (!is_file($db)) {
        throw new RuntimeException('Sqlite-catalogus ontbreekt.');
    }
    $cmd = ['sqlite3', '-json', $db, $sql];
    $proc = proc_open(
        $cmd,
        [1 => ['pipe', 'w'], 2 => ['pipe', 'w']],
        $pipes,
        null,
        null,
        ['bypass_shell' => true]
    );
    if (!is_resource($proc)) {
        throw new RuntimeException('sqlite3 is niet beschikbaar.');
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

<?php
declare(strict_types=1);
/**
 * Bouwt webshop/artikelen/ uit new/data/products.json (geen paden buiten new/).
 * Uitvoeren: php tools/sync-catalogus.php
 */

$root = dirname(__DIR__);
$dataDir = $root . '/data';
$artikelen = $root . '/webshop/artikelen';
$testImgDir = $root . '/assets/sfeer';
$uploadDir = $root . '/assets/products';

$products = json_decode((string) file_get_contents($dataDir . '/products.json'), true) ?: [];

$testFiles = glob($testImgDir . '/*.{jpg,jpeg,png,webp}', GLOB_BRACE) ?: [];
sort($testFiles, SORT_NATURAL);
$testi = 0;

$catsHuur = ['id' => 'huur', 'naam' => 'Te huur'];
$catsKoop = ['id' => 'koop', 'naam' => 'Te koop'];
$producten = [];

foreach ($products as $p) {
    if (empty($p['is_sellable']) && empty($p['is_rentable'])) {
        continue;
    }
    $code = (string) ($p['slug'] ?? ('p' . ($p['id'] ?? 0)));
    if (!preg_match('/^[A-Za-z0-9][A-Za-z0-9._-]*$/', $code)) {
        continue;
    }
    $map = $artikelen . '/' . $code;
    if (!is_dir($map) && !mkdir($map, 0755, true) && !is_dir($map)) {
        fwrite(STDERR, "Kan map niet maken: $map\n");
        continue;
    }

    $imgSrc = (string) ($p['image'] ?? '');
    $abs = '';
    if ($imgSrc !== '') {
        $basename = basename($imgSrc);
        foreach ([$root . '/assets/products/' . $basename, $map . '/' . $basename] as $candidate) {
            if (is_file($candidate)) {
                $abs = $candidate;
                break;
            }
        }
    }
    if ($abs === '' && $testFiles !== []) {
        $abs = $testFiles[$testi % count($testFiles)];
        $testi++;
    }

    $ext = 'jpg';
    if ($abs !== '' && is_file($abs)) {
        $ext = strtolower(pathinfo($abs, PATHINFO_EXTENSION) ?: 'jpg');
        $dest = $map . '/' . $code . '.' . $ext;
        if (!is_file($dest) || filemtime($dest) < filemtime($abs)) {
            copy($abs, $dest);
        }
    }

    $regelParts = [];
    if (!empty($p['size'])) {
        $regelParts[] = $p['size'] . ' formaat';
    }
    if (!empty($p['is_rentable']) && !empty($p['rental_price'])) {
        $regelParts[] = 'Huur vanaf €' . number_format((float) $p['rental_price'], 2, ',', '.') . '/mnd';
    }
    if (!empty($p['is_sellable'])) {
        $regelParts[] = 'Te koop €' . number_format((float) ($p['price'] ?? 0), 2, ',', '.');
    }
    $regel = implode(' · ', $regelParts);

    if (!empty($p['is_rentable']) && empty($p['is_sellable'])) {
        $cat = 'huur';
        $prijsCent = (int) round(((float) ($p['rental_price'] ?? 0)) * 100);
    } else {
        $cat = 'koop';
        $prijsCent = (int) round(((float) ($p['price'] ?? 0)) * 100);
    }

    $info = trim((string) ($p['description'] ?? ''));
    if ($info !== '') {
        file_put_contents($map . '/info.txt', $info);
    }

    $beeldRel = 'webshop/artikelen/' . rawurlencode($code) . '/' . rawurlencode($code . '.' . $ext);
    $producten[] = [
        'id' => $code,
        'naam' => (string) ($p['name'] ?? $code),
        'regel' => $regel,
        'prijsCent' => $prijsCent,
        'categorie' => $cat,
        'beeld' => is_file($map . '/' . $code . '.' . $ext) ? $beeldRel : '',
        'beelden' => is_file($map . '/' . $code . '.' . $ext) ? [$beeldRel] : [],
        'infoTekst' => $info,
    ];
}

usort($producten, static fn($a, $b) => ($a['naam'] <=> $b['naam']));

$catalogus = [
    'titel' => 'Collectie',
    'hoogte' => 'beeld',
    'info' => 'onder',
    'categorieen' => [
        ['id' => 'alles', 'naam' => 'Alles'],
        $catsHuur,
        $catsKoop,
    ],
    'producten' => $producten,
    'partners' => [],
];

file_put_contents(
    $artikelen . '/catalogus.json',
    json_encode($catalogus, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)
);
echo 'Catalogus: ' . count($producten) . " producten → webshop/artikelen/catalogus.json\n";
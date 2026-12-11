<?php
declare(strict_types=1);

/*
 * Catalogus uit new/data-koppeling: artikelmap + catalogus.json,
 * of opnieuw opgebouwd uit new/data/products.json als JSON ontbreekt.
 */

function catalogusUitCamporosas(): array
{
    $jsonPad = artikelenMap() . '/catalogus.json';
    if (is_file($jsonPad)) {
        $data = json_decode((string) file_get_contents($jsonPad), true);
        if (is_array($data) && isset($data['producten'])) {
            return normaliseerCatalogus($data);
        }
    }
  return bouwCatalogusUitData();
}

function normaliseerCatalogus(array $data): array
{
    $producten = [];
    foreach ($data['producten'] as $p) {
        $code = (string) ($p['id'] ?? '');
        if ($code === '' || !geldigArtikelCode($code)) {
            continue;
        }
        $beelden = artikelBeelden($code);
        $producten[] = [
            'id' => $code,
            'naam' => (string) ($p['naam'] ?? ''),
            'regel' => (string) ($p['regel'] ?? ''),
            'prijsCent' => (int) ($p['prijsCent'] ?? 0),
            'categorie' => (string) ($p['categorie'] ?? 'koop'),
            'beeld' => $beelden['beeld'] !== '' ? $beelden['beeld'] : (string) ($p['beeld'] ?? ''),
            'beelden' => $beelden['beelden'] !== [] ? $beelden['beelden'] : (array) ($p['beelden'] ?? []),
            'infoTekst' => artikelInfoTekst($code) !== '' ? artikelInfoTekst($code) : (string) ($p['infoTekst'] ?? ''),
        ];
    }
    $categorieen = $data['categorieen'] ?? [['id' => 'alles', 'naam' => 'Alles']];
    return [
        'titel' => (string) ($data['titel'] ?? 'Collectie'),
        'hoogte' => 'beeld',
        'info' => 'onder',
        'categorieen' => $categorieen,
        'producten' => $producten,
        'partners' => leesPartners(),
    ];
}

function bouwCatalogusUitData(): array
{
    $dataPad = dirname(__DIR__, 2) . '/data/products.json';
    if (!is_file($dataPad)) {
        return [
            'titel' => 'Collectie',
            'hoogte' => 'beeld',
            'info' => 'onder',
            'categorieen' => [['id' => 'alles', 'naam' => 'Alles']],
            'producten' => [],
            'partners' => [],
        ];
    }
    $products = json_decode((string) file_get_contents($dataPad), true) ?: [];
    $producten = [];
    foreach ($products as $p) {
        if (empty($p['is_sellable']) && empty($p['is_rentable'])) {
            continue;
        }
        $code = (string) ($p['slug'] ?? '');
        if ($code === '' || !geldigArtikelCode($code)) {
            continue;
        }
        $beelden = artikelBeelden($code);
        $regelParts = [];
        if (!empty($p['is_rentable']) && !empty($p['rental_price'])) {
            $regelParts[] = 'Huur vanaf €' . number_format((float) $p['rental_price'], 2, ',', '.') . '/mnd';
        }
        if (!empty($p['is_sellable'])) {
            $regelParts[] = 'Te koop €' . number_format((float) ($p['price'] ?? 0), 2, ',', '.');
        }
        $cat = !empty($p['is_sellable']) ? 'koop' : 'huur';
        $prijsCent = $cat === 'koop'
            ? (int) round(((float) ($p['price'] ?? 0)) * 100)
            : (int) round(((float) ($p['rental_price'] ?? 0)) * 100);
        $producten[] = [
            'id' => $code,
            'naam' => (string) ($p['name'] ?? $code),
            'regel' => implode(' · ', $regelParts),
            'prijsCent' => $prijsCent,
            'categorie' => $cat,
            'beeld' => $beelden['beeld'],
            'beelden' => $beelden['beelden'],
            'infoTekst' => artikelInfoTekst($code),
        ];
    }
    return [
        'titel' => 'Collectie',
        'hoogte' => 'beeld',
        'info' => 'onder',
        'categorieen' => [
            ['id' => 'alles', 'naam' => 'Alles'],
            ['id' => 'huur', 'naam' => 'Te huur'],
            ['id' => 'koop', 'naam' => 'Te koop'],
        ],
        'producten' => $producten,
        'partners' => leesPartners(),
    ];
}

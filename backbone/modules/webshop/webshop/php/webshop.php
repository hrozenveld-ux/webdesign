<?php
declare(strict_types=1);

/*
 * Servergrens van de webshop-module.
 * Catalogus: sqlite (webshop=1) + artikelmap. Client toont; prijzen hier bevestigen.
 * Verder: betaling (Mollie), webhook, status, herroepen. Client stuurt alleen id + aantal.
 *
 * Webwinkelregels (1.3.0, 11-12-2026):
 *  - verzendkosten en "inclusief btw" vóór de bestelling (config: verzendkosten_cent, gratis_vanaf_cent);
 *  - afleveradres + akkoord met voorwaarden verplicht; knop "Bestellen en betalen";
 *  - orderbevestiging per e-mail zodra betaald (config: mail_van, mail_winkel, winkel_naam);
 *  - herroepingsfunctie (doen=herroepen) met ontvangstbevestiging per e-mail (EU-richtlijn 2023/2673);
 *  - bewaartermijn persoonsgegevens (config: bewaar_dagen, standaard 7 jaar fiscale bewaarplicht).
 */

require __DIR__ . '/catalogus.php';

$doen = $_GET['doen'] ?? '';
ruimOpNaBewaartermijn();

try {
    match ($doen) {
        'catalogus' => catalogusUit(),
        'betaling' => betaling(),
        'webhook' => webhook(),
        'status' => status(),
        'herroepen' => herroepen(),
        default => json_uit(['fout' => 'Onbekende actie'], 404),
    };
} catch (Throwable $e) {
    if ($doen === 'webhook') {
        http_response_code(500);
        exit;
    }
    json_uit(['fout' => $e->getMessage()], 400);
}

function betaling(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        json_uit(['fout' => 'POST vereist'], 405);
    }
    $in = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($in)) {
        json_uit(['fout' => 'Ongeldige JSON'], 400);
    }
    $naam = trim((string) ($in['naam'] ?? ''));
    $email = trim((string) ($in['email'] ?? ''));
    if (strlen($naam) < 2 || strlen($naam) > 80) {
        json_uit(['fout' => 'Vul een geldige naam in.'], 400);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        json_uit(['fout' => 'Vul een geldig e-mailadres in.'], 400);
    }
    $adres = [
        'straat' => trim((string) ($in['straat'] ?? '')),
        'postcode' => strtoupper(trim((string) ($in['postcode'] ?? ''))),
        'plaats' => trim((string) ($in['plaats'] ?? '')),
    ];
    if (strlen($adres['straat']) < 3 || strlen($adres['straat']) > 120 || strlen($adres['plaats']) < 2 || strlen($adres['plaats']) > 80) {
        json_uit(['fout' => 'Vul het afleveradres volledig in.'], 400);
    }
    if (!preg_match('/^[0-9A-Z][0-9A-Z \-]{2,9}$/', $adres['postcode'])) {
        json_uit(['fout' => 'Vul een geldige postcode in.'], 400);
    }
    if (($in['akkoord'] ?? false) !== true) {
        json_uit(['fout' => 'Ga akkoord met de algemene voorwaarden om te bestellen.'], 400);
    }
    $catalogus = catalogusPrijzen();
    $regelsIn = $in['regels'] ?? [];
    if (!is_array($regelsIn) || $regelsIn === []) {
        json_uit(['fout' => 'Mandje is leeg.'], 400);
    }
    $regels = [];
    $totaal = 0;
    foreach ($regelsIn as $regel) {
        $id = (string) ($regel['id'] ?? '');
        $aantal = (int) ($regel['aantal'] ?? 0);
        if (!isset($catalogus[$id]) || $aantal < 1 || $aantal > 99) {
            json_uit(['fout' => 'Ongeldige regel in het mandje.'], 400);
        }
        $prijs = (int) $catalogus[$id]['prijsCent'];
        $regels[] = ['id' => $id, 'naam' => $catalogus[$id]['naam'], 'aantal' => $aantal, 'prijsCent' => $prijs];
        $totaal += $prijs * $aantal;
    }
    if ($totaal < 1) {
        json_uit(['fout' => 'Totaal is te laag.'], 400);
    }
    $subtotaal = $totaal;
    $verzend = verzendkostenCent($subtotaal);
    $totaal += $verzend;

    $id = bin2hex(random_bytes(8));
    $order = [
        'id' => $id,
        'status' => 'open',
        'naam' => $naam,
        'email' => $email,
        'adres' => $adres,
        'regels' => $regels,
        'subtotaalCent' => $subtotaal,
        'verzendCent' => $verzend,
        'totaalCent' => $totaal,
        'akkoordVoorwaarden' => gmdate('c'),
        'paymentId' => '',
        'aangemaakt' => gmdate('c'),
    ];
    schrijfOrder($order);

    $omschrijving = 'Bestelling ' . implode(', ', array_column($regels, 'naam'));
    $payload = [
        'amount' => ['currency' => 'EUR', 'value' => sprintf('%.2f', $totaal / 100)],
        'description' => substr($omschrijving, 0, 255),
        'redirectUrl' => basisUrl() . '/webshop.html?betaling=terug&bestelling=' . $id,
        'locale' => 'nl_NL',
        'metadata' => ['bestelling' => $id],
    ];
    $webhook = eigenUrl() . '?doen=webhook';
    if (str_starts_with($webhook, 'https://')) {
        $payload['webhookUrl'] = $webhook;
    }
    $payment = mollie('POST', '/payments', $payload);
    $order['paymentId'] = (string) ($payment['id'] ?? '');
    $order['status'] = (string) ($payment['status'] ?? 'open');
    schrijfOrder($order);

    $url = $payment['_links']['checkout']['href'] ?? '';
    if ($url === '') {
        json_uit(['fout' => 'Mollie gaf geen checkout-URL.'], 502);
    }
    json_uit(['checkoutUrl' => $url, 'bestelling' => $id]);
}

function webhook(): void
{
    $paymentId = (string) ($_POST['id'] ?? '');
    if ($paymentId === '') {
        http_response_code(400);
        exit;
    }
    $payment = mollie('GET', '/payments/' . rawurlencode($paymentId));
    $orderId = (string) ($payment['metadata']['bestelling'] ?? '');
    if (geldigId($orderId)) {
        werkOrderBij($orderId, $payment);
    }
    http_response_code(200);
    exit;
}

function status(): void
{
    $id = (string) ($_GET['bestelling'] ?? '');
    if (!geldigId($id)) {
        json_uit(['fout' => 'Onbekende bestelling'], 404);
    }
    $order = leesOrder($id);
    if ($order === null) {
        json_uit(['fout' => 'Onbekende bestelling'], 404);
    }
    if (($order['status'] ?? '') !== 'paid' && ($order['paymentId'] ?? '') !== '') {
        $payment = mollie('GET', '/payments/' . rawurlencode($order['paymentId']));
        $order = werkOrderBij($id, $payment);
    }
    json_uit(['status' => $order['status'] ?? 'open']);
}

function catalogusUit(): void
{
    $uit = catalogusPubliek();
    $cfg = config();
    $uit['verzending'] = [
        'kostenCent' => max(0, (int) ($cfg['verzendkosten_cent'] ?? 0)),
        'gratisVanafCent' => isset($cfg['gratis_vanaf_cent']) ? max(0, (int) $cfg['gratis_vanaf_cent']) : null,
    ];
    json_uit($uit);
}

function verzendkostenCent(int $subtotaal): int
{
    $cfg = config();
    $kosten = max(0, (int) ($cfg['verzendkosten_cent'] ?? 0));
    $gratis = isset($cfg['gratis_vanaf_cent']) ? (int) $cfg['gratis_vanaf_cent'] : null;
    return ($gratis !== null && $subtotaal >= $gratis) ? 0 : $kosten;
}

function werkOrderBij(string $id, array $payment): array
{
    $order = leesOrder($id) ?? ['id' => $id];
    $status = (string) ($payment['status'] ?? $order['status'] ?? 'open');
    $order['status'] = $status;
    $order['paymentId'] = (string) ($payment['id'] ?? ($order['paymentId'] ?? ''));
    $order['bijgewerkt'] = gmdate('c');
    // Orderbevestiging (duurzame drager) één keer, zodra de betaling binnen is.
    if ($status === 'paid' && empty($order['bevestigingVerstuurd']) && !empty($order['email'])) {
        $order['bevestigingVerstuurd'] = stuurMail((string) $order['email'], 'Bevestiging van je bestelling ' . $id, orderbevestigingTekst($order))
            ? gmdate('c') : '';
    }
    schrijfOrder($order);
    return $order;
}

function orderbevestigingTekst(array $order): string
{
    $winkel = winkelNaam();
    $r = ["Beste " . ($order['naam'] ?? '') . ",", '', "Bedankt voor je bestelling bij {$winkel}. De betaling is ontvangen.", '',
        'Bestelnummer: ' . ($order['id'] ?? ''), ''];
    foreach ($order['regels'] ?? [] as $regel) {
        $r[] = sprintf('%d x %s  € %s', $regel['aantal'], $regel['naam'], bedrag((int) $regel['prijsCent'] * (int) $regel['aantal']));
    }
    $r[] = 'Verzendkosten  € ' . bedrag((int) ($order['verzendCent'] ?? 0));
    $r[] = 'Totaal (inclusief btw)  € ' . bedrag((int) ($order['totaalCent'] ?? 0));
    $a = $order['adres'] ?? [];
    $r[] = '';
    $r[] = 'Afleveradres: ' . trim(($a['straat'] ?? '') . ', ' . ($a['postcode'] ?? '') . ' ' . ($a['plaats'] ?? ''), ', ');
    $r[] = '';
    $r[] = 'Herroepingsrecht: je mag de koop binnen 14 dagen na ontvangst zonder opgave van redenen ontbinden.';
    $r[] = 'Dat kan online via ' . basisUrl() . '/herroepen.html (houd je bestelnummer bij de hand).';
    $r[] = 'De algemene voorwaarden staan op ' . basisUrl() . '/voorwaarden.html.';
    $r[] = '';
    $r[] = "Met vriendelijke groet,\n{$winkel}";
    return implode("\n", $r);
}

/* ---------- herroepen (EU-richtlijn 2023/2673, "herroepingsknop") ----------------- */

function herroepen(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        json_uit(['fout' => 'POST vereist'], 405);
    }
    $ruw = (string) file_get_contents('php://input');
    $in = strlen($ruw) <= 4000 ? json_decode($ruw, true) : null;
    if (!is_array($in)) {
        json_uit(['fout' => 'Ongeldige invoer'], 400);
    }
    if (trim((string) ($in['website'] ?? '')) !== '') {   // honeypot tegen spambots
        json_uit(['ok' => true, 'ontvangen' => gmdate('c'), 'nummer' => 'H-' . bin2hex(random_bytes(4))]);
    }
    $naam = trim((string) ($in['naam'] ?? ''));
    $email = trim((string) ($in['email'] ?? ''));
    $bestelling = trim((string) ($in['bestelling'] ?? ''));
    $toelichting = trim((string) ($in['toelichting'] ?? ''));
    if (strlen($naam) < 2 || strlen($naam) > 80) {
        json_uit(['fout' => 'Vul je naam in.'], 400);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        json_uit(['fout' => 'Vul een geldig e-mailadres in.'], 400);
    }
    if ($bestelling === '' || strlen($bestelling) > 40) {
        json_uit(['fout' => 'Vul je bestelnummer in.'], 400);
    }
    $toelichting = mb_substr($toelichting, 0, 1000);

    $nummer = 'H-' . bin2hex(random_bytes(4));
    $nu = gmdate('c');
    $h = ['nummer' => $nummer, 'ontvangen' => $nu, 'naam' => $naam, 'email' => $email, 'bestelling' => $bestelling,
        'toelichting' => $toelichting, 'bevestigingVerstuurd' => ''];

    // Koppelen aan de bestelling als nummer én e-mailadres kloppen (zonder dat terug te melden:
    // zo kan niemand via dit formulier raden welke bestellingen bestaan).
    if (geldigId($bestelling)) {
        $order = leesOrder($bestelling);
        if ($order !== null && strcasecmp((string) ($order['email'] ?? ''), $email) === 0) {
            $order['herroepen'] = $nu;
            $order['herroepingNummer'] = $nummer;
            schrijfOrder($order);
            $h['gekoppeld'] = true;
        }
    }

    $lokaal = (new DateTimeImmutable($nu))->setTimezone(new DateTimeZone('Europe/Amsterdam'))->format('d-m-Y \o\m H:i');
    $winkel = winkelNaam();
    $tekst = implode("\n", [
        "Beste {$naam},", '',
        "We hebben je herroeping ontvangen op {$lokaal} (Nederlandse tijd).",
        "Je ontbindt hiermee de koop met bestelnummer {$bestelling}.", '',
        'Ons kenmerk: ' . $nummer,
        $toelichting !== '' ? "Je toelichting: {$toelichting}" : '',
        '',
        'Stuur de producten binnen 14 dagen na vandaag terug. We betalen het bedrag binnen 14 dagen terug',
        'met dezelfde betaalmethode. Hoe en waarheen je terugstuurt, lees je op ' . basisUrl() . '/herroepen.html.', '',
        "Met vriendelijke groet,\n{$winkel}",
    ]);
    $h['bevestigingVerstuurd'] = stuurMail($email, "Ontvangstbevestiging herroeping {$bestelling}", $tekst) ? gmdate('c') : '';
    $winkelMail = (string) (config()['mail_winkel'] ?? '');
    if ($winkelMail !== '') {
        stuurMail($winkelMail, "Herroeping ontvangen: {$bestelling} ({$nummer})", $tekst . "\n\nGekoppeld aan bestelling: " . (!empty($h['gekoppeld']) ? 'ja' : 'nee, controleer handmatig'));
    }
    schrijfJson(herroepMap() . '/' . $nummer . '.json', $h);
    json_uit(['ok' => true, 'ontvangen' => $nu, 'nummer' => $nummer, 'mail' => $h['bevestigingVerstuurd'] !== '']);
}

function herroepMap(): string
{
    return webshopDataMap(true) . '/herroepingen';
}

/* ---------- e-mail, bedragen, bewaartermijn ---------------------------------------- */

function winkelNaam(): string
{
    return (string) (config()['winkel_naam'] ?? 'de webwinkel');
}

function bedrag(int $cent): string
{
    return number_format($cent / 100, 2, ',', '.');
}

/** Platte-tekstmail via PHP mail(). Zonder mail_van in config.php wordt er niets verstuurd (false). */
function stuurMail(string $aan, string $onderwerp, string $tekst): bool
{
    $van = (string) (config()['mail_van'] ?? '');
    if ($van === '' || !filter_var($van, FILTER_VALIDATE_EMAIL) || !filter_var($aan, FILTER_VALIDATE_EMAIL)) {
        return false;
    }
    $koppen = implode("\r\n", [
        'From: ' . mb_encode_mimeheader(winkelNaam()) . " <{$van}>",
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
    ]);
    return @mail($aan, mb_encode_mimeheader($onderwerp), $tekst, $koppen);
}

/** Persoonsgegevens niet langer bewaren dan nodig (AVG art. 5): max. één keer per dag opruimen. */
function ruimOpNaBewaartermijn(): void
{
    try {
        $map = webshopDataMap();
    } catch (Throwable) {
        return;
    }
    $merk = $map . '/.opgeruimd';
    if (!is_dir($map) || (is_file($merk) && filemtime($merk) > time() - 86400)) {
        return;
    }
    $dagen = max(30, (int) (config()['bewaar_dagen'] ?? 2557));
    $grens = time() - $dagen * 86400;
    foreach (['bestellingen', 'herroepingen'] as $sub) {
        foreach (glob($map . '/' . $sub . '/*.json') ?: [] as $f) {
            if (filemtime($f) < $grens) {
                @unlink($f);
            }
        }
    }
    @touch($merk);
}

function schrijfJson(string $pad, array $data): void
{
    $map = dirname($pad);
    if (!is_dir($map) && !mkdir($map, 0750, true) && !is_dir($map)) {
        throw new RuntimeException('Kan niet bewaren.');
    }
    if (file_put_contents($pad, json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX) === false) {
        throw new RuntimeException('Kan niet bewaren.');
    }
}

function config(): array
{
    static $cfg = null;
    if (is_array($cfg)) {
        return $cfg;
    }
    // Sleutels nooit in de webroot: <data-map>/webshop/config.php (zie config.voorbeeld.php).
    $bestand = webshopDataMap() . '/config.php';
    if (is_file($bestand)) {
        $uit = require $bestand;
        if (is_array($uit)) {
            return $cfg = $uit;
        }
    }
    return $cfg = ['mollie_key' => getenv('MOLLIE_API_KEY') ?: ''];
}

function mollie(string $method, string $pad, ?array $body = null): array
{
    $key = (string) (config()['mollie_key'] ?? '');
    if ($key === '' || str_starts_with($key, 'test_vervang')) {
        throw new RuntimeException('Mollie is niet ingesteld. Zet MOLLIE_API_KEY of kopieer php/config.voorbeeld.php naar <data-map>/webshop/config.php.');
    }
    if (!function_exists('curl_init')) {
        throw new RuntimeException('PHP cURL ontbreekt.');
    }
    $ch = curl_init('https://api.mollie.com/v2' . $pad);
    $koppen = ['Authorization: Bearer ' . $key];
    $opties = [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_TIMEOUT => 20,
        CURLOPT_HTTPHEADER => $koppen,
    ];
    if ($body !== null) {
        $koppen[] = 'Content-Type: application/json';
        $opties[CURLOPT_HTTPHEADER] = $koppen;
        $opties[CURLOPT_POSTFIELDS] = json_encode($body, JSON_UNESCAPED_UNICODE);
    }
    curl_setopt_array($ch, $opties);
    $ruw = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $fout = curl_error($ch);
    curl_close($ch);
    if ($ruw === false) {
        throw new RuntimeException('Mollie niet bereikbaar.');
    }
    $data = json_decode((string) $ruw, true);
    if ($code >= 400) {
        throw new RuntimeException((string) ($data['detail'] ?? $data['title'] ?? 'Mollie-fout'));
    }
    return is_array($data) ? $data : [];
}

function basisUrl(): string
{
    return schemaHost() . dirname(str_replace('\\', '/', (string) ($_SERVER['SCRIPT_NAME'] ?? '')), 3);
}

function eigenUrl(): string
{
    return schemaHost() . str_replace('\\', '/', (string) ($_SERVER['SCRIPT_NAME'] ?? ''));
}

function schemaHost(): string
{
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (string) ($_SERVER['SERVER_PORT'] ?? '') === '443';
    $host = (string) ($_SERVER['HTTP_HOST'] ?? 'localhost');
    return ($https ? 'https' : 'http') . '://' . $host;
}

function orderMap(): string
{
    // Persoonsgegevens (naam, e-mail): buiten de webroot.
    return webshopDataMap(true) . '/bestellingen';
}

function orderPad(string $id): string
{
    return orderMap() . '/' . $id . '.json';
}

function geldigId(string $id): bool
{
    return (bool) preg_match('/^[a-f0-9]{16}$/', $id);
}

function leesOrder(string $id): ?array
{
    $pad = orderPad($id);
    if (!is_file($pad)) {
        return null;
    }
    $data = json_decode((string) file_get_contents($pad), true);
    return is_array($data) ? $data : null;
}

function schrijfOrder(array $order): void
{
    $map = orderMap();
    if (!is_dir($map) && !mkdir($map, 0750, true) && !is_dir($map)) {
        throw new RuntimeException('Kan bestelling niet bewaren.');
    }
    $id = (string) ($order['id'] ?? '');
    if (!geldigId($id)) {
        throw new RuntimeException('Ongeldige bestelling.');
    }
    $ok = file_put_contents(orderPad($id), json_encode($order, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX);
    if ($ok === false) {
        throw new RuntimeException('Kan bestelling niet bewaren.');
    }
}

function json_uit(array $data, int $code = 200): void
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

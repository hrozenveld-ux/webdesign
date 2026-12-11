<?php
declare(strict_types=1);

/*
 * Servergrens van de webshop-module.
 * Catalogus: sqlite (webshop=1) + artikelmap. Client toont; prijzen hier bevestigen.
 * Verder: betaling (Mollie), webhook, status. Client stuurt alleen id + aantal.
 */

require __DIR__ . '/catalogus.php';

$doen = $_GET['doen'] ?? '';

try {
    match ($doen) {
        'catalogus' => catalogusUit(),
        'betaling' => betaling(),
        'webhook' => webhook(),
        'status' => status(),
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

    $id = bin2hex(random_bytes(8));
    $order = [
        'id' => $id,
        'status' => 'open',
        'naam' => $naam,
        'email' => $email,
        'regels' => $regels,
        'totaalCent' => $totaal,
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
    json_uit(catalogusPubliek());
}

function werkOrderBij(string $id, array $payment): array
{
    $order = leesOrder($id) ?? ['id' => $id];
    $status = (string) ($payment['status'] ?? $order['status'] ?? 'open');
    $order['status'] = $status;
    $order['paymentId'] = (string) ($payment['id'] ?? ($order['paymentId'] ?? ''));
    $order['bijgewerkt'] = gmdate('c');
    schrijfOrder($order);
    return $order;
}

function config(): array
{
    $bestand = __DIR__ . '/config.php';
    if (is_file($bestand)) {
        $cfg = require $bestand;
        if (is_array($cfg)) {
            return $cfg;
        }
    }
    return ['mollie_key' => getenv('MOLLIE_API_KEY') ?: ''];
}

function mollie(string $method, string $pad, ?array $body = null): array
{
    $key = (string) (config()['mollie_key'] ?? '');
    if ($key === '' || str_starts_with($key, 'test_vervang')) {
        throw new RuntimeException('Mollie is niet ingesteld. Zet MOLLIE_API_KEY of kopieer config.voorbeeld.php naar config.php.');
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
    return __DIR__ . '/data/bestellingen';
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

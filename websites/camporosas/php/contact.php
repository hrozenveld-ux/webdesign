<?php
declare(strict_types=1);

/* ============================================================
 * module:    php/contact — contactformulier (rij PR7)
 * aanroep:   GET  php/contact.php?doen=token   → {token}      (formulier vraagt dit bij de eerste focus)
 *            POST php/contact.php?doen=versturen (JSON)       → {ok} of {fout, veld?}
 * privacy:   alleen naam, e-mail en bericht (dataminimalisatie). Het bericht gaat per e-mail
 *            naar de eigenaar en wordt NIET op de server bewaard. Voor misbruikbeperking staat
 *            per bezoeker hooguit een uur een onherleidbare hash (IP + geheim + datum) in de data-map.
 *            Geen reCAPTCHA of andere derde partij.
 * spam:      honeypot "website" + tijdcontrole (getekend token: ≥ 3 s, ≤ 2 uur oud) + max. 5 per uur.
 * CSRF:      Origin/Referer moet de eigen host zijn, Content-Type JSON (cross-site = preflight),
 *            en het token is met HMAC getekend. Er zijn geen sessies of cookies.
 * config:    <data-map>/contact/config.php (zie config.contact.voorbeeld.php), nooit in de webroot.
 *            Zonder geldige mail_aan / mail_van verstuurt het formulier niets en zegt het dat eerlijk.
 * ============================================================ */

require dirname(__DIR__) . '/scripts/data-pad.php';

const CONTACT_MIN_SEC = 3;
const CONTACT_MAX_SEC = 7200;
const CONTACT_PER_UUR = 5;

header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');

try {
    match ($_GET['doen'] ?? '') {
        'token' => contact_token(),
        'versturen' => contact_versturen(),
        default => contact_uit(['fout' => 'Onbekende actie.'], 404),
    };
} catch (Throwable $e) {
    // Geen interne details naar buiten; de pagina toont dan het alternatief (bellen / WhatsApp).
    error_log('contact.php: ' . $e->getMessage());
    contact_uit(['fout' => 'stuk'], 503);
}

function contact_token(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
        contact_uit(['fout' => 'GET vereist.'], 405);
    }
    contact_zelfde_site();
    $ts = (string) time();
    contact_uit(['token' => $ts . '.' . contact_hmac($ts)]);
}

function contact_versturen(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        contact_uit(['fout' => 'POST vereist.'], 405);
    }
    contact_zelfde_site();
    if (!str_starts_with(strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? '')), 'application/json')) {
        contact_uit(['fout' => 'Ongeldige invoer.'], 415);
    }
    $ruw = (string) file_get_contents('php://input', false, null, 0, 16000);
    $in = json_decode($ruw, true);
    if (!is_array($in)) {
        contact_uit(['fout' => 'Ongeldige invoer.'], 400);
    }

    // Honeypot: bots vullen dit verborgen veld in. Doe alsof het gelukt is, verstuur niets.
    if (trim((string) ($in['website'] ?? '')) !== '') {
        contact_uit(['ok' => true]);
    }

    // Tijdcontrole met getekend token (zonder JavaScript kan een bot geen token halen).
    $token = (string) ($in['token'] ?? '');
    if (!preg_match('/^(\d{9,12})\.([a-f0-9]{64})$/', $token, $tm) || !hash_equals(contact_hmac($tm[1]), $tm[2])) {
        contact_uit(['fout' => 'token'], 400);
    }
    $leeftijd = time() - (int) $tm[1];
    if ($leeftijd < CONTACT_MIN_SEC) {
        contact_uit(['fout' => 'snel'], 429);
    }
    if ($leeftijd > CONTACT_MAX_SEC) {
        contact_uit(['fout' => 'token'], 400);
    }

    // Validatie op de server (de browser controleert ook, maar dat is alleen gemak).
    $naam = contact_schoon((string) ($in['naam'] ?? ''));
    $email = trim((string) ($in['email'] ?? ''));
    $bericht = trim(str_replace("\r\n", "\n", (string) ($in['bericht'] ?? '')));
    $bericht = (string) preg_replace('/[^\P{C}\n\t]/u', '', $bericht);
    if (mb_strlen($naam) < 2 || mb_strlen($naam) > 80) {
        contact_uit(['fout' => 'ongeldig', 'veld' => 'naam'], 422);
    }
    if (strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        contact_uit(['fout' => 'ongeldig', 'veld' => 'email'], 422);
    }
    if (mb_strlen($bericht) < 10 || mb_strlen($bericht) > 3000) {
        contact_uit(['fout' => 'ongeldig', 'veld' => 'bericht'], 422);
    }

    if (!contact_teller_ok()) {
        contact_uit(['fout' => 'vaak'], 429);
    }

    $cfg = contact_config();
    $aan = (string) ($cfg['mail_aan'] ?? '');
    $van = (string) ($cfg['mail_van'] ?? '');
    if (!filter_var($aan, FILTER_VALIDATE_EMAIL) || !filter_var($van, FILTER_VALIDATE_EMAIL)) {
        contact_uit(['fout' => 'stuk'], 503);
    }
    $site = (string) ($cfg['naam'] ?? 'Campo Rosas');
    $tijd = (new DateTimeImmutable('now', new DateTimeZone('Europe/Amsterdam')))->format('d-m-Y H:i');
    $tekst = implode("\n", [
        "Nieuw bericht via het contactformulier van {$site} ({$tijd}).", '',
        "Naam:   {$naam}",
        "E-mail: {$email}", '',
        $bericht, '',
        '-- ',
        'Beantwoorden = reageren op deze e-mail. De website bewaart dit bericht niet.',
    ]);
    // Geen bevestigingsmail naar de bezoeker: dan kan niemand het formulier gebruiken om anderen te mailen.
    $koppen = implode("\r\n", [
        'From: ' . mb_encode_mimeheader($site) . " <{$van}>",
        'Reply-To: ' . mb_encode_mimeheader($naam) . " <{$email}>",
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
    ]);
    $ok = @mail($aan, mb_encode_mimeheader("Contactformulier: {$naam}"), $tekst, $koppen, '-f' . $van);
    if (!$ok) {
        contact_uit(['fout' => 'stuk'], 503);
    }
    contact_uit(['ok' => true]);
}

/* ---------- hulpfuncties ---------- */

/** Alleen verzoeken vanaf de eigen site (geen CSRF of formulierspam vanaf andere websites). */
function contact_zelfde_site(): void
{
    $host = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
    $bron = (string) ($_SERVER['HTTP_ORIGIN'] ?? $_SERVER['HTTP_REFERER'] ?? '');
    $bronHost = strtolower((string) parse_url($bron, PHP_URL_HOST));
    $bronPoort = parse_url($bron, PHP_URL_PORT);
    if ($bronPoort !== null) {
        $bronHost .= ':' . $bronPoort;
    }
    if ($host === '' || $bronHost === '' || !hash_equals($host, $bronHost)) {
        contact_uit(['fout' => 'Niet toegestaan.'], 403);
    }
}

/** Eén regel tekst, zonder stuurtekens (geen header-injectie). */
function contact_schoon(string $s): string
{
    return trim((string) preg_replace('/[\p{C}]+/u', ' ', $s));
}

function contact_map(): string
{
    return site_data_dir(dirname(__DIR__), 'contact', true);
}

/** @return array<string,mixed> */
function contact_config(): array
{
    static $cfg = null;
    if (is_array($cfg)) {
        return $cfg;
    }
    $bestand = contact_map() . '/config.php';
    $uit = is_file($bestand) ? require $bestand : [];
    return $cfg = is_array($uit) ? $uit : [];
}

/** Geheim voor token en IP-hash: uit config, anders één keer aangemaakt in de data-map. */
function contact_geheim(): string
{
    $cfg = contact_config();
    if (is_string($cfg['geheim'] ?? null) && strlen($cfg['geheim']) >= 32) {
        return $cfg['geheim'];
    }
    $pad = contact_map() . '/geheim.key';
    $g = is_file($pad) ? trim((string) file_get_contents($pad)) : '';
    if (strlen($g) < 64) {
        $g = bin2hex(random_bytes(32));
        if (file_put_contents($pad, $g, LOCK_EX) === false) {
            throw new RuntimeException('Kan geheim niet bewaren.');
        }
        @chmod($pad, 0600);
    }
    return $g;
}

function contact_hmac(string $ts): string
{
    return hash_hmac('sha256', 'contact|' . $ts, contact_geheim());
}

/** Max. CONTACT_PER_UUR berichten per bezoeker per uur. Bewaart alleen een hash, maximaal een dag. */
function contact_teller_ok(): bool
{
    $map = contact_map() . '/teller';
    if (!is_dir($map) && !mkdir($map, 0750, true) && !is_dir($map)) {
        throw new RuntimeException('Kan teller niet aanmaken.');
    }
    $nu = time();
    foreach (glob($map . '/*') ?: [] as $oud) {
        if (is_file($oud) && filemtime($oud) < $nu - 86400) {
            @unlink($oud);
        }
    }
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
    $pad = $map . '/' . hash_hmac('sha256', $ip . '|' . gmdate('Y-m-d'), contact_geheim());
    $h = fopen($pad, 'c+');
    if ($h === false) {
        throw new RuntimeException('Kan teller niet openen.');
    }
    try {
        flock($h, LOCK_EX);
        $tijden = array_filter(
            array_map('intval', explode(',', (string) stream_get_contents($h))),
            static fn (int $t): bool => $t > $nu - 3600
        );
        if (count($tijden) >= CONTACT_PER_UUR) {
            return false;
        }
        $tijden[] = $nu;
        ftruncate($h, 0);
        rewind($h);
        fwrite($h, implode(',', $tijden));
        return true;
    } finally {
        flock($h, LOCK_UN);
        fclose($h);
    }
}

function contact_uit(array $data, int $code = 200): never
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

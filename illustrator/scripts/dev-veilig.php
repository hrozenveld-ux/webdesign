<?php
declare(strict_types=1);

/* ============================================================
 * module:    dev-veilig
 * doel:      gedeelde beveiliging + veilig schrijven voor lokale dev-endpoints
 * exports:   dev_guard, dev_fout, dev_json_fouten, dev_schrijf, dev_repl
 * gebruikt:  door examples-apply.php, i18n-export.php, illustrator-*.php
 * INDEX
 *   instellingen / guard / schrijven / regex
 * ============================================================ */

if (!function_exists('dev_guard')) {

    /* ---------- instellingen ----------------------------------------
     * Standaard mag alleen deze computer (127.0.0.1 / ::1 via localhost).
     * Wil je bewust vanaf een ander apparaat werken (bv. telefoon in je LAN),
     * zet dan hier de hostnaam/het IP waarmee je de site opent en het IP
     * van dat apparaat. Leeg laten = maximaal veilig.
     */
    if (!defined('DEV_EXTRA_HOSTS')) {
        define('DEV_EXTRA_HOSTS', []);   // bv. ['192.168.1.20', 'mijnpc.local']
    }
    if (!defined('DEV_EXTRA_CLIENTS')) {
        define('DEV_EXTRA_CLIENTS', []); // bv. ['192.168.1.33']
    }

    /* ---------- guard ----------------------------------------------- */

    function dev_fout(int $code, string $msg): never
    {
        http_response_code($code);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => false, 'error' => $msg], JSON_UNESCAPED_UNICODE);
        exit;
    }

    function dev_is_loopback(string $ip): bool
    {
        if ($ip === '::1') {
            return true;
        }
        if (str_starts_with($ip, '::ffff:')) {
            $ip = substr($ip, 7);
        }
        return (bool) preg_match('/^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/', $ip);
    }

    /** Hostnaam zonder poort uit een Host-header ("[::1]:8080" → "::1"). */
    function dev_host_naam(string $host): string
    {
        $h = strtolower(trim($host));
        if ($h === '') {
            return '';
        }
        if ($h[0] === '[') {
            $eind = strpos($h, ']');
            return $eind === false ? '' : substr($h, 1, $eind - 1);
        }
        $dp = strrpos($h, ':');
        return $dp === false ? $h : substr($h, 0, $dp);
    }

    function dev_host_ok(string $naam): bool
    {
        if (in_array($naam, ['localhost', '127.0.0.1', '::1'], true) || str_ends_with($naam, '.localhost')) {
            return true;
        }
        return in_array($naam, DEV_EXTRA_HOSTS, true);
    }

    /**
     * Weigert alles wat niet van deze computer, via localhost, same-origin komt.
     * - REMOTE_ADDR loopback  → geen LAN / internet
     * - Host = localhost      → geen DNS-rebinding, geen productiedomein
     * - Origin = Host         → geen CSRF vanaf andere websites
     * - POST = application/json → cross-site altijd preflight (en die faalt)
     */
    function dev_guard(): void
    {
        if (PHP_SAPI === 'cli' || (defined('METHODIK_APPLY_LOCAL') && METHODIK_APPLY_LOCAL)) {
            return;
        }
        $remote = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
        if (!dev_is_loopback($remote) && !in_array($remote, DEV_EXTRA_CLIENTS, true)) {
            dev_fout(403, 'Alleen lokaal. Start: php -S localhost:8080 en open via http://localhost:8080/');
        }

        $host = (string) ($_SERVER['HTTP_HOST'] ?? '');
        $hostNaam = dev_host_naam($host);
        if (!dev_host_ok($hostNaam)) {
            dev_fout(403, 'Host "' . $hostNaam . '" niet toegestaan. Open via http://localhost:…');
        }

        $origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
        if ($origin !== '') {
            $auth = (string) preg_replace('#^[a-z][a-z0-9+.-]*://#i', '', rtrim($origin, '/'));
            if (strtolower($auth) !== strtolower(trim($host))) {
                dev_fout(403, 'Verzoek van andere herkomst geweigerd.');
            }
        } else {
            $sfs = (string) ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '');
            if ($sfs !== '' && !in_array($sfs, ['same-origin', 'none'], true)) {
                dev_fout(403, 'Cross-site verzoek geweigerd.');
            }
        }

        $method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
        if (!in_array($method, ['GET', 'HEAD'], true)) {
            $ct = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
            if (!str_starts_with($ct, 'application/json')) {
                dev_fout(415, 'Content-Type application/json vereist.');
            }
        }
    }

    /* ---------- fouten als JSON -------------------------------------
     * Een PHP-crash (fatal error, ongevangen exception) geeft anders een lege
     * 500 of HTML-ruis vóór de JSON; de illustrator kan dan alleen "Serverfout (500)"
     * melden en zonder log is de oorzaak onvindbaar. Na dev_json_fouten() gaat de
     * echte melding (met bestand:regel) als JSON terug én naar de PHP-foutlog.
     * Alleen aanroepen in endpoints die uitsluitend JSON teruggeven.
     */
    function dev_json_fouten(): void
    {
        ob_start();
        $stuur = static function (string $soort, string $msg, string $bestand, int $regel): void {
            $waar = basename($bestand) . ':' . $regel;
            error_log('[dev] ' . $soort . ': ' . $msg . ' in ' . $bestand . ':' . $regel);
            while (ob_get_level() > 0) {
                ob_end_clean();
            }
            if (!headers_sent()) {
                http_response_code(500);
                header('Content-Type: application/json; charset=utf-8');
            }
            echo json_encode(
                ['ok' => false, 'error' => 'PHP-fout: ' . $msg . ' (' . $waar . ')'],
                JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE
            );
        };
        set_exception_handler(static function (\Throwable $e) use ($stuur): void {
            $stuur(get_class($e), $e->getMessage(), $e->getFile(), $e->getLine());
        });
        register_shutdown_function(static function () use ($stuur): void {
            $f = error_get_last();
            $fataal = E_ERROR | E_PARSE | E_CORE_ERROR | E_COMPILE_ERROR | E_USER_ERROR | E_RECOVERABLE_ERROR;
            if ($f !== null && ($f['type'] & $fataal) !== 0) {
                $stuur('Fatal', (string) $f['message'], (string) $f['file'], (int) $f['line']);
            }
        });
    }

    /* ---------- schrijven ------------------------------------------- */

    /**
     * Backup (optioneel) + atomair schrijven (tijdelijk bestand → rename).
     * - Ongewijzigde inhoud: niets schrijven, geen backup.
     * - Backup mislukt: niet schrijven (liever niets dan onomkeerbaar).
     * - Gevuld bestand leeg overschrijven: geweigerd (false).
     * - Bewaart per bestand de laatste $bewaar backups.
     * @param string|null $historieMap  map buiten de webroot, bv. <WebDesign>/.historie/<site>
     */
    function dev_schrijf(string $pad, string $inhoud, ?string $historieMap = null, int $bewaar = 20): bool
    {
        if (is_file($pad)) {
            $oud = file_get_contents($pad);
            if ($oud !== false && $oud === $inhoud) {
                return true;
            }
            // Vangnet: een gevuld bestand nooit leeg overschrijven (bv. na een mislukte regex).
            if ($oud !== false && trim($oud) !== '' && trim($inhoud) === '') {
                return false;
            }
            if ($historieMap !== null && $oud !== false) {
                if (!is_dir($historieMap) && !@mkdir($historieMap, 0775, true) && !is_dir($historieMap)) {
                    return false;
                }
                $base = basename($pad);
                $stempel = date('Ymd-His') . '-' . bin2hex(random_bytes(2));
                if (file_put_contents($historieMap . DIRECTORY_SEPARATOR . $base . '.' . $stempel . '.bak', $oud, LOCK_EX) === false) {
                    return false;
                }
                $oude = array_values(array_filter(
                    scandir($historieMap) ?: [],
                    static fn (string $n): bool => str_starts_with($n, $base . '.') && str_ends_with($n, '.bak'),
                ));
                sort($oude);
                while (count($oude) > $bewaar) {
                    @unlink($historieMap . DIRECTORY_SEPARATOR . array_shift($oude));
                }
            }
        }

        $tmp = dirname($pad) . DIRECTORY_SEPARATOR . '.' . basename($pad) . '.' . bin2hex(random_bytes(4)) . '.tmp';
        if (file_put_contents($tmp, $inhoud, LOCK_EX) === false) {
            @unlink($tmp);
            return false;
        }
        if (is_file($pad)) {
            @chmod($tmp, fileperms($pad) & 0777);
        }
        if (!@rename($tmp, $pad)) {
            @unlink($tmp);
            return false;
        }
        return true;
    }

    /* ---------- regex ----------------------------------------------- */

    /** Letterlijke replacement voor preg_replace: $1, \1 en ${1} niet interpreteren. */
    function dev_repl(string $s): string
    {
        return strtr($s, ['\\' => '\\\\', '$' => '\\$']);
    }
}

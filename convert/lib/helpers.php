<?php
/**
 * Hulpfuncties voor de website.
 */

/**
 * Veeg invoer schoon voor output (voorkomt XSS).
 */
function e($value): string
{
    return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8');
}

/**
 * Formatteer een bedrag als euro.
 */
function money($amount): string
{
    return CURRENCY . number_format((float)$amount, 2, ',', '.');
}

/**
 * Genereer een URL voor een pagina.
 */
function url(string $path = ''): string
{
    return REL_BASE . ltrim($path, '/');
}

/**
 * Asset-URL met cache-busting (?v=filemtime).
 * Zo laden browsers een nieuw bestand zodra CSS/JS wijzigt.
 */
function asset(string $path): string
{
    $path = '/' . ltrim($path, '/');
    $file = ROOT_DIR . $path;
    $version = is_file($file) ? (string)filemtime($file) : (string)time();
    return REL_BASE . ltrim($path, '/') . '?v=' . $version;
}

/**
 * URL voor een opgeslagen afbeeldingspad (voegt REL_BASE toe voor site-relative paden).
 */
function image_url(?string $path): string
{
    if (empty($path)) return '';
    if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://') || str_starts_with($path, 'data:')) {
        return $path;
    }
    return REL_BASE . ltrim($path, '/');
}

/**
 * Leid een slug af uit een string.
 */
function slugify(string $text): string
{
    $text = strtolower($text);
    $text = str_replace(
        ['à','á','â','ã','ä','å','è','é','ê','ë','ì','í','î','ï','ò','ó','ô','õ','ö','ù','ú','û','ü','ý','ÿ','ñ','ç'],
        ['a','a','a','a','a','a','e','e','e','e','i','i','i','i','o','o','o','o','o','u','u','u','u','y','y','n','c'],
        $text
    );
    $text = preg_replace('/[^a-z0-9]+/', '-', $text);
    $text = trim($text, '-');
    return $text;
}

/**
 * Kort een tekst af op een bepaald aantal woorden.
 */
function excerpt(string $text, int $words = 20): string
{
    $parts = explode(' ', $text);
    if (count($parts) <= $words) {
        return $text;
    }
    return implode(' ', array_slice($parts, 0, $words)) . '…';
}

/**
 * Redirect naar een URL.
 */
function redirect(string $path): void
{
    header('Location: ' . BASE_PATH . $path);
    exit;
}

/**
 * Flash bericht ophalen (eenmalig).
 */
function flash(string $key = null): ?string
{
    if ($key === null) {
        $key = 'flash';
    }
    if (isset($_SESSION[$key])) {
        $msg = $_SESSION[$key];
        unset($_SESSION[$key]);
        return $msg;
    }
    return null;
}

/**
 * Flash bericht instellen.
 */
function setFlash(string $message, string $key = 'flash'): void
{
    $_SESSION[$key] = $message;
}

/**
 * Bereken verzendkosten.
 */
function shippingCost(float $subtotal): float
{
    if ($subtotal >= FREE_SHIPPING_FROM || $subtotal <= 0) {
        return 0;
    }
    return SHIPPING_COST;
}

/**
 * Genereer een unieke bestelcode.
 */
function generateOrderCode(): string
{
    return 'ORD-' . date('Ymd') . '-' . strtoupper(substr(uniqid(), -5));
}

/**
 * Maandnamen in het Nederlands.
 */
function dutchMonth(int $month): string
{
    $months = [
        1 => 'januari', 2 => 'februari', 3 => 'maart', 4 => 'april',
        5 => 'mei', 6 => 'juni', 7 => 'juli', 8 => 'augustus',
        9 => 'september', 10 => 'oktober', 11 => 'november', 12 => 'december'
    ];
    return $months[$month] ?? '';
}

/**
 * Formateer een datum in het Nederlands.
 */
function dutchDate(string $date): string
{
    $ts = strtotime($date);
    return date('j', $ts) . ' ' . dutchMonth((int)date('n', $ts)) . ' ' . date('Y', $ts);
}

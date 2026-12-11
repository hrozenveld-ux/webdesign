<?php
declare(strict_types=1);

/* ============================================================
 * scripts/i18n-markup — teksten per id in markup zetten (puur, schrijft niets)
 * gebruikt door: i18n-export.php (nl → index.php), taal-render.php (/<taal>/ → bezoeker)
 * vereist:       dev_repl() uit dev-veilig.php ($ in vervangteksten veilig)
 * INDEX
 *   i18n_pas_toe        — map {id: {role?, text}} toepassen op HTML
 *   i18n_sluit_bereik   — bijbehorende sluittag (diepte-telling)
 *   i18n_nieuwe_inhoud  — nieuwe inhoud per element (platte tekst / glyph- en SVG-lagen)
 *   zet_data_role
 * ============================================================ */

require_once __DIR__ . '/dev-veilig.php';

/**
 * Zet tekst (+ optioneel data-role) op elementen met id of data-tekst-for, in een HTML-string.
 * Puur (schrijft niets): gebruikt door i18n-export (nl → index.php) en taal-render (/en/ → bezoeker).
 * <img> → alt, <meta> → content (bv. HD-omschrijving), [data-aria-id] → aria-label (AR-…),
 * overige elementen → inhoud (laag-bewust).
 * @param array<string, array{role?: string, text: string}|string> $clean
 * @return array{0:string,1:int} [html, aantal vervangingen]
 */
function i18n_pas_toe(string $html, array $clean): array
{
    $n = 0;
    foreach ($clean as $id => $row) {
        if (!preg_match('/^[A-Za-z0-9_.:-]+$/', (string) $id)) {
            continue;
        }
        if (is_string($row)) {
            $row = ['text' => $row];
        }
        if (!is_array($row)) {
            continue;
        }
        $text = htmlspecialchars((string) ($row['text'] ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $role = '';
        if (isset($row['role']) && is_string($row['role']) && trim($row['role']) !== '') {
            $role = htmlspecialchars(trim($row['role']), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        }
        $q = preg_quote((string) $id, '/');
        // (?<![\w-]) voorkomt dat bv. data-id="…" als id="…" telt.
        $attr = '(?:(?<![\w-])id="' . $q . '"|(?<![\w-])data-tekst-for="' . $q . '")';

        // Toegankelijkheid: data-aria-id="<id>" → aria-label (geen tekstinhoud, geen data-role).
        $html2 = preg_replace_callback(
            '/<[a-zA-Z][\w:-]*\b[^>]*(?<![\w-])data-aria-id="' . $q . '"[^>]*>/',
            static function (array $m) use ($text, &$n): string {
                $tag = $m[0];
                $tag = preg_match('/(?<![\w-])aria-label="/', $tag)
                    ? (string) preg_replace('/(?<![\w-])aria-label="[^"]*"/', dev_repl('aria-label="' . $text . '"'), $tag, 1)
                    : (string) preg_replace('/\s*(\/?)>$/', dev_repl(' aria-label="' . $text . '"') . '$1>', $tag, 1);
                $n++;
                return $tag;
            },
            $html
        );
        if (is_string($html2)) {
            $html = $html2;
        }

        $html2 = preg_replace_callback(
            '/<meta\b[^>]*' . $attr . '[^>]*>/is',
            static function (array $m) use ($text, &$n): string {
                $tag = $m[0];
                $tag = preg_match('/\bcontent="/', $tag)
                    ? (string) preg_replace('/\bcontent="[^"]*"/', dev_repl('content="' . $text . '"'), $tag, 1)
                    : (string) preg_replace('/<meta\b/i', dev_repl('<meta content="' . $text . '"'), $tag, 1);
                $n++;
                return $tag;
            },
            $html
        );
        if (is_string($html2)) {
            $html = $html2;
        }

        $html2 = preg_replace_callback(
            '/<img\b[^>]*' . $attr . '[^>]*>/is',
            static function (array $m) use ($text, $role, &$n): string {
                $tag = $m[0];
                if (preg_match('/\balt="/', $tag)) {
                    $tag = preg_replace('/\balt="[^"]*"/', dev_repl('alt="' . $text . '"'), $tag, 1);
                } else {
                    $tag = preg_replace('/<img\b/i', dev_repl('<img alt="' . $text . '"'), $tag, 1);
                }
                $n++;
                return zet_data_role($tag, $role);
            },
            $html
        );
        if (is_string($html2)) {
            $html = $html2;
        }

        // Overige elementen: gebalanceerd zoeken (geneste gelijke tags, zoals glyph-<span>s),
        // van achter naar voren vervangen zodat offsets geldig blijven.
        $tekstRaw = (string) ($row['text'] ?? '');
        $openRe = '/<([a-zA-Z][\w:-]*)\b[^>]*' . $attr . '[^>]*>/i';
        if (preg_match_all($openRe, $html, $opens, PREG_OFFSET_CAPTURE | PREG_SET_ORDER)) {
            $vervang = [];
            foreach ($opens as $om) {
                $tag = strtolower($om[1][0]);
                if (in_array($tag, ['img', 'input', 'br', 'hr', 'meta', 'link', 'source'], true)) {
                    continue;
                }
                $openStart = (int) $om[0][1];
                $openEind = $openStart + strlen($om[0][0]);
                $sluit = i18n_sluit_bereik($html, $openEind, $tag);
                if ($sluit === null) {
                    continue;
                }
                [$open, $inner] = i18n_nieuwe_inhoud(
                    $om[0][0],
                    substr($html, $openEind, $sluit[0] - $openEind),
                    $tekstRaw,
                );
                // <title> krijgt geen data-role (kop, geen opmaak).
                $vervang[] = [$openStart, $sluit[0], ($tag === 'title' ? $open : zet_data_role($open, $role)) . $inner];
            }
            foreach (array_reverse($vervang) as [$van, $tot, $nieuw]) {
                $html = substr($html, 0, $van) . $nieuw . substr($html, $tot);
                $n++;
            }
        }
    }
    return [$html, $n];
}

/**
 * Positie [start, eind] van de sluittag die hoort bij een open-tag (diepte-telling op tagnaam).
 * @return array{0:int,1:int}|null
 */
function i18n_sluit_bereik(string $html, int $vanaf, string $tag): ?array
{
    $diepte = 1;
    $pos = $vanaf;
    $re = '/<(\/?)' . preg_quote($tag, '/') . '\b[^>]*>/i';
    while (preg_match($re, $html, $m, PREG_OFFSET_CAPTURE, $pos)) {
        $tok = $m[0][0];
        $at = (int) $m[0][1];
        if ($m[1][0] === '/') {
            $diepte--;
            if ($diepte === 0) {
                return [$at, $at + strlen($tok)];
            }
        } elseif (!preg_match('/\/\s*>$/', $tok)) {
            $diepte++;
        }
        $pos = $at + strlen($tok);
    }
    return null;
}

/**
 * Nieuwe inhoud voor één tekst-element.
 * - Platte tekst: inhoud = nieuwe tekst.
 * - Glyph/SVG-markup (illustrator-overzet): markup blijft staan; in elke laag wordt de oude
 *   tekst (data-tekst, of de hoofdlaag) vervangen door de nieuwe, ook de HOOFDLETTER-variant.
 * @return array{0:string,1:string} [open-tag, inhoud]
 */
function i18n_nieuwe_inhoud(string $open, string $inner, string $tekst): array
{
    $esc = static fn (string $t): string => htmlspecialchars($t, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    if (!str_contains($inner, '<')) {
        return [$open, $esc($tekst)];
    }
    $oud = '';
    if (preg_match('/\bdata-tekst="([^"]*)"/', $open, $dm)) {
        $oud = html_entity_decode($dm[1], ENT_QUOTES | ENT_HTML5, 'UTF-8');
    } elseif (preg_match('/class="[^"]*\b(?:fontlab-glyph__vlak|fontlab-sier__vlak|fontlab-crystal__body)\b[^"]*"[^>]*>([^<]*)</', $inner, $hm)) {
        $oud = trim(html_entity_decode($hm[1], ENT_QUOTES | ENT_HTML5, 'UTF-8'));
    }
    $oud = trim($oud);
    if ($oud === '') {
        // Onbekende markup zonder herkenbare tekstlaag: gedrag als voorheen (platte tekst).
        return [$open, $esc($tekst)];
    }
    // SVG-lagen: hele <text> vervangen; meer regels → <tspan x dy> (SVG breekt zelf niet af).
    $norm = static function (string $t): string {
        $r = array_filter(array_map('trim', preg_split('/\R/u', $t) ?: []), static fn (string $x): bool => $x !== '');
        return implode("\n", $r);
    };
    $on = $norm($oud);
    $svgParen = [
        $on => $tekst,
        mb_strtoupper($on, 'UTF-8') => mb_strtoupper($tekst, 'UTF-8'),
        mb_strtolower($on, 'UTF-8') => mb_strtolower($tekst, 'UTF-8'),
    ];
    $dec = static fn (string $h): string => html_entity_decode(strip_tags($h), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    $inner = (string) preg_replace_callback('/(<text\b([^>]*)>)(.*?)(<\/text>)/is', static function (array $m) use ($svgParen, $norm, $esc, $dec): string {
        $body = $m[3];
        $anims = preg_match_all('/<(animate|set|animatetransform|animatemotion)\b[^>]*?(?:\/>|>.*?<\/\1>)/is', $body, $am) ? $am[0] : [];
        $zonderAnim = str_replace($anims, '', $body);
        $huidig = preg_match_all('/<tspan\b[^>]*>(.*?)<\/tspan>/is', $zonderAnim, $tm)
            ? implode("\n", array_map(static fn ($x) => trim($dec($x)), $tm[1]))
            : $dec($zonderAnim);
        $k = $norm($huidig);
        if (!array_key_exists($k, $svgParen)) {
            return $m[0];
        }
        $regels = explode("\n", $norm($svgParen[$k]));
        $x = preg_match('/\bx="([^"]*)"/', $m[2], $xm) ? $xm[1] : '0';
        $nieuw = count($regels) <= 1
            ? $esc($regels[0] ?? '')
            : implode('', array_map(
                static fn ($r, $i) => '<tspan x="' . $esc($x) . '" dy="' . ($i === 0 ? '0' : '1.2em') . '">' . $esc($r) . '</tspan>',
                $regels,
                array_keys($regels),
            ));
        return $m[1] . implode('', $anims) . $nieuw . $m[4];
    }, $inner);

    $paren = [
        $oud => $tekst,
        mb_strtoupper($oud, 'UTF-8') => mb_strtoupper($tekst, 'UTF-8'),
        mb_strtolower($oud, 'UTF-8') => mb_strtolower($tekst, 'UTF-8'),
    ];
    $inner = (string) preg_replace_callback('/>([^<]*)(?=<)/', static function (array $m) use ($paren, $esc): string {
        $v = html_entity_decode($m[1], ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $kern = trim($v);
        if ($kern === '' || !array_key_exists($kern, $paren)) {
            return $m[0];
        }
        $voor = substr($v, 0, strlen($v) - strlen(ltrim($v)));
        $na = substr($v, strlen(rtrim($v)));
        return '>' . $esc($voor) . $esc($paren[$kern]) . $esc($na);
    }, $inner);
    $inner = (string) preg_replace_callback('/\b(aria-label|data-label|title)="([^"]*)"/', static function (array $m) use ($paren, $esc): string {
        $kern = trim(html_entity_decode($m[2], ENT_QUOTES | ENT_HTML5, 'UTF-8'));
        return array_key_exists($kern, $paren) ? $m[1] . '="' . $esc($paren[$kern]) . '"' : $m[0];
    }, $inner);
    $attr = 'data-tekst="' . $esc($tekst) . '"';
    $open = preg_match('/\bdata-tekst="[^"]*"/', $open)
        ? (string) preg_replace('/\bdata-tekst="[^"]*"/', dev_repl($attr), $open, 1)
        : (string) preg_replace('/\s*(\/?)>$/', dev_repl(' ' . $attr) . '$1>', $open, 1);
    return [$open, $inner];
}

function zet_data_role(string $open, string $role): string
{
    if ($role === '') {
        return $open;
    }
    if (preg_match('/\bdata-role="/', $open)) {
        return preg_replace('/\bdata-role="[^"]*"/', dev_repl('data-role="' . $role . '"'), $open, 1) ?? $open;
    }
    return preg_replace('/>$/', dev_repl(' data-role="' . $role . '">'), $open, 1) ?? $open;
}

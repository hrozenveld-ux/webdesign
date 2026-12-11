<?php
declare(strict_types=1);
/*
 * Eenmalige migratie: inline rolstijlen + @font-face-<style> in de head → scripts/dataroles.css.
 * gebruik: php migreer-roles.php <siteRoot> <historieMap|-> [--droog]
 * Zelfde regels en blokformaat als examples-apply.php (font-role-patch).
 */
require __DIR__ . '/../../illustrator/scripts/dev-veilig.php';

[$_, $siteRoot, $historie] = $argv + [null, null, null];
$droog = in_array('--droog', $argv, true);
$historie = $historie === '-' ? null : $historie;
$indexPad = "$siteRoot/index.php";
$cssPad = "$siteRoot/scripts/dataroles.css";
if (is_file($cssPad)) { fwrite(STDERR, "dataroles.css bestaat al; migratie afgebroken\n"); exit(1); }

const SCHAAL = ['--xw', '--yh', '--fh', '--hr', '--tekst', '--tekst-zacht', '--lijn'];
const BEHEER = '/^(--lab-|--fx-|--cat-|--crystal|--sier|--glyph|font-|color$|-webkit-text-|letter-spacing$|text-transform$|text-shadow$|opacity$|--tekst|--lijn$)/';

function decls(string $style): array {           // zoals de browser: laatste declaratie wint (uiterlijk blijft exact gelijk)
    $uit = [];
    foreach (preg_split('/\s*;\s*/', trim($style), -1, PREG_SPLIT_NO_EMPTY) ?: [] as $paar) {
        $pos = strpos($paar, ':'); if ($pos === false) continue;
        $k = strtolower(trim(substr($paar, 0, $pos))); $v = trim(substr($paar, $pos + 1));
        if ($k === '' || $v === '' || in_array($k, SCHAAL, true)) continue;
        unset($uit[$k]); $uit[$k] = $v;
    }
    return $uit;
}
function sel(string $r): string { return ':root [data-role="' . $r . '" i]'; }
function regel(string $sel, array $d): string { $s = "$sel {\n"; foreach ($d as $k => $v) $s .= "  $k: $v;\n"; return $s . '}'; }
function blok(string $r, string $body): string { $body = trim($body); return '/* @role ' . $r . ' #' . substr(sha1($body), 0, 8) . " */\n$body\n/* @role-end $r */"; }
function face_scripts(string $css): string {
    return (string) preg_replace_callback('/url\(\s*(["\']?)([^"\')]+)\1\s*\)/i', static function ($m) {
        $u = trim($m[2]);
        return preg_match('#^(?:[a-z][a-z0-9+.-]*:|/|\.\./|\#)#i', $u) ? $m[0] : 'url("../' . ltrim($u, './') . '")';
    }, $css);
}

$html = file_get_contents($indexPad);

// 1. @font-face uit de head
$faces = [];
$html = preg_replace_callback('/[ \t]*<style id="illustrator-font-role-face-[^"]*">\s*(@font-face\s*\{[^}]*\})\s*<\/style>[ \t]*\R?/i', static function ($m) use (&$faces) {
    if (preg_match('/font-family\s*:\s*["\']?([^;"\']+)/i', $m[1], $f)) $faces[trim($f[1])] = face_scripts($m[1]);
    return '';
}, $html);

// 2. elementen met data-role + style
$perRol = [];   // rol => [ [id, decls], ... ]
$html = preg_replace_callback('/<(\w+)\b([^>]*\bdata-role="([^"]*)"[^>]*)>/', static function ($m) use (&$perRol) {
    $attrs = $m[2];
    if (!preg_match('/\sstyle="([^"]*)"/', $attrs, $st)) return $m[0];
    $id = preg_match('/\bid="([^"]*)"/', $attrs, $im) ? $im[1] : '';
    $perRol[$m[3]][] = [$id, decls(html_entity_decode($st[1], ENT_QUOTES))];
    // inline: alleen niet-beheerde eigenschappen blijven
    $rest = [];
    foreach (preg_split('/\s*;\s*/', trim(html_entity_decode($st[1], ENT_QUOTES)), -1, PREG_SPLIT_NO_EMPTY) as $paar) {
        $pos = strpos($paar, ':'); if ($pos === false) continue;
        $k = strtolower(trim(substr($paar, 0, $pos)));
        if (in_array($k, SCHAAL, true) || preg_match(BEHEER, $k)) continue;
        $rest[] = trim($paar) . ';';
    }
    $nieuw = $rest ? str_replace($st[0], ' style="' . htmlspecialchars(implode(' ', $rest), ENT_QUOTES) . '"', $attrs) : str_replace($st[0], '', $attrs);
    return '<' . $m[1] . $nieuw . '>';
}, $html);

// 3. per rol: meerderheid = blok; afwijkers = #id-regel met alleen de verschillen
$blokken = []; $afwijkend = []; $gebruikteFaces = []; $rapport = [];
foreach ($perRol as $rol => $lijst) {
    $tel = [];
    foreach ($lijst as [$id, $d]) { $k = json_encode($d); $tel[$k] = ($tel[$k] ?? 0) + 1; }
    arsort($tel); $hoofd = json_decode(array_key_first($tel), true);
    $fam = trim(explode(',', $hoofd['font-family'] ?? '')[0], " \"'");
    $body = (isset($faces[$fam]) ? $faces[$fam] . "\n" : '') . regel(sel($rol), $hoofd);
    if (isset($faces[$fam])) $gebruikteFaces[$fam] = true;
    $blokken[] = blok($rol, $body);
    $rapport[] = "$rol: blok uit " . max($tel) . '/' . count($lijst) . ' elementen';
    foreach ($lijst as [$id, $d]) {
        if ($d === $hoofd) continue;
        $diff = [];
        foreach ($d as $k => $v) if (($hoofd[$k] ?? null) !== $v) $diff[$k] = $v;
        foreach (array_diff_key($hoofd, $d) as $k => $_) $diff[$k] = 'revert-layer';
        if ($id === '') { $rapport[] = "  LET OP: afwijkend element zonder id in rol $rol"; continue; }
        $afwijkend[] = regel(':root #' . $id, $diff);
        $rapport[] = "  afwijkend: #$id (" . implode(', ', array_keys($diff)) . ')';
        $f2 = trim(explode(',', $d['font-family'] ?? '')[0], " \"'"); if (isset($faces[$f2])) $gebruikteFaces[$f2] = true;
    }
}
// lettertypen die niet in een rolblok staan (afwijkers of ongebruikt) komen bovenaan
$inBlok = [];
foreach ($blokken as $b) foreach ($faces as $fam => $css) if (str_contains($b, $css)) $inBlok[$fam] = true;
$top = array_diff_key($faces, $inBlok);

$css = "/* dataroles.css — gedeelde opmaak per data-role (illustrator schrijft de @role-blokken).\n"
     . " * Handwerk mag; de illustrator herkent het aan de #hash en vraagt dan samenvoegen/overschrijven.\n"
     . " * Gemigreerd uit inline styles van index.php op " . date('Y-m-d') . ". */\n\n";
if ($top) $css .= "/* lettertypen (niet aan één rolblok gekoppeld) */\n" . implode("\n", $top) . "\n\n";
$css .= implode("\n\n", $blokken) . "\n";
if ($afwijkend) $css .= "\n/* afwijkend per element (stond inline anders dan de rest van de rol; met de hand te beoordelen) */\n" . implode("\n", $afwijkend) . "\n";

// 4. link als laatste stylesheet
$link = '    <link rel="stylesheet" href="scripts/dataroles.css?v=' . time() . '" />' . "\n";
$html = str_contains($html, '<!-- @examples-css-end -->')
    ? str_replace('<!-- @examples-css-end -->', $link . '<!-- @examples-css-end -->', $html)
    : preg_replace('/<\/head>/i', dev_repl($link) . '</head>', $html, 1);

echo implode("\n", $rapport), "\nfonts naar css: ", implode(', ', array_keys($faces)), "\n";
if ($droog) { echo "\n--- dataroles.css ---\n$css"; exit(0); }
if (!dev_schrijf($cssPad, $css, $historie) || !dev_schrijf($indexPad, $html, $historie)) { fwrite(STDERR, "schrijven mislukt\n"); exit(1); }
echo "geschreven\n";

<?php
declare(strict_types=1);

/**
 * Illustrator — tolerante tag-scanner op de RUWE site-bron (index.php/html).
 *
 * Waarom geen DOMDocument: die herformatteert bij opslaan het hele bestand
 * (attributen, witruimte, HTML5-tags). Deze scanner leest alleen posities, zodat
 * een patch uitsluitend de openingstag van één element vervangt — de rest van
 * het handgeschreven bestand blijft byte-voor-byte gelijk.
 *
 * Identiteit van een element = volgnummer van zijn openingstag binnen de rij
 * (rij-root = 0). Annotatie (row-preview) en patch (rij-patch) gebruiken
 * dezelfde functie op dezelfde bron; de index-hash bewaakt dat die bron niet
 * tussendoor veranderd is.
 *
 * exports: ill_scan_elementen, ill_scan_rij, ill_scan_annoteer,
 *          ill_attr_lees, ill_tag_zet_attr
 */

const ILL_VOID_TAGS = [
    'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
    'link', 'meta', 'source', 'track', 'wbr', 'param', 'keygen',
];
const ILL_RAW_TAGS = ['script', 'style', 'textarea', 'title'];

/**
 * Alle elementen in volgorde van hun openingstag.
 *
 * @return list<array{tag: string, start: int, end: int, parent: int, diepte: int, sluit: int}>
 *   start/end = byte-bereik van de openingstag; sluit = offset ná de eindtag (-1 = impliciet/void)
 */
function ill_scan_elementen(string $src): array
{
    $len = strlen($src);
    $els = [];
    /** @var list<int> $stack indices in $els */
    $stack = [];
    $i = 0;

    while ($i < $len) {
        $lt = strpos($src, '<', $i);
        if ($lt === false) {
            break;
        }
        // Commentaar
        if (substr_compare($src, '<!--', $lt, 4) === 0) {
            $e = strpos($src, '-->', $lt + 4);
            $i = $e === false ? $len : $e + 3;
            continue;
        }
        // PHP-blok
        if (substr_compare($src, '<?', $lt, 2) === 0) {
            $e = strpos($src, '?>', $lt + 2);
            $i = $e === false ? $len : $e + 2;
            continue;
        }
        // Doctype / CDATA
        if (($src[$lt + 1] ?? '') === '!') {
            $e = strpos($src, '>', $lt + 2);
            $i = $e === false ? $len : $e + 1;
            continue;
        }
        // Eindtag
        if (($src[$lt + 1] ?? '') === '/') {
            if (!preg_match('/\G<\/([a-zA-Z][\w:-]*)\s*>/', $src, $m, 0, $lt)) {
                $i = $lt + 1;
                continue;
            }
            $naam = strtolower($m[1]);
            $sluitEind = $lt + strlen($m[0]);
            // Pop tot de bijbehorende open tag (impliciet gesloten tussenliggers krijgen sluit=-1)
            for ($k = count($stack) - 1; $k >= 0; $k--) {
                if ($els[$stack[$k]]['tag'] === $naam) {
                    $els[$stack[$k]]['sluit'] = $sluitEind;
                    array_splice($stack, $k);
                    break;
                }
            }
            $i = $sluitEind;
            continue;
        }
        // Openingstag
        if (!preg_match('/\G<([a-zA-Z][\w:-]*)/', $src, $m, 0, $lt)) {
            $i = $lt + 1;
            continue;
        }
        $naam = strtolower($m[1]);
        $eind = ill_scan_tag_eind($src, $lt + strlen($m[0]));
        if ($eind < 0) {
            break;
        }
        $zelfSluitend = $src[$eind - 2] === '/';
        $parent = $stack === [] ? -1 : $stack[count($stack) - 1];
        // <p> sluit impliciet bij een blok-element (HTML-parserregel, de gangbare gevallen)
        if ($parent >= 0 && $els[$parent]['tag'] === 'p' && ill_sluit_p($naam)) {
            array_pop($stack);
            $parent = $stack === [] ? -1 : $stack[count($stack) - 1];
        }
        $idx = count($els);
        $els[] = [
            'tag' => $naam,
            'start' => $lt,
            'end' => $eind,
            'parent' => $parent,
            'diepte' => count($stack),
            'sluit' => -1,
        ];
        $i = $eind;
        if (in_array($naam, ILL_VOID_TAGS, true) || $zelfSluitend) {
            continue;
        }
        if (in_array($naam, ILL_RAW_TAGS, true)) {
            $e = stripos($src, '</' . $naam, $i);
            if ($e === false) {
                break;
            }
            $g = strpos($src, '>', $e);
            $els[$idx]['sluit'] = $g === false ? $len : $g + 1;
            $i = $g === false ? $len : $g + 1;
            continue;
        }
        $stack[] = $idx;
    }

    return $els;
}

/** Offset direct ná de '>' van een openingstag; quotes in attributen gerespecteerd. */
function ill_scan_tag_eind(string $src, int $i): int
{
    $len = strlen($src);
    $q = '';
    for (; $i < $len; $i++) {
        $c = $src[$i];
        if ($q !== '') {
            if ($c === $q) {
                $q = '';
            }
            continue;
        }
        if ($c === '"' || $c === "'") {
            $q = $c;
            continue;
        }
        if ($c === '>') {
            return $i + 1;
        }
    }
    return -1;
}

function ill_sluit_p(string $tag): bool
{
    return in_array($tag, [
        'address', 'article', 'aside', 'blockquote', 'details', 'div', 'dl', 'fieldset',
        'figcaption', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'header', 'hgroup', 'hr', 'main', 'menu', 'nav', 'ol', 'p', 'pre', 'section',
        'table', 'ul',
    ], true);
}

/**
 * Lees één attribuut uit een openingstag (null = afwezig, '' = zonder waarde).
 */
function ill_attr_lees(string $openTag, string $naam): ?string
{
    $n = preg_quote($naam, '/');
    if (preg_match('/\s' . $n . '\s*=\s*("([^"]*)"|\'([^\']*)\'|([^\s>"\']+))/i', $openTag, $m)) {
        $v = $m[2] !== '' ? $m[2] : (($m[3] ?? '') !== '' ? $m[3] : ($m[4] ?? ''));
        return html_entity_decode($v, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    }
    if (preg_match('/\s' . $n . '(?=[\s\/>])/i', $openTag)) {
        return '';
    }
    return null;
}

/**
 * Zet (of vervang) één attribuut in een openingstag; overige bytes blijven gelijk.
 * $waarde null = attribuut verwijderen.
 */
function ill_tag_zet_attr(string $openTag, string $naam, ?string $waarde): string
{
    $n = preg_quote($naam, '/');
    $re = '/\s' . $n . '(\s*=\s*("[^"]*"|\'[^\']*\'|[^\s>"\']+))?(?=[\s\/>])/i';
    $nieuw = $waarde === null
        ? ''
        : ' ' . $naam . '="' . htmlspecialchars($waarde, ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8') . '"';
    if (preg_match($re, $openTag)) {
        return (string) preg_replace($re, $nieuw, $openTag, 1);
    }
    if ($waarde === null) {
        return $openTag;
    }
    // Na de tagnaam invoegen
    return (string) preg_replace('/^<([a-zA-Z][\w:-]*)/', '<$1' . $nieuw, $openTag, 1);
}

/**
 * Zoek de rij-root (element met id) en geef de elementen van zijn subboom.
 *
 * @param list<array> $els resultaat van ill_scan_elementen
 * @return array{root: int, leden: list<int>, voorouders: list<int>}|null
 *   leden[0] = root; leden[n] = n-de openingstag binnen de rij
 */
function ill_scan_rij(string $src, array $els, string $rijId): ?array
{
    if ($rijId === '') {
        return null;
    }
    $root = -1;
    foreach ($els as $k => $el) {
        $open = substr($src, $el['start'], $el['end'] - $el['start']);
        if (ill_attr_lees($open, 'id') === $rijId) {
            // <template>-inhoud overslaan: de echte rij staat buiten templates
            if (ill_heeft_voorouder($els, $k, 'template')) {
                continue;
            }
            $root = $k;
            break;
        }
    }
    if ($root < 0) {
        return null;
    }
    $leden = [$root];
    $n = count($els);
    for ($k = $root + 1; $k < $n; $k++) {
        if (!ill_is_afstammeling($els, $k, $root)) {
            break;
        }
        $leden[] = $k;
    }
    $voorouders = [];
    for ($p = $els[$root]['parent']; $p >= 0; $p = $els[$p]['parent']) {
        array_unshift($voorouders, $p);
    }
    return ['root' => $root, 'leden' => $leden, 'voorouders' => $voorouders];
}

function ill_is_afstammeling(array $els, int $k, int $root): bool
{
    for ($p = $els[$k]['parent']; $p >= 0; $p = $els[$p]['parent']) {
        if ($p === $root) {
            return true;
        }
        if ($p < $root) {
            return false;
        }
    }
    return false;
}

function ill_heeft_voorouder(array $els, int $k, string $tag): bool
{
    for ($p = $els[$k]['parent']; $p >= 0; $p = $els[$p]['parent']) {
        if ($els[$p]['tag'] === $tag) {
            return true;
        }
    }
    return false;
}

/**
 * Bron met data-ill-pad="<rij>:<n>" op elk element van de rij (alleen voor de
 * preview-respons — wordt nooit weggeschreven).
 */
function ill_scan_annoteer(string $src, array $els, array $rij, string $rijId): string
{
    $ins = [];
    foreach ($rij['leden'] as $n => $k) {
        $el = $els[$k];
        $naamEind = $el['start'] + 1 + strlen($el['tag']);
        $ins[$naamEind] = ' data-ill-pad="' . htmlspecialchars($rijId, ENT_QUOTES) . ':' . $n . '"';
    }
    krsort($ins);
    foreach ($ins as $pos => $tekst) {
        $src = substr_replace($src, $tekst, $pos, 0);
    }
    return $src;
}

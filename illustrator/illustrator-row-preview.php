<?php
declare(strict_types=1);

/**
 * Illustrator — podiumrij preview: indeling + beelden binnen gekozen onderdeel.
 * GET ?site=&kind=menubalk|rij|footer&id=[&annotate=1]
 * annotate=1 (alleen kind=rij): elk element van de rij krijgt data-ill-pad="<id>:<n>"
 * (volgnummer openingstag, zie scripts/illustrator-bron-scan.php) + respons
 * bevat hash (sha1 van de index), voorouders en broers [{tag,id,class}] van de rij.
 */

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/illustrator-row-preview-extract.php';


require_once __DIR__ . '/scripts/dev-veilig.php';
// Alleen deze computer via localhost, same-origin, JSON (zie dev-veilig.php).
dev_guard();
dev_json_fouten();
require_once __DIR__ . '/scripts/illustrator-bron-scan.php';

$siteId = preg_replace('/[^a-zA-Z0-9._-]/', '', (string) ($_GET['site'] ?? ''));
$kind = (string) ($_GET['kind'] ?? '');
$rowId = preg_replace('/[^a-zA-Z0-9._-]/', '', (string) ($_GET['id'] ?? ''));

if ($siteId === '' || !in_array($kind, ['menubalk', 'rij', 'footer'], true)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'site en kind vereist']);
    exit;
}

$methodiekRoot = realpath(__DIR__);
$siteRoot = $methodiekRoot !== false
    ? $methodiekRoot . DIRECTORY_SEPARATOR . '..' . DIRECTORY_SEPARATOR . 'websites' . DIRECTORY_SEPARATOR . $siteId
    : false;

if ($siteRoot === false || !is_dir($siteRoot)) {
    http_response_code(404);
    echo json_encode(['ok' => false, 'error' => "Site ontbreekt: $siteId"]);
    exit;
}

$indexPath = is_file($siteRoot . DIRECTORY_SEPARATOR . 'index.php')
    ? $siteRoot . DIRECTORY_SEPARATOR . 'index.php'
    : (is_file($siteRoot . DIRECTORY_SEPARATOR . 'index.html')
        ? $siteRoot . DIRECTORY_SEPARATOR . 'index.html'
        : null);

if ($indexPath === null) {
    http_response_code(404);
    echo json_encode(['ok' => false, 'error' => 'index ontbreekt']);
    exit;
}

$indexHtml = file_get_contents($indexPath);
if ($indexHtml === false) {
    http_response_code(200);
    echo json_encode([
        'ok' => false,
        'useClientFallback' => true,
        'error' => 'index niet leesbaar',
        'siteBase' => '../websites/' . $siteId . '/',
    ]);
    exit;
}

$siteBase = '../websites/' . $siteId . '/';

$annotate = ($_GET['annotate'] ?? '') === '1' && $kind === 'rij' && $rowId !== '';

try {
    $bron = $indexHtml;
    $extra = [];
    if ($annotate) {
        $els = ill_scan_elementen($indexHtml);
        $rij = ill_scan_rij($indexHtml, $els, $rowId);
        if ($rij !== null) {
            $bron = ill_scan_annoteer($indexHtml, $els, $rij, $rowId);
            $voorouders = [];
            foreach ($rij['voorouders'] as $k) {
                $el = $els[$k];
                if (in_array($el['tag'], ['html', 'head', 'body'], true)) {
                    continue;
                }
                $open = substr($indexHtml, $el['start'], $el['end'] - $el['start']);
                $voorouders[] = [
                    'tag' => $el['tag'],
                    'id' => (string) ill_attr_lees($open, 'id'),
                    'class' => (string) ill_attr_lees($open, 'class'),
                ];
            }
            /* Broers van de rij (alleen tag/id/class): de preview zet ze als onzichtbare
             * plekhouders terug, zodat site-selectors als
             * `.podium__vulling:has(> .menubalk--campo) > .hero` blijven kloppen. */
            $broers = [];
            $ouderIdx = $els[$rij['root']]['parent'];
            if ($ouderIdx >= 0) {
                foreach ($els as $k => $el) {
                    if ($el['parent'] !== $ouderIdx) {
                        continue;
                    }
                    if (in_array($el['tag'], ['script', 'style', 'link', 'meta', 'template', 'noscript'], true)) {
                        continue;
                    }
                    if ($k === $rij['root']) {
                        $broers[] = ['rij' => true];
                        continue;
                    }
                    $open = substr($indexHtml, $el['start'], $el['end'] - $el['start']);
                    $broers[] = [
                        'tag' => $el['tag'],
                        'id' => (string) ill_attr_lees($open, 'id'),
                        'class' => (string) ill_attr_lees($open, 'class'),
                    ];
                }
            }
            $extra = [
                'broers' => $broers,
                'selecteerbaar' => true,
                'hash' => sha1($indexHtml),
                'voorouders' => $voorouders,
                'aantal' => count($rij['leden']),
            ];
        } else {
            $extra = ['selecteerbaar' => false];
        }
    }
    $extracted = row_preview_extract_from_index($bron, $kind, $rowId, $siteBase);
    echo json_encode([
        'ok' => true,
        'html' => $extracted['html'],
        'css' => $extracted['css'],
        'siteBase' => $siteBase,
        'extractor' => 'string',
        'mode' => 'section-layout',
    ] + $extra, JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    http_response_code(200);
    echo json_encode([
        'ok' => false,
        'useClientFallback' => true,
        'error' => 'extract mislukt: ' . $e->getMessage(),
        'siteBase' => $siteBase,
    ]);
}
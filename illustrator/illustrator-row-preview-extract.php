<?php
declare(strict_types=1);

/**
 * String-gebaseerde extractie (geen ext-dom). Zelfde regels als illustrator-row-preview-extract.js
 */

function row_rewrite_site_url(string $url, string $siteBase): string
{
    $url = trim($url);
    if ($url === '' || str_starts_with($url, 'data:') || str_starts_with($url, 'http://')
        || str_starts_with($url, 'https://') || str_starts_with($url, '//') || str_starts_with($url, '#')) {
        return $url;
    }
    if (str_starts_with($url, '/')) {
        return $siteBase . ltrim($url, '/');
    }
    while (str_starts_with($url, '../')) {
        $url = substr($url, 3);
    }
    return $siteBase . $url;
}

function row_extract_tag_block(string $html, string $tag, string $openRegex): string
{
    $tag = strtolower($tag);
    if (!preg_match($openRegex, $html, $m, PREG_OFFSET_CAPTURE)) {
        return '';
    }
    $start = (int) $m[0][1];
    $open = $m[0][0];
    if (preg_match('/\/\s*>$/', $open)) {
        return $open;
    }
    $i = $start + strlen($open);
    $depth = 1;
    $len = strlen($html);
    $openRe = '/^<' . preg_quote($tag, '/') . '\b[^>]*>/i';
    $closeRe = '/^<\/' . preg_quote($tag, '/') . '\b[^>]*>/i';
    while ($i < $len && $depth > 0) {
        $lt = strpos($html, '<', $i);
        if ($lt === false) {
            break;
        }
        $rest = substr($html, $lt);
        if (preg_match($closeRe, $rest, $cm)) {
            $depth--;
            $i = $lt + strlen($cm[0]);
            continue;
        }
        if (preg_match($openRe, $rest, $om)) {
            if (!preg_match('/\/\s*>$/', $om[0])) {
                $depth++;
            }
            $i = $lt + strlen($om[0]);
            continue;
        }
        $gt = strpos($html, '>', $lt);
        $i = $gt === false ? $len : $gt + 1;
    }

    return trim(substr($html, $start, $i - $start));
}

function row_html_without_templates(string $html): string
{
    return (string) preg_replace('/<template\b[^>]*>[\s\S]*?<\/template>/i', '', $html);
}

function row_unwrap_templates(string $html): string
{
    return (string) preg_replace_callback(
        '/<template\b[^>]*>([\s\S]*?)<\/template>/i',
        static fn (array $m): string => '<div class="illustrator-unwrapped-template">' . $m[1] . '</div>',
        $html,
    );
}

function row_find_section_html(string $html, string $id): string
{
    // 1. section.sectie met id
    $offset = 0;
    $idQ = preg_quote($id, '/');
    while (preg_match('/<section\b[^>]*>/i', $html, $m, PREG_OFFSET_CAPTURE, $offset)) {
        $open = $m[0][0];
        $start = (int) $m[0][1];
        $hasSectie = (bool) preg_match('/\bclass="[^"]*sectie/', $open);
        $hasId = (bool) preg_match('/\bid="' . $idQ . '"/', $open);
        if ($hasSectie && $hasId) {
            return row_extract_tag_block(substr($html, $start), 'section', '/^' . preg_quote($open, '/') . '/i');
        }
        $offset = $start + 1;
    }

    // 2. Losse podiumrij (geen section.sectie): div/header met id + rij-class
    // `rij` als heel woord: section.rij (Campo-stijl PR3…); niet rij__binnen e.d.
    $rowClasses = 'geen-leeg|geen-gecentreerd|gridshell|stapel-wrap|collectie|hero-paneel-stack|rij(?![\w-])';
    $offset = 0;
    $rowRe = '/<(div|header|footer|section)\b[^>]*\bid="' . $idQ . '"[^>]*>/i';
    while (preg_match($rowRe, $html, $m, PREG_OFFSET_CAPTURE, $offset)) {
        $open = $m[0][0];
        $tag = strtolower($m[1][0]);
        $start = (int) $m[0][1];
        if (preg_match('/\bclass="[^"]*(' . $rowClasses . ')/i', $open)) {
            return row_extract_tag_block(substr($html, $start), $tag, '/^' . preg_quote($open, '/') . '/i');
        }
        $offset = $start + 1;
    }
    // id kan vóór class staan
    $offset = 0;
    while (preg_match('/<(div|header|footer|section)\b[^>]*>/i', $html, $m, PREG_OFFSET_CAPTURE, $offset)) {
        $open = $m[0][0];
        $tag = strtolower($m[1][0]);
        $start = (int) $m[0][1];
        $hasId = (bool) preg_match('/\bid="' . $idQ . '"/', $open);
        $hasRow = (bool) preg_match('/\bclass="[^"]*(' . $rowClasses . ')/i', $open);
        if ($hasId && $hasRow) {
            return row_extract_tag_block(substr($html, $start), $tag, '/^' . preg_quote($open, '/') . '/i');
        }
        $offset = $start + 1;
    }

    return '';
}

function row_find_menubalk_html(string $html): string
{
    $html = row_unwrap_templates($html);
    $parts = [];
    foreach (['logobalk', 'navbalk', 'menubalk'] as $cls) {
        $block = row_extract_tag_block($html, 'div', '/<div\b[^>]*\b' . $cls . '\b[^>]*>/i');
        if ($block === '') {
            $block = row_extract_tag_block($html, 'nav', '/<nav\b[^>]*\b' . $cls . '\b[^>]*>/i');
        }
        if ($block !== '') {
            $parts[] = $block;
        }
    }
    if ($parts === []) {
        if (preg_match('/<div class="illustrator-unwrapped-template"[^>]*>([\s\S]*?)<\/div>/i', $html, $tm)) {
            $inner = $tm[1];
            foreach (['logobalk', 'navbalk', 'menubalk'] as $cls) {
                $block = row_extract_tag_block($inner, 'div', '/<div\b[^>]*\b' . $cls . '\b[^>]*>/i');
                if ($block !== '') {
                    $parts[] = $block;
                }
            }
        }
    }
    if ($parts === []) {
        return '';
    }

    return '<div class="illustrator-row-preview-menubalk-scope">' . implode("\n", $parts) . '</div>';
}

function row_find_footer_html(string $html): string
{
    $foot = row_extract_tag_block($html, 'footer', '/<footer\b[^>]*>/i');
    if ($foot !== '') {
        return $foot;
    }

    return row_extract_tag_block($html, 'div', '/<div\b[^>]*\bgeen-footer\b[^>]*>/i');
}

function row_sanitize_inject_noise(string $html): string
{
    $html = (string) preg_replace(
        '/<!--\s*@examples-inject-start\s*-->[\s\S]*?<!--\s*@examples-inject-end\s*-->/i',
        '<div class="illustrator-inject-slot" aria-hidden="true"></div>',
        $html,
    );
    $html = (string) preg_replace(
        '/<!--\s*@inject-hier\s*-->/i',
        '<div class="illustrator-inject-slot" aria-hidden="true"></div>',
        $html,
        1,
    );
    $html = (string) preg_replace('/<!--\s*@examples-(?:inject|css|cat)-(?:start|end)\s*-->/i', '', $html);
    $html = (string) preg_replace('/<!--[^>]*@examples-[^>]*-->/i', '', $html);

    return $html;
}

function row_remove_scripts(string $html): string
{
    return (string) preg_replace('/<script\b[^>]*>[\s\S]*?<\/script>/i', '', $html);
}

function row_rewrite_srcset(string $srcset, string $siteBase): string
{
    $out = [];
    foreach (explode(',', $srcset) as $part) {
        $part = trim($part);
        if ($part === '') {
            continue;
        }
        if (preg_match('/^(\S+)(\s+.+)?$/', $part, $m)) {
            $url = row_rewrite_site_url($m[1], $siteBase);
            $out[] = $url . ($m[2] ?? '');
        }
    }

    return implode(', ', $out);
}

function row_rewrite_assets_in_html(string $html, string $siteBase): string
{
    $html = (string) preg_replace_callback(
        '/(<img\b[^>]*\bsrc\s*=\s*["\'])([^"\']+)(["\'])/i',
        static fn (array $m): string => $m[1] . row_rewrite_site_url($m[2], $siteBase) . $m[3],
        $html,
    );
    $html = (string) preg_replace_callback(
        '/(\bsrcset\s*=\s*["\'])([^"\']+)(["\'])/i',
        static fn (array $m): string => $m[1] . row_rewrite_srcset($m[2], $siteBase) . $m[3],
        $html,
    );
    $html = (string) preg_replace_callback(
        '/url\(\s*[\'"]?([^\'")]+)[\'"]?\s*\)/i',
        static fn (array $m): string => 'url("' . row_rewrite_site_url($m[1], $siteBase) . '")',
        $html,
    );
    $html = (string) preg_replace_callback(
        '/(\bdata-podium-hero-beelden\s*=\s*["\'])([^"\']+)(["\'])/i',
        static function (array $m) use ($siteBase): string {
            $parts = array_map(
                static fn (string $u): string => row_rewrite_site_url(trim($u), $siteBase),
                explode(',', $m[2]),
            );

            return $m[1] . implode(',', $parts) . $m[3];
        },
        $html,
    );

    return $html;
}

/** @return list<array{start: int, html: string}> */
function row_find_external_podium_heroes(string $html): array
{
    $heroes = [];
    $offset = 0;
    $openRe = '/<div\b[^>]*\bdata-podium-hero/i';
    while (preg_match($openRe, $html, $m, PREG_OFFSET_CAPTURE, $offset)) {
        $start = (int) $m[0][1];
        $block = row_extract_tag_block(substr($html, $start), 'div', '/^<div\b[^>]*>/i');
        if ($block !== '' && stripos($block, 'data-podium-hero') !== false) {
            $heroes[] = ['start' => $start, 'html' => $block];
            $offset = $start + strlen($block);
            continue;
        }
        $offset = $start + 1;
    }

    return $heroes;
}

function row_section_owner_id_before_offset(string $html, int $beforeOffset): ?string
{
    $head = substr($html, 0, max(0, $beforeOffset));
    if (!preg_match_all('/<section\b([^>]*)>/i', $head, $matches, PREG_OFFSET_CAPTURE)) {
        return null;
    }
    $lastKop = null;
    foreach ($matches[0] as $i => $_) {
        $attrs = $matches[1][$i][0];
        if (!preg_match('/\bclass="[^"]*\bsectie\b/', $attrs)) {
            continue;
        }
        if (!preg_match('/\bid="([^"]+)"/', $attrs, $idm)) {
            continue;
        }
        if (preg_match('/\bsectie--hero-kop\b/', $attrs)) {
            $lastKop = $idm[1];
        }
    }

    return $lastKop;
}

/** @return list<string> */
function row_collect_owned_hero_html(string $html, string $sectionId): array
{
    $owned = [];
    foreach (row_find_external_podium_heroes($html) as $hero) {
        $owner = row_section_owner_id_before_offset($html, $hero['start']);
        if ($owner === $sectionId) {
            $owned[] = $hero['html'];
        }
    }

    return $owned;
}

function row_is_hero_div_snippet(string $openTag): bool
{
    return (bool) preg_match('/\bdata-podium-hero/i', $openTag);
}

function row_extract_hero_div_at(string $html): string
{
    if (!preg_match('/^<div\b[^>]*>/i', ltrim($html), $m)) {
        return '';
    }
    $open = $m[0];
    if (!row_is_hero_div_snippet($open) && !preg_match('/\bdata-podium-hero-beelden\b/i', $open)) {
        return '';
    }
    $block = row_extract_tag_block(ltrim($html), 'div', '/^<div\b[^>]*>/i');
    if ($block === '' || !preg_match('/\bdata-podium-hero/i', $block)) {
        return '';
    }

    return $block;
}

function row_skip_leading_noise(string $html): string
{
    $trim = ltrim($html);
    while (str_starts_with($trim, '<!--')) {
        $end = strpos($trim, '-->');
        if ($end === false) {
            break;
        }
        $trim = ltrim(substr($trim, $end + 3));
    }

    return $trim;
}

/** @return list<string> */
function row_collect_trailing_hero_blocks(string $afterSection): array
{
    $blocks = [];
    $trim = row_skip_leading_noise($afterSection);
    while ($trim !== '') {
        if (preg_match('/^<section\b[^>]*\bclass="[^"]*sectie/i', $trim)) {
            break;
        }
        $block = row_extract_hero_div_at($trim);
        if ($block === '') {
            break;
        }
        $blocks[] = $block;
        $trim = row_skip_leading_noise(substr($trim, strlen($block)));
    }

    return $blocks;
}

function row_extract_leading_hero_blocks(string $html, string $sectionBlock): string
{
    $pos = strpos($html, $sectionBlock);
    if ($pos === false) {
        return '';
    }
    $before = substr($html, 0, $pos);
    $lastSec = strrpos($before, '</section>');
    $slice = $lastSec !== false ? substr($before, $lastSec + strlen('</section>')) : $before;
    if ($lastSec === false) {
        $inj = stripos($slice, '@examples-inject-end');
        if ($inj === false) {
            $inj = stripos($slice, '@inject-hier');
        }
        if ($inj !== false) {
            $cmtEnd = strpos($slice, '-->', $inj);
            if ($cmtEnd !== false) {
                $slice = substr($slice, $cmtEnd + 3);
            }
        }
    }

    return implode('', row_collect_trailing_hero_blocks(row_skip_leading_noise($slice)));
}

function row_append_trailing_heroes_after_section(string $html, string $sectionBlock, string $scope): string
{
    if ($sectionBlock === '') {
        return $scope;
    }
    $pos = strpos($html, $sectionBlock);
    if ($pos === false) {
        return $scope;
    }
    $after = substr($html, $pos + strlen($sectionBlock));
    foreach (row_collect_trailing_hero_blocks($after) as $block) {
        if (!str_contains($scope, $block)) {
            $scope .= $block;
        }
    }

    return $scope;
}

function row_find_rij_scope_html(string $html, string $id): string
{
    $section = row_find_section_html($html, $id);
    if ($section === '') {
        return '';
    }

    $parts = [];
    $seen = [];

    $push = static function (string $chunk) use (&$parts, &$seen): void {
        if ($chunk === '' || isset($seen[$chunk])) {
            return;
        }
        $seen[$chunk] = true;
        $parts[] = $chunk;
    };

    foreach (row_collect_owned_hero_html($html, $id) as $hero) {
        $push($hero);
    }
    $push(row_extract_leading_hero_blocks($html, $section));
    $push($section);

    $scope = implode('', $parts);
    $scope = row_append_trailing_heroes_after_section($html, $section, $scope);

    return '<div class="illustrator-row-preview-rij-scope">' . $scope . '</div>';
}

function row_prepare_block_html(string $block, string $siteBase): string
{
    if ($block === '') {
        return '';
    }
    $out = row_sanitize_inject_noise($block);
    $out = row_remove_scripts($out);
    $out = row_rewrite_assets_in_html($out, $siteBase);

    return trim($out);
}

/**
 * @return array{html: string, css: list<string>}
 */
function row_preview_extract_from_index(string $indexHtml, string $kind, string $rowId, string $siteBase): array
{
    $block = '';
    if ($kind === 'menubalk') {
        $block = row_find_menubalk_html($indexHtml);
    } elseif ($kind === 'footer') {
        $block = row_find_footer_html(row_html_without_templates($indexHtml));
    } elseif ($rowId !== '') {
        $block = row_find_rij_scope_html(row_html_without_templates($indexHtml), $rowId);
    }

    $outHtml = row_prepare_block_html($block, $siteBase);
    $css = row_collect_stylesheets($indexHtml, $siteBase);

    return [
        'html' => $outHtml,
        'css' => $css,
    ];
}

function row_collect_stylesheets(string $indexHtml, string $siteBase): array
{
    $css = [];
    if (preg_match_all('/<link[^>]+rel=["\']stylesheet["\'][^>]+href=["\']([^"\']+)["\']/i', $indexHtml, $m)) {
        foreach ($m[1] as $href) {
            $css[] = row_rewrite_site_url($href, $siteBase);
        }
    }
    if (preg_match_all('/<link[^>]+href=["\']([^"\']+)["\'][^>]+rel=["\']stylesheet["\']/i', $indexHtml, $m)) {
        foreach ($m[1] as $href) {
            $css[] = row_rewrite_site_url($href, $siteBase);
        }
    }

    return array_values(array_unique($css));
}
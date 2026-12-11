<?php
/**
 * Reels in centerkol — filmpjes wisselen automatisch na afloop.
 *
 * @var string $menuBase
 */
$menuBase = $menuBase ?? '';
$reels = $reels ?? [
    ['src' => $menuBase . 'multimedia/lionking.mp4', 'titel' => 'Lion King'],
    ['src' => $menuBase . 'multimedia/kingcharles.mp4', 'titel' => 'King Charles'],
];
$reelsJson = json_encode(
    $reels,
    JSON_THROW_ON_ERROR | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT
);
$eersteTitel = htmlspecialchars($reels[0]['titel'] ?? 'Reel', ENT_QUOTES, 'UTF-8');
?>
<div class="centerkol-reels" data-reels-rotator>
  <video
    class="centerkol-reels__video"
    data-reels-video
    playsinline
    muted
    autoplay
    preload="auto"
    aria-label="<?= $eersteTitel ?>"
  ></video>
  <script type="application/json" data-reels-manifest><?= $reelsJson ?></script>
</div>
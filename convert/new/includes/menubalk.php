<?php
/** @var string $currentPage home|collectie|abonnementen|over|contact */
$currentPage = $currentPage ?? '';
$menuBase = $menuBase ?? '';
$is = static fn(string $page): string => $currentPage === $page ? ' active' : '';
$e = static fn(string $s): string => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
?>

<header class="site-menubalk kop-cel kop-cel--menubalk">
  <div class="menubalk__zij" aria-hidden="true"></div>
  <div class="menubalk__kern">
    <div class="site-header__inner">
    <div class="logo-wrap">
      <a href="<?= $e($menuBase) ?>index.php" class="logo logo--split">
        <img class="logo-img logo-img--mark" src="<?= $e($menuBase) ?>img/Logo/gouden-rozembleem.png" alt="" width="512" height="496" decoding="async" />
        <span class="logo-copy">
          <img class="logo-img logo-img--wordmark" src="<?= $e($menuBase) ?>img/Logo/logotitel.png" alt="Campo Rosas — uw partner in zijden bloemen!" width="1024" height="233" decoding="async" />
        </span>
      </a>
    </div>
    <nav class="site-nav" id="mainNav" aria-label="Hoofdmenu">
      <a href="<?= $e($menuBase) ?>index.php" class="nav-top<?= $is('home') ?>">Home</a>
      <a href="<?= $e($menuBase) ?>webshop.php" class="nav-top nav-webshop<?= $is('collectie') ?>">Webshop</a>
      <div class="nav-item">
        <button type="button" class="nav-parent nav-top" aria-expanded="false" aria-haspopup="true">Particulier</button>
        <div class="nav-sub" role="menu">
          <a href="<?= $e($menuBase) ?>contact.php?onderwerp=bruidswerk" role="menuitem">Bruidswerk</a>
          <a href="<?= $e($menuBase) ?>contact.php?onderwerp=rouwwerk" role="menuitem">Rouwwerk</a>
        </div>
      </div>
      <div class="nav-item">
        <button type="button" class="nav-parent nav-top" aria-expanded="false" aria-haspopup="true">Zakelijk</button>
        <div class="nav-sub" role="menu">
          <a href="<?= $e($menuBase) ?>abonnementen.php" role="menuitem" class="<?= trim($currentPage === 'abonnementen' ? 'active' : '') ?>">Abonnementen</a>
          <a href="<?= $e($menuBase) ?>contact.php?onderwerp=op-maat" role="menuitem">Op maat</a>
        </div>
      </div>
      <div class="nav-item">
        <button type="button" class="nav-parent nav-top" aria-expanded="false" aria-haspopup="true">Info</button>
        <div class="nav-sub" role="menu">
          <a href="<?= $e($menuBase) ?>contact.php" role="menuitem" class="<?= trim($currentPage === 'contact' ? 'active' : '') ?>">Contact</a>
          <a href="<?= $e($menuBase) ?>over.php" role="menuitem" class="<?= trim($currentPage === 'over' ? 'active' : '') ?>">Over</a>
          <a href="<?= $e($menuBase) ?>webshop.php" role="menuitem" class="<?= trim($currentPage === 'collectie' ? 'active' : '') ?>">Portfolio</a>
        </div>
      </div>
    </nav>
    <div class="header-tools">
      <?php if (!empty($showCart)): ?>
        <button type="button" class="kop-icoon mandje-knop site-header__mandje" data-mandje-open aria-haspopup="dialog" aria-label="Winkelmandje">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 8h12l-1 12H7L6 8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
            <path d="M9 8V7a3 3 0 0 1 6 0v1" fill="none" stroke="currentColor" stroke-width="2" />
          </svg>
          <span class="mandje-knop__aantal" data-mandje-aantal hidden>0</span>
        </button>
      <?php endif; ?>
      <a href="<?= $e($menuBase) ?>webshop.php" class="header-webshop">Webshop</a>
      <button class="menu-toggle" type="button" data-nav-toggle aria-label="Menu" aria-expanded="false">☰</button>
    </div>
    </div>
  </div>
  <div class="menubalk__zij" aria-hidden="true"></div>
</header>

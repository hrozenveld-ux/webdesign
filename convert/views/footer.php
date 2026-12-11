<?php /** Compacte footer — Camporosas */ ?>

<footer class="footer">
    <div class="container">
        <div class="footer-grid">
            <div class="footer-contact">
                <h4><?= e($settings['company_name'] ?? SITE_NAME) ?></h4>
                <p><?= e($settings['address'] ?? '') ?></p>
                <p><?= e($settings['postal_code'] ?? '') ?> <?= e($settings['city'] ?? '') ?></p>
                <p><?= e($settings['email'] ?? '') ?></p>
                <p><?= e($settings['phone'] ?? '') ?></p>
                <div class="footer-social">
                    <?php if (!empty($settings['instagram'])): ?>
                        <a href="https://instagram.com/<?= e(ltrim($settings['instagram'], '@')) ?>" target="_blank" rel="noopener">IG</a>
                    <?php endif; ?>
                    <a href="<?= REL_BASE ?>contact.php">✉</a>
                    <?php if (!empty($settings['phone'])): ?>
                        <a href="tel:<?= e($settings['phone']) ?>">☎</a>
                    <?php endif; ?>
                </div>
            </div>
            <div>
                <h4>Voor bedrijven</h4>
                <ul>
                    <li><a href="<?= REL_BASE ?>boeketten.php">Collectie</a></li>
                    <li><a href="<?= REL_BASE ?>abonnementen.php">Prijzen</a></li>
                    <li><a href="<?= REL_BASE ?>contact.php">Offerte / contact</a></li>
                </ul>
            </div>
            <div>
                <h4>Camporosas</h4>
                <ul>
                    <li><a href="<?= REL_BASE ?>over.php">Over ons</a></li>
                    <li><a href="<?= REL_BASE ?>account.php">Mijn account</a></li>
                    <li><a href="<?= REL_BASE ?>admin/">Beheer</a></li>
                </ul>
            </div>
        </div>
        <div class="footer-bottom">
            <p>&copy; <?= date('Y') ?> <?= e($settings['company_name'] ?? SITE_NAME) ?>. Betalingen via Mollie.</p>
        </div>
    </div>
</footer>

<script>
(function () {
    var nav = document.getElementById('mainNav');
    if (!nav) return;
    var items = nav.querySelectorAll('.nav-item');

    function isDesktopNav() {
        return window.matchMedia('(min-width: 768px)').matches;
    }

    function closeAll(except) {
        items.forEach(function (item) {
            if (item === except) return;
            item.classList.remove('is-open');
            var btn = item.querySelector('.nav-parent');
            if (btn) btn.setAttribute('aria-expanded', 'false');
        });
    }

    items.forEach(function (item) {
        var btn = item.querySelector('.nav-parent');
        if (!btn) return;

        btn.addEventListener('click', function (e) {
            e.preventDefault();
            if (isDesktopNav()) return;
            var open = !item.classList.contains('is-open');
            closeAll(open ? item : null);
            item.classList.toggle('is-open', open);
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        });

        item.addEventListener('mouseenter', function () {
            if (!isDesktopNav()) return;
            item.classList.add('is-open');
            btn.setAttribute('aria-expanded', 'true');
        });
        item.addEventListener('mouseleave', function () {
            if (!isDesktopNav()) return;
            item.classList.remove('is-open');
            btn.setAttribute('aria-expanded', 'false');
        });
    });

    document.addEventListener('click', function (e) {
        if (e.target.closest('.nav-item')) return;
        closeAll(null);
    });
})();

(function () {
    var nodes = document.querySelectorAll('.reveal');
    if (!nodes.length) return;

    function revealIfInView(el) {
        if (el.classList.contains('is-visible')) return true;
        var rect = el.getBoundingClientRect();
        var vh = window.innerHeight || document.documentElement.clientHeight;
        if (rect.bottom <= 0 || rect.top >= vh) return false;
        var visible = Math.min(rect.bottom, vh) - Math.max(rect.top, 0);
        var minPx = Math.min(32, rect.height * 0.12);
        if (visible >= minPx) {
            el.classList.add('is-visible');
            return true;
        }
        return false;
    }

    function revealInView() {
        nodes.forEach(function (n) { revealIfInView(n); });
    }

    window.camporosasRevealInView = revealInView;

    if (!('IntersectionObserver' in window)) {
        nodes.forEach(function (n) { n.classList.add('is-visible'); });
        return;
    }

    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                io.unobserve(entry.target);
            }
        });
    }, { threshold: 0.05, rootMargin: '0px 0px 8% 0px' });

    nodes.forEach(function (n) {
        if (!revealIfInView(n)) io.observe(n);
    });

    window.addEventListener('resize', revealInView, { passive: true });
    window.addEventListener('load', revealInView, { passive: true });
    requestAnimationFrame(function () {
        requestAnimationFrame(revealInView);
    });
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(revealInView);
    }
})();

(function () {
    var header = document.querySelector('.header');
    if (!header) return;
    var timer;

    function syncHeroOffset() {
        document.documentElement.style.setProperty('--theme-bar-h', '0px');
        var hero = document.getElementById('hero');
        if (hero) {
            hero.style.setProperty('--header-offset', header.offsetHeight + 'px');
        }
        if (window.camporosasRevealInView) window.camporosasRevealInView();
    }
    syncHeroOffset();
    window.addEventListener('resize', syncHeroOffset, { passive: true });

    window.addEventListener('scroll', function () {
        if (document.getElementById('mainNav')?.classList.contains('open')) return;
        header.classList.add('header-hidden');
        clearTimeout(timer);
        timer = setTimeout(function () {
            header.classList.remove('header-hidden');
        }, 180);
    }, { passive: true });
})();

(function () {
    var hero = document.getElementById('hero');
    if (!hero) return;
    var track = hero.querySelector('.hero-slides');
    var slides = hero.querySelectorAll('.hero-slide');
    var dots = hero.querySelectorAll('[data-hero-dot]');
    var hint = hero.querySelector('.hero-pan-hint');
    if (!slides.length) return;
    var index = 0;
    var timer;
    var dragging = false;
    var startX = 0;
    var startPos = 50;
    var moved = false;

    function show(i) {
        index = (i + slides.length) % slides.length;
        slides.forEach(function (slide, n) {
            slide.classList.toggle('is-active', n === index);
        });
        dots.forEach(function (dot, n) {
            dot.classList.toggle('is-active', n === index);
        });
    }

    function start() {
        clearInterval(timer);
        timer = setInterval(function () { show(index + 1); }, 5000);
    }

    function stop() {
        clearInterval(timer);
    }

    function setPos(slide, pos) {
        pos = Math.max(0, Math.min(100, pos));
        slide.setAttribute('data-pos', pos.toFixed(1));
        slide.style.backgroundPosition = pos + '% center';
        try {
            localStorage.setItem('camporosas-hero-pos-' + slide.getAttribute('data-slide'), String(pos));
        } catch (e) {}
    }

    // Herstel eerder gekozen posities op dit apparaat
    slides.forEach(function (slide) {
        try {
            var saved = localStorage.getItem('camporosas-hero-pos-' + slide.getAttribute('data-slide'));
            if (saved !== null) setPos(slide, parseFloat(saved));
        } catch (e) {}
    });

    function onDown(clientX) {
        var slide = slides[index];
        if (!slide) return;
        dragging = true;
        moved = false;
        startX = clientX;
        startPos = parseFloat(slide.getAttribute('data-pos') || '50');
        track.classList.add('is-dragging');
        stop();
    }

    function onMove(clientX) {
        if (!dragging) return;
        var slide = slides[index];
        if (!slide) return;
        var dx = clientX - startX;
        if (Math.abs(dx) > 4) moved = true;
        // Sleep naar rechts → beeld naar links (natuurlijk pan-gevoel)
        var delta = (-dx / track.clientWidth) * 100;
        setPos(slide, startPos + delta);
        if (hint) hint.style.opacity = '0';
    }

    function onUp() {
        if (!dragging) return;
        dragging = false;
        track.classList.remove('is-dragging');
        start();
    }

    track.addEventListener('pointerdown', function (e) {
        if (e.button != null && e.button !== 0) return;
        track.setPointerCapture(e.pointerId);
        onDown(e.clientX);
    });
    track.addEventListener('pointermove', function (e) {
        onMove(e.clientX);
    });
    track.addEventListener('pointerup', onUp);
    track.addEventListener('pointercancel', onUp);

    dots.forEach(function (dot) {
        dot.addEventListener('click', function () {
            show(parseInt(dot.getAttribute('data-hero-dot'), 10));
            start();
        });
    });

    if (slides.length > 1) start();
})();
</script>

</body>
</html>

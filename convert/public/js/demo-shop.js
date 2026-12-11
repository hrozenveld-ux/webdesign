(function () {
  var gallery = document.getElementById('shopDemoGallery');
  var catRoot = document.getElementById('shopDemoCats');
  if (!gallery || !catRoot) return;
  catRoot = catRoot.closest('.shop-demo-cats') || catRoot;

  var reduceMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var ANIM_DURATION_MS = 520;
  var REVEAL_DELAY_MIN = 0.3;
  var REVEAL_DELAY_MAX = 0.5;

  function nextRevealDelayMs() {
    var ratio = REVEAL_DELAY_MIN + Math.random() * (REVEAL_DELAY_MAX - REVEAL_DELAY_MIN);
    return Math.round(ANIM_DURATION_MS * ratio);
  }
  var SCROLL_END_MS = 100;
  /** px/ms — boven deze snelheid: geen val tijdens scroll, pas na stilstand */
  var FAST_SCROLL_SPEED = 0.75;

  var fastScrolling = false;
  var scrollEndTimer = null;
  var slowScrollRaf = null;
  var streamTimer = null;
  var streamRunning = false;
  var nextColumn = 0;

  var lastScrollY = 0;
  var lastScrollT = 0;

  function allTiles() {
    return gallery.querySelectorAll('.tile');
  }

  function getColumnCount() {
    var style = window.getComputedStyle(gallery);
    var cc = style.columnCount || style.webkitColumnCount || '2';
    var n = parseInt(cc, 10);
    return n > 0 ? n : 2;
  }

  function getColumnIndex(tile, colCount) {
    var gr = gallery.getBoundingClientRect();
    var tr = tile.getBoundingClientRect();
    var cx = tr.left + tr.width / 2 - gr.left;
    var rel = gr.width > 0 ? cx / gr.width : 0;
    var idx = Math.floor(rel * colCount);
    if (idx < 0) idx = 0;
    if (idx >= colCount) idx = colCount - 1;
    return idx;
  }

  function tileInView(el) {
    if (el.classList.contains('is-hidden')) return false;
    var rect = el.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    if (rect.bottom <= 0 || rect.top >= vh) return false;
    var visible = Math.min(rect.bottom, vh) - Math.max(rect.top, 0);
    if (visible <= 0 || rect.height <= 0) return false;
    return visible / rect.height >= 0.5;
  }

  function isEligible(tile) {
    return (
      !tile.classList.contains('is-hidden') &&
      !tile.classList.contains('tile--landed') &&
      tileInView(tile)
    );
  }

  function nextPendingTile() {
    var colCount = getColumnCount();
    var buckets = [];
    var c;
    for (c = 0; c < colCount; c += 1) buckets.push([]);

    allTiles().forEach(function (tile) {
      if (!isEligible(tile)) return;
      buckets[getColumnIndex(tile, colCount)].push(tile);
    });

    for (c = 0; c < colCount; c += 1) {
      buckets[c].sort(function (a, b) {
        return a.getBoundingClientRect().top - b.getBoundingClientRect().top;
      });
    }

    for (var attempt = 0; attempt < colCount; attempt += 1) {
      var col = (nextColumn + attempt) % colCount;
      if (buckets[col].length) {
        nextColumn = (col + 1) % colCount;
        return buckets[col][0];
      }
    }
    return null;
  }

  function revealTile(tile) {
    requestAnimationFrame(function () {
      tile.classList.add('tile--landed');
    });
  }

  function stopStream() {
    clearTimeout(streamTimer);
    streamTimer = null;
    streamRunning = false;
  }

  function pump() {
    if (fastScrolling) {
      stopStream();
      return;
    }
    if (streamRunning) return;
    var tile = nextPendingTile();
    if (!tile) {
      stopStream();
      return;
    }
    streamRunning = true;
    var delay = nextRevealDelayMs();
    revealTile(tile);
    streamTimer = setTimeout(function () {
      streamTimer = null;
      streamRunning = false;
      pump();
    }, delay);
  }

  function scheduleCheck() {
    if (fastScrolling) return;
    if (streamTimer !== null || streamRunning) return;
    pump();
  }

  function updateScrollMode() {
    if (fastScrolling) {
      gallery.classList.add('is-scrolling');
      stopStream();
    } else {
      gallery.classList.remove('is-scrolling');
      scheduleCheck();
    }
  }

  if (reduceMotion) {
    allTiles().forEach(function (tile) {
      tile.classList.add('tile--landed');
    });
  } else {
    function onScroll() {
      var y = window.scrollY || window.pageYOffset;
      var now = performance.now();
      var speed = 0;

      if (lastScrollT > 0) {
        var dt = now - lastScrollT;
        var dy = Math.abs(y - lastScrollY);
        if (dt > 0) speed = dy / dt;
      }

      lastScrollY = y;
      lastScrollT = now;

      fastScrolling = speed > FAST_SCROLL_SPEED;
      updateScrollMode();

      if (!fastScrolling && !slowScrollRaf) {
        slowScrollRaf = requestAnimationFrame(function () {
          slowScrollRaf = null;
          if (!fastScrolling) scheduleCheck();
        });
      }

      clearTimeout(scrollEndTimer);
      scrollEndTimer = setTimeout(function () {
        fastScrolling = false;
        lastScrollT = 0;
        updateScrollMode();
        scheduleCheck();
      }, SCROLL_END_MS);
    }

    window.addEventListener('scroll', onScroll, { passive: true });

    window.addEventListener('resize', function () {
      if (!fastScrolling) scheduleCheck();
    }, { passive: true });

    function bootReveal() {
      setTimeout(scheduleCheck, 50);
    }
    if (document.readyState === 'complete') {
      bootReveal();
    } else {
      window.addEventListener('load', bootReveal, { once: true });
    }
  }

  catRoot.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-cat]');
    if (!btn) return;
    var cat = btn.getAttribute('data-cat');
    catRoot.querySelectorAll('button[data-cat]').forEach(function (b) {
      b.classList.toggle('is-active', b === btn);
    });
    allTiles().forEach(function (tile) {
      var tileCat = tile.getAttribute('data-category');
      var match =
        cat === 'all' || tileCat === cat || tileCat === 'all' || tile.classList.contains('tile--partner');
      tile.classList.toggle('is-hidden', !match);
    });
    if (!reduceMotion) {
      nextColumn = 0;
      setTimeout(scheduleCheck, 40);
    }
  });
})();
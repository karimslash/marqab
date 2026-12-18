/* MARQAB — hero scroll sequence, reveals, nav */
(function () {
  'use strict';

  var html = document.documentElement;

  /* contact links: address lives in assets/js/config.js */
  var SITE = window.SITE || {};
  if (SITE.contactEmail) {
    [].slice.call(document.querySelectorAll('a[data-contact]')).forEach(function (a) {
      var kind = a.getAttribute('data-contact');
      var subject = kind === 'question' ? (SITE.questionSubject || '') : (SITE.demoSubject || '');
      a.href = 'mailto:' + SITE.contactEmail + (subject ? '?subject=' + encodeURIComponent(subject) : '');
    });
  }
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 700px)').matches;

  /* ---------------------------------------------------------------- nav */
  var nav = document.getElementById('nav');
  function navState() {
    if (!nav) return;
    if (window.scrollY > 60) nav.classList.add('solid');
    else nav.classList.remove('solid');
  }
  navState();

  /* ------------------------------------------------------------ reveals */
  var rvs = [].slice.call(document.querySelectorAll('.rv'));
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rvs.forEach(function (el) { io.observe(el); });
  } else {
    rvs.forEach(function (el) { el.classList.add('in'); });
  }

  /* --------------------------------------------------------------- hero */
  var hero = document.getElementById('hero');
  var canvas = document.getElementById('heroCanvas');
  var heroCopy = document.getElementById('heroCopy');
  var steps = [].slice.call(document.querySelectorAll('.step'));
  var hudSpeed = document.getElementById('hudSpeed');
  var hudLat = document.getElementById('hudLat');
  var hudLon = document.getElementById('hudLon');
  var hudBar = document.getElementById('hudBar');
  var hint = document.getElementById('scrollHint');

  if (!hero || !canvas) return;

  var TOTAL = 100;
  var base = canvas.getAttribute('data-frames') || 'assets/frames/';
  var frames = [];
  var poster = null;
  var current = -1;
  var ctx = canvas.getContext('2d', { alpha: false });

  function url(i) {
    var n = i + 1;
    return base + 'f' + (n < 10 ? '00' : n < 100 ? '0' : '') + n + '.webp';
  }

  function sizeCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (window.innerWidth > 1800) dpr = Math.min(dpr, 1.5);
    var w = canvas.clientWidth || window.innerWidth;
    var h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.imageSmoothingQuality = 'high';
    current = -1;
  }

  function nearest(i) {
    if (frames[i] && frames[i].ok) return frames[i].el;
    for (var d = 1; d < TOTAL; d++) {
      if (frames[i - d] && frames[i - d].ok) return frames[i - d].el;
      if (frames[i + d] && frames[i + d].ok) return frames[i + d].el;
    }
    return poster && poster.ok ? poster.el : null;
  }

  function draw(i) {
    var img = nearest(i);
    if (!img) return;
    var cw = canvas.width, ch = canvas.height;
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    var s = Math.max(cw / iw, ch / ih);
    var dw = iw * s, dh = ih * s;
    ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    current = i;
  }

  function loadFrame(i, prio) {
    if (frames[i]) return;
    var im = new Image();
    var rec = { el: im, ok: false };
    frames[i] = rec;
    im.decoding = 'async';
    if ('fetchPriority' in im) im.fetchPriority = prio ? 'high' : 'low';
    im.onload = function () {
      rec.ok = true;
      if (i === current || current === -1) draw(current < 0 ? 0 : current);
    };
    im.src = url(i);
  }

  /* progressive: coarse pass first, then fill in */
  function preload() {
    var i;
    loadFrame(0, true);
    poster = frames[0];
    for (i = 0; i < TOTAL; i += 8) loadFrame(i, i < 9);
    var delay = 260;
    for (i = 0; i < TOTAL; i++) {
      if (frames[i]) continue;
      (function (idx, d) {
        setTimeout(function () { loadFrame(idx); }, d);
      })(i, delay + i * 22);
    }
  }

  var lastP = -1;

  function progress() {
    var rect = hero.getBoundingClientRect();
    var h = hero.offsetHeight - window.innerHeight;
    if (h <= 0) return 0;
    var p = (-rect.top) / h;
    return p < 0 ? 0 : p > 1 ? 1 : p;
  }

  function pad(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }

  function paint(p) {
    var idx = Math.round(p * (TOTAL - 1));
    if (idx !== current) draw(idx);

    if (heroCopy) {
      var o = 1;
      if (p > 0.14) o = Math.max(0, 1 - (p - 0.14) / 0.16);
      heroCopy.style.opacity = o.toFixed(3);
      heroCopy.style.transform = 'translateY(' + (-p * 26).toFixed(1) + 'px)';
      heroCopy.style.pointerEvents = o > 0.6 ? 'auto' : 'none';
    }

    for (var s = 0; s < steps.length; s++) {
      var el = steps[s];
      var from = parseFloat(el.getAttribute('data-from'));
      var to = parseFloat(el.getAttribute('data-to'));
      var on = p >= from && p <= to;
      el.classList.toggle('on', on);
    }

    if (hint) hint.style.opacity = p > 0.02 ? '0' : '1';

    if (hudSpeed) {
      var sp = Math.round(70 + Math.sin(p * 9) * 14 + p * 10);
      hudSpeed.textContent = sp + ' km/h';
      hudLat.textContent = (24.7136 + p * 0.086).toFixed(4);
      hudLon.textContent = (46.6753 + p * 0.132).toFixed(4);
      hudBar.style.width = (p * 100).toFixed(1) + '%';
    }
  }

  var ticking = false;
  function onScroll() {
    navState();
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var p = progress();
      if (Math.abs(p - lastP) > 0.0004) { lastP = p; paint(p); }
    });
  }

  /* debug / screenshot hook: ?scroll=<px> */
  var q = new URLSearchParams(location.search);
  if (q.has('scroll')) {
    var y = parseInt(q.get('scroll'), 10) || 0;
    window.addEventListener('load', function () {
      window.scrollTo(0, y);
      var p = progress();
      paint(p);
    });
  }

  if (reduce || small) {
    html.classList.add('motion-off');
    var stage = canvas.parentNode;
    canvas.style.display = 'none';
    stage.style.backgroundImage = 'url("' + url(0) + '")';
    stage.style.backgroundSize = 'cover';
    stage.style.backgroundPosition = 'center';
    window.addEventListener('scroll', navState, { passive: true });
    return;
  }

  sizeCanvas();
  preload();
  paint(progress());
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () {
    sizeCanvas();
    draw(Math.round(progress() * (TOTAL - 1)));
  });
  window.addEventListener('orientationchange', function () {
    setTimeout(function () { sizeCanvas(); draw(Math.round(progress() * (TOTAL - 1))); }, 240);
  });
})();

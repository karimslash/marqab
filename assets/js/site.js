/* DARB — hero sequence, page motion, reveals, nav */
(function () {
  'use strict';

  var html = document.documentElement;
  // header fit: never wrap a label; drop the lowest-priority items into the menu first
  (function () {
    var nav = document.querySelector('.nav');
    var inner = nav && nav.querySelector('.nav-in');
    if (!nav || !inner) return;
    var STEPS = ['fit-1', 'fit-2', 'fit-3', 'fit-4'];
    function overflow() { return inner.scrollWidth - inner.clientWidth > 1; }
    function fit() {
      nav.classList.remove.apply(nav.classList, STEPS);
      for (var i = 0; i < STEPS.length; i++) {
        if (!overflow()) break;
        nav.classList.add(STEPS[i]);
      }
      // burger must be reachable whenever the inline links are gone
      if (nav.classList.contains('fit-4') || window.innerWidth < 1000) {
        nav.classList.add('needs-burger');
      } else {
        nav.classList.remove('needs-burger');
      }
    }
    window.__fitNav = fit;
    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit).catch(function () {});
    window.addEventListener('load', fit);
    setTimeout(fit, 250);
    setTimeout(fit, 900);
  })();

  // mobile menu
  var burger = document.querySelector('[data-burger]');
  var sheet = document.getElementById('navsheet');
  function closeMenu() {
    if (!sheet || !burger) return;
    sheet.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
  }
  if (burger && sheet) {
    burger.addEventListener('click', function () {
      var open = sheet.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    Array.prototype.forEach.call(sheet.querySelectorAll('a'), function (a) {
      a.addEventListener('click', function () { setTimeout(closeMenu, 120); });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
    document.addEventListener('click', function (e) {
      if (!sheet.classList.contains('open')) return;
      if (sheet.contains(e.target) || burger.contains(e.target)) return;
      closeMenu();
    });
    window.addEventListener('resize', function () { if (window.innerWidth >= 1000) closeMenu(); });
  }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.matchMedia('(max-width: 700px)').matches;

  /* -------------------------------------------------- links from config */
  var SITE = window.SITE || {};

  if (SITE.contactEmail) {
    [].slice.call(document.querySelectorAll('a[data-contact]')).forEach(function (a) {
      var kind = a.getAttribute('data-contact');
      var subject = kind === 'question' ? (SITE.questionSubject || '') : (SITE.demoSubject || '');
      a.href = 'mailto:' + SITE.contactEmail + (subject ? '?subject=' + encodeURIComponent(subject) : '');
    });
  }

  if (SITE.appUrl) {
    [].slice.call(document.querySelectorAll('a[data-app]')).forEach(function (a) {
      a.href = SITE.appUrl;
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }

  /* ---------------------------------------------------------------- nav */
  var nav = document.getElementById('nav');
  function navState() {
    if (!nav) return;
    if (window.scrollY > 60) nav.classList.add('solid');
    else nav.classList.remove('solid');
  }
  navState();

  /* ------------------------------------------------------------ reveals */
  [].slice.call(document.querySelectorAll('[data-stagger]')).forEach(function (g) {
    [].slice.call(g.children).forEach(function (c, i) { c.style.setProperty('--i', i); });
  });

  ['.dash .pin', '.dash .vrow', '.dash .dash-foot span'].forEach(function (sel) {
    [].slice.call(document.querySelectorAll(sel)).forEach(function (el, i) {
      el.style.setProperty('--i', i);
    });
  });

  var rvs = [].slice.call(document.querySelectorAll('.rv, .dash'));
  function markIn(el) { el.classList.add('in'); }
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { markIn(e.target); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rvs.forEach(function (el) { io.observe(el); });
  } else {
    rvs.forEach(markIn);
  }

  /* ----------------------------------------------------------- counters */
  var arDigits = '٠١٢٣٤٥٦٧٨٩';
  var isAr = html.getAttribute('lang') === 'ar';

  function localize(str) {
    if (!isAr) return str;
    return str.replace(/[0-9]/g, function (d) { return arDigits[+d]; }).replace(/,/g, '٬');
  }

  function render(el, v) {
    var dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var s = dec ? v.toFixed(dec) : String(Math.round(v));
    s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    el.textContent = localize(s) + (el.getAttribute('data-suffix') || '');
  }

  var counters = [].slice.call(document.querySelectorAll('[data-count]'));

  function runCount(el) {
    var to = parseFloat(el.getAttribute('data-count')) || 0;
    if (reduce) { render(el, to); return; }
    var t0 = 0;
    var dur = 1100;
    render(el, 0);
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      render(el, to * e);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  if (counters.length) {
    if ('IntersectionObserver' in window) {
      var cio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); }
        });
      }, { threshold: 0.6 });
      counters.forEach(function (el) { cio.observe(el); });
    } else {
      counters.forEach(function (el) { render(el, parseFloat(el.getAttribute('data-count')) || 0); });
    }
  }

  /* ----------------------------------------------------------- parallax */
  var para = [].slice.call(document.querySelectorAll('[data-parallax]'));
  var paraTick = false;

  function parallax() {
    paraTick = false;
    var vh = window.innerHeight;
    for (var i = 0; i < para.length; i++) {
      var el = para[i];
      var r = el.getBoundingClientRect();
      if (r.bottom < -240 || r.top > vh + 240) continue;
      var mid = r.top + r.height / 2;
      var d = (mid - vh / 2) / vh;
      var amt = parseFloat(el.getAttribute('data-parallax')) || 0;
      el.style.transform = 'translate3d(0,' + (-d * amt * vh).toFixed(1) + 'px,0)';
    }
  }

  function askParallax() {
    if (reduce || !para.length || paraTick) return;
    paraTick = true;
    requestAnimationFrame(parallax);
  }

  if (para.length && !reduce) {
    askParallax();
    window.addEventListener('scroll', askParallax, { passive: true });
    window.addEventListener('resize', askParallax);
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
  var trail = document.getElementById('heroTrail');

  if (!hero || !canvas) return;

  var smBase = canvas.getAttribute('data-frames-sm');
  var avifBase = canvas.getAttribute('data-frames-avif');
  var fv = canvas.getAttribute('data-fv');
  var webpBase = canvas.getAttribute('data-frames') || 'assets/frames/';
  var base = (small && smBase) ? smBase : webpBase;
  var ext = '.webp';
  var TOTAL = parseInt((small && smBase ? canvas.getAttribute('data-total-sm') : canvas.getAttribute('data-total')) || '36', 10) || 36;
  var frames = [];
  var poster = null;
  var current = -1;
  var ctx = canvas.getContext('2d', { alpha: false });

  /* HUD acquires a fix on load, then the scroll drives it */
  var hudReady = false;
  if (hudSpeed && !reduce) {
    var ht0 = 0;
    requestAnimationFrame(function hudTick(ts) {
      if (hudReady) return;
      if (!ht0) ht0 = ts;
      var k = Math.min(1, (ts - ht0) / 1500);
      var e = 1 - Math.pow(1 - k, 3);
      hudSpeed.textContent = Math.round(70 * e) + ' km/h';
      hudLat.textContent = (24.7136 * e).toFixed(4);
      hudLon.textContent = (46.6753 * e).toFixed(4);
      if (hudBar) hudBar.style.width = (e * 3).toFixed(1) + '%';
      if (k < 1) requestAnimationFrame(hudTick);
    });
  }

  function url(i) {
    var n = i + 1;
    return base + 'f' + (n < 10 ? '00' : n < 100 ? '0' : '') + n + ext + (fv ? '?v=' + fv : '');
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

  /* each device loads its own pre-sized set: 36 frames on desktop, 22 on phones */
  function wanted() { return true; }

  function loadFrame(i, prio) {
    if (frames[i] || !wanted(i)) return;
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
    if (trail) trail.style.width = (p * 100).toFixed(2) + '%';

    if (hudSpeed) {
      if (p > 0.004) hudReady = true;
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

  if (reduce) {
    html.classList.add('motion-off');
    Array.prototype.forEach.call(document.querySelectorAll('.demo-video'), function (v) {
      v.autoplay = false;
      v.removeAttribute('autoplay');
      v.controls = true;
      try { v.pause(); } catch (e) {}
    });
    var stage = canvas.parentNode;
    canvas.style.display = 'none';
    stage.style.backgroundImage = 'url("' + url(0) + '")';
    stage.style.backgroundSize = 'cover';
    stage.style.backgroundPosition = 'center';
    window.addEventListener('scroll', navState, { passive: true });
    return;
  }

  sizeCanvas();
  if (small) {
    /* phones get one still and no sequence: the CSS paints it, nothing to preload */
    poster = null;
  } else {
    /* AVIF first where the browser can decode it, WebP beside it */
    var probe = new Image();
    probe.onload = function () { if (avifBase) { base = avifBase; ext = '.avif'; } preload(); paint(progress()); };
    probe.onerror = function () { preload(); paint(progress()); };
    probe.src = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAIQAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAQAAAAEAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAKW1kYXQSAAoIGAAGiAhoNCAyExxHh4Xd0000wsbAAJA2IJvX65w=';
  }
  paint(progress());
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () {
    sizeCanvas();
    draw(Math.round(progress() * (TOTAL - 1)));
    askParallax();
  });
  window.addEventListener('orientationchange', function () {
    setTimeout(function () { sizeCanvas(); draw(Math.round(progress() * (TOTAL - 1))); }, 240);
  });
})();

/* route scene */
(function () {
  var scene = document.getElementById('routeScene');
  if (!scene) return;
  var draw = document.getElementById('rsDraw');
  var car = document.getElementById('rsCar');
  if (!draw || !car || !draw.getTotalLength) return;
  var len = 0;
  try { len = draw.getTotalLength(); } catch (e) { return; }
  if (!len) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ticking = false, arrived = false;
  draw.style.strokeDasharray = len + ' ' + len;
  draw.style.strokeDashoffset = len;

  function place(q) {
    var at = len * q;
    var a = draw.getPointAtLength(at);
    var b = draw.getPointAtLength(Math.min(len, at + 2));
    var ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    car.setAttribute('transform', 'translate(' + a.x.toFixed(1) + ',' + a.y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')');
    draw.style.strokeDashoffset = (len * (1 - q)).toFixed(1);
    if (!arrived && q > 0.93) { arrived = true; scene.classList.add('arrived'); }
  }

  function frame() {
    ticking = false;
    var r = scene.getBoundingClientRect();
    var vh = window.innerHeight || 800;
    var q = ((vh - r.top) / (vh + r.height) - 0.12) / 0.62;
    place(q < 0 ? 0 : q > 1 ? 1 : q);
  }
  function ask() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  if (reduce) { place(1); }
  else {
    frame();
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
  }
})();

/* demo video: desktop loops it, phones hold the poster until a tap */
(function () {
  var v = document.querySelector('.demo-video');
  var btn = document.querySelector('.demo-play');
  if (!v) return;
  var small = window.matchMedia('(max-width: 700px)').matches;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!small && !reduce) {
    v.preload = 'auto';
    var play = v.play();
    if (play && play.catch) play.catch(function () {});
    return;
  }
  if (btn) {
    btn.addEventListener('click', function () {
      v.preload = 'auto';
      v.muted = true;
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
      btn.classList.add('gone');
    });
    v.addEventListener('playing', function () { btn.classList.add('gone'); });
  }
})();

/* FLEXA blog — Konsept 10 "Modüler cephe" */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hasGsap = !!(window.gsap && window.Flip && window.ScrollTrigger);
  var animate = !reduce && hasGsap;

  if (!animate) root.classList.remove('anim');
  window.__cepheReady = true;
  if (hasGsap) gsap.registerPlugin(ScrollTrigger, Flip);

  var cephe = document.querySelector('.cephe');
  var posts = Array.prototype.slice.call(document.querySelectorAll('.post'));
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip'));
  var countEls = document.querySelectorAll('[data-count]');
  var status = document.querySelector('[data-status]');

  /* ---------- Plaka: özet, üzerine gelince açılır ---------- */
  function measurePlates() {
    posts.forEach(function (p) {
      var plate = p.querySelector('.plate');
      var more = p.querySelector('.plate-more');
      var hide = (fine && !reduce && more.offsetParent !== null) ? more.offsetHeight + (parseFloat(getComputedStyle(plate).rowGap) || 0) : 0;
      plate.style.setProperty('--hide', hide + 'px');
    });
  }
  measurePlates();
  var rT;
  window.addEventListener('resize', function () { clearTimeout(rT); rT = setTimeout(measurePlates, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measurePlates);

  /* ---------- Süzgeç: seçilen yazı ana modüle geçer, diğerleri camlaşır ---------- */
  var DEFAULT = { '03': 'h', '02': 'b', '01': 'c' };
  var current = 'all';

  function layoutFor(cat) {
    var map = Object.assign({}, DEFAULT);
    if (cat === 'all') return map;
    var sel = posts.filter(function (p) { return p.dataset.cat === cat; })[0];
    if (!sel) return map;
    var id = sel.dataset.post, from = DEFAULT[id];
    Object.keys(map).forEach(function (k) { if (map[k] === 'h') map[k] = from; });
    map[id] = 'h';
    return map;
  }

  function applyState(cat, map) {
    var shown = 0;
    posts.forEach(function (p) {
      p.classList.remove('slot-h', 'slot-b', 'slot-c');
      p.classList.add('slot-' + map[p.dataset.post]);
      var on = cat === 'all' || p.dataset.cat === cat;
      p.classList.toggle('is-glassed', !on);
      p.querySelector('.post-link').setAttribute('tabindex', on ? '0' : '-1');
      p.setAttribute('aria-hidden', on ? 'false' : 'true');
      if (on) shown++;
    });
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.filter === cat)); });
    Array.prototype.forEach.call(countEls, function (el) { el.textContent = shown; });
    var label = chips.filter(function (c) { return c.dataset.filter === cat; })[0].textContent;
    status.textContent = shown + ' yazı gösteriliyor' + (cat === 'all' ? '.' : ': ' + label + '.');
    measurePlates();
  }

  var busy = null;
  function setFilter(cat) {
    if (cat === current) return;
    current = cat;
    var map = layoutFor(cat);
    if (!animate) { applyState(cat, map); return; }

    if (busy) busy.progress(1);
    var plates = posts.map(function (p) { return p.querySelector('.plate'); });
    var glassOn = posts.map(function (p) { return p.querySelector('.glass-over'); });
    var wasGlassed = posts.map(function (p) { return p.classList.contains('is-glassed'); });

    var tl = gsap.timeline({ onComplete: function () { busy = null; gsap.set(plates, { clearProps: 'opacity' }); } });
    busy = tl;
    tl.to(plates, { opacity: 0, duration: 0.18, ease: 'power1.out' });
    tl.add(function () {
      var state = Flip.getState(posts);
      applyState(cat, map);
      // camlaşma: tabandan yukarı "giyinir" / soyunur
      posts.forEach(function (p, i) {
        var g = glassOn[i], now = p.classList.contains('is-glassed');
        if (now !== wasGlassed[i]) {
          gsap.fromTo(g, { clipPath: now ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 0% 0%)' },
            { clipPath: now ? 'inset(0% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)', duration: 0.9, ease: 'expo.inOut', delay: 0.05 + i * 0.06,
              onComplete: function () { gsap.set(g, { clearProps: 'clipPath' }); } });
        }
      });
      Flip.from(state, { duration: 0.9, ease: 'expo.inOut', absolute: true, zIndex: 8 });
    });
    tl.to(plates, { opacity: 1, duration: 0.35, ease: 'power2.out', stagger: 0.05 }, '+=0.82');
  }

  chips.forEach(function (c) {
    c.addEventListener('click', function () { setFilter(c.dataset.filter); });
  });

  /* ---------- Bülten (taslak) ---------- */
  var form = document.querySelector('.news-form');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var input = form.querySelector('input');
    var msg = form.querySelector('.news-msg');
    if (!input.value || !input.checkValidity()) { msg.textContent = 'Geçerli bir e-posta yazın.'; input.focus(); return; }
    msg.textContent = 'Teşekkürler. (Taslak: kayıt gönderilmedi.)';
    input.value = '';
  });

  if (!animate) return;

  /* ---------- Lenis ---------- */
  if (window.Lenis) {
    var lenis = new Lenis({ lerp: 0.11, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      var id = a.getAttribute('href');
      if (id === '#cephe') a.addEventListener('click', function (e) { e.preventDefault(); lenis.scrollTo(id, { offset: -24 }); document.querySelector(id).querySelector('a').focus({ preventScroll: true }); });
    });
  }

  /* ---------- Açılış: cephe giyinir ---------- */
  var mods = Array.prototype.slice.call(cephe.querySelectorAll('.mod'));
  var dresses = Array.prototype.slice.call(cephe.querySelectorAll('.dress'));
  var cRect = cephe.getBoundingClientRect();
  // sıra: soldan sağa, alttan yukarı hissi için x konumuna göre
  dresses.sort(function (a, b) {
    var ra = a.parentNode.closest('.mod').getBoundingClientRect(), rb = b.parentNode.closest('.mod').getBoundingClientRect();
    return (ra.left - rb.left) || (rb.top - ra.top);
  });
  var fills = cephe.querySelectorAll('.glass-fill .glass-streak, .glass-over .glass-streak');

  var intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
  intro
    .to('.intro .line-in', { y: 0, duration: 1.3, stagger: 0.09 })
    .to('.intro .reveal-fade', { opacity: 1, duration: 0.8, stagger: 0.06, ease: 'power2.out' }, 0.35)
    .to(cephe, { clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'expo.inOut' }, 0.25)
    .fromTo(fills, { xPercent: -30 }, { xPercent: 0, duration: 1.6, ease: 'power3.out' }, 0.6)
    .to(dresses, { clipPath: 'inset(0% 0 0 0)', duration: 1.15, ease: 'expo.inOut', stagger: 0.085,
    }, 0.85)
    .fromTo('.dims-bar i', { scaleX: 0 }, { scaleX: 1, duration: 1, stagger: 0.08, ease: 'expo.out', clearProps: 'transform' }, 1.5)
    .to('.dim-v', { opacity: 1, duration: 0.8, ease: 'power2.out' }, 1.2);

  /* ---------- Ölçü çizgileri ---------- */
  gsap.timeline({ scrollTrigger: { trigger: '.dim-h', start: 'top bottom-=40', once: true } })
    .to('.dim-h-end', { opacity: 1, duration: 0.4 }, 0)
    .to('.dim-h-line', { scaleX: 1, duration: 1.2, ease: 'expo.inOut' }, 0.1)
    .to('.dim-h-label', { opacity: 1, duration: 0.5 }, 0.7);

  /* ---------- Görsel paralaksı (modül içinde) ---------- */
  posts.forEach(function (p) {
    var img = p.querySelector('.post-media img');
    gsap.fromTo(img, { yPercent: -10 }, { yPercent: 0, ease: 'none',
      scrollTrigger: { trigger: p, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---------- Cam yansıması imleçle kayar ---------- */
  if (fine) {
    var rx = gsap.quickTo(cephe, '--rx', { duration: 0.9, ease: 'power3.out' });
    cephe.addEventListener('pointermove', function (e) {
      var r = cephe.getBoundingClientRect();
      rx(((e.clientX - r.left) / r.width - 0.5) * 2);
    });
    cephe.addEventListener('pointerleave', function () { rx(0); });
  }

  /* ---------- "Oku →" imleç etiketi ---------- */
  if (fine) {
    var tag = document.querySelector('.cursor-tag');
    gsap.set(tag, { xPercent: 0, yPercent: 0 });
    var qx = gsap.quickTo(tag, 'x', { duration: 0.35, ease: 'power3.out' });
    var qy = gsap.quickTo(tag, 'y', { duration: 0.35, ease: 'power3.out' });
    var first = true;
    window.addEventListener('pointermove', function (e) {
      if (first) { gsap.set(tag, { x: e.clientX + 18, y: e.clientY + 18 }); first = false; }
      qx(e.clientX + 18); qy(e.clientY + 18);
    }, { passive: true });
    posts.forEach(function (p) {
      p.addEventListener('pointerenter', function () {
        if (p.classList.contains('is-glassed')) return;
        gsap.to(tag, { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(2)' });
      });
      p.addEventListener('pointerleave', function () { gsap.to(tag, { opacity: 0, scale: 0.6, duration: 0.25 }); });
    });
  }

  /* ---------- Ürün bölümü ---------- */
  gsap.to('.product .line-in', { y: 0, duration: 1.2, stagger: 0.09, ease: 'expo.out',
    scrollTrigger: { trigger: '.product', start: 'top 75%', once: true } });
  gsap.to('.product-fig', { clipPath: 'inset(0 0% 0 0)', duration: 1.6, ease: 'expo.inOut',
    scrollTrigger: { trigger: '.product-fig', start: 'top 85%', once: true } });
})();

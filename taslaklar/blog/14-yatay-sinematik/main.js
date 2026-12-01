/* Konsept 14 — Yatay sinematik.
   Hareket yalnız html.m varken (JS + GSAP + reduce değil). Süzgeç her durumda çalışır. */
(() => {
  const d = document, root = d.documentElement;
  const hasG = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (!hasG) root.classList.remove('m');
  const M = root.classList.contains('m') && hasG;
  window.__s14 = 1;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const reel = $('.reel'), stage = $('.stage'), track = $('.track');
  const items = $$('.track > .it');
  const hudBar = $('.hud-bar i'), cCur = $('[data-cur]'), cTot = $('[data-tot]');
  const bPrev = $('[data-prev]'), bNext = $('[data-next]');
  const live = $('[data-live]');

  /* ---------- Lenis ---------- */
  let lenis = null;
  if (M) {
    gsap.registerPlugin(ScrollTrigger);
    if (typeof window.Lenis !== 'undefined') {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
  }
  const scrollY = () => (lenis ? lenis.scroll : window.scrollY);
  const scrollToY = (y, opts = {}) => {
    if (lenis) lenis.scrollTo(y, Object.assign({ duration: 1.2, easing: t => 1 - Math.pow(1 - t, 4), force: true }, opts));
    else window.scrollTo({ top: y, behavior: opts.immediate || !M ? 'auto' : 'smooth' });
  };
  $$('a[href^="#"]').forEach(a => {
    const id = a.getAttribute('href');
    if (id.length < 2) return a.addEventListener('click', e => e.preventDefault());
    a.addEventListener('click', e => {
      const el = $(id); if (!el) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(el, { duration: 1.4 }); else el.scrollIntoView({ behavior: M ? 'smooth' : 'auto' });
    });
  });

  /* ---------- Açılış ---------- */
  if (M) {
    const h1 = $('.hero-t');
    h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim());
    $$('.ln', h1).forEach(ln => {
      ln.setAttribute('aria-hidden', 'true');
      ln.innerHTML = [...ln.textContent].map(c => c === ' ' ? ' ' : `<span class="ch">${c}</span>`).join('');
    });
    const chars = $$('.ch', h1);
    const img = $('.hero-zoom img');
    gsap.set(chars, { y: 0, yPercent: 110 });
    root.classList.remove('m'); // başlangıç durumları artık GSAP'te
    gsap.set('[data-in]', { autoAlpha: 0, y: 18 });
    const tl = gsap.timeline({ delay: 0.15 });
    tl.fromTo(img, { scale: 1.02 }, { scale: 1.12, duration: 14, ease: 'sine.out' }, 0)
      .to(chars, { yPercent: 0, duration: 1.25, ease: 'expo.out', stagger: 0.04 }, 0.1)
      .to('[data-in]', { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', stagger: 0.08 }, 0.7)
      .fromTo('.hero-line i', { scaleX: 0 }, { scaleX: 1, duration: 1.6, ease: 'expo.inOut' }, 0.2);

    // kaydırınca: görsel itilir, başlık yükselir, çizgi geri çekilir
    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
      .to('.hero-zoom', { yPercent: 14, scale: 1.08, ease: 'none' }, 0)
      .to('.hero-in', { yPercent: -18, autoAlpha: 0.15, ease: 'none' }, 0)
      .fromTo('.hero-line i', { scaleX: 1, transformOrigin: 'right' }, { scaleX: 0, ease: 'none', immediateRender: false }, 0);
  }

  /* ---------- Süzgeç ---------- */
  let filter = 'all';
  const visible = () => items.filter(li => !li.hidden);
  const cards = () => visible().filter(li => li.classList.contains('it-card'));
  function applyVisibility() {
    items.forEach(li => { const g = li.dataset.g; li.hidden = !(g === '*' || filter === 'all' || g === filter); });
    const n = cards().length;
    $('[data-count]').textContent = n;
    cTot.textContent = String(n).padStart(2, '0');
    live.textContent = n === 1 ? '1 yazı gösteriliyor' : n + ' yazı gösteriliyor';
  }
  $$('.pill[data-f]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.f === filter) return;
    $$('.pill[data-f]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    filter = b.dataset.f;
    rebuild();
  }));

  function rebuild() {
    if (!M || mode === 'static') {
      applyVisibility();
      return;
    }
    const out = visible();
    gsap.killTweensOf(out);
    gsap.to(out, {
      autoAlpha: 0, x: -70, duration: 0.38, ease: 'power2.in', stagger: 0.025,
      onComplete: () => {
        applyVisibility();
        if (mode === 'hz') {
          ScrollTrigger.refresh();
          if (st && scrollY() > st.start + 2) scrollToY(st.start, { immediate: true });
        } else stage.scrollLeft = 0;
        measure(); fx(true);
        gsap.fromTo(visible(), { autoAlpha: 0, x: 120 }, { autoAlpha: 1, x: 0, duration: 1.1, ease: 'expo.out', stagger: 0.07, clearProps: 'transform,opacity,visibility' });
      }
    });
  }

  /* ---------- Ölçüm + kare başı efektler ---------- */
  let cache = [], vw = innerWidth, lastX = null, active = -1;
  function measure() {
    vw = stage.clientWidth || innerWidth;
    cache = visible().map(li => ({
      li,
      kind: li.classList.contains('it-card') ? 'card' : li.classList.contains('it-scene') ? 'scene' : li.classList.contains('it-dim') ? 'dim' : 'text',
      c: li.offsetLeft + li.offsetWidth / 2,
      inner: $('.card-in', li),
      img: $('.card-img img, .scene-in img:not(.contain)', li),
      num: $('.dim-n', li),
      line: $('.dim-l i', li)
    }));
    lastX = null;
  }
  const maxX = () => Math.max(0, track.scrollWidth - stage.clientWidth);
  const curX = () => mode === 'hz' ? (gsap.getProperty(track, 'x') || 0) : -stage.scrollLeft;

  function fx(force) {
    if (mode === 'static') return;
    const x = curX();
    if (!force && lastX !== null && Math.abs(x - lastX) < 0.1) return;
    lastX = x;
    const k = mode === 'hz' ? 1 : 0.55;
    let best = Infinity, bi = 0, ci = 0;
    for (const o of cache) {
      const dn = (o.c + x - vw / 2) / vw;
      const a = Math.min(1, Math.abs(dn) * 1.2);
      if (o.kind === 'card') {
        o.inner.style.transform = `scale(${(1 - a * 0.16 * k).toFixed(4)})`;
        o.inner.style.opacity = (1 - a * 0.6 * k).toFixed(3);
        if (o.img) o.img.style.transform = `translate3d(${(-dn * 7).toFixed(3)}%,0,0)`;
        if (Math.abs(dn) < best) { best = Math.abs(dn); bi = ci; }
        ci++;
      } else if (o.kind === 'scene') {
        if (o.img) o.img.style.transform = `translate3d(${(-dn * 6).toFixed(3)}%,0,0)`;
        o.li.style.opacity = (1 - a * 0.45).toFixed(3);
      } else if (o.kind === 'dim') {
        o.num.style.transform = `translate3d(${(dn * -90 * k).toFixed(1)}px,0,0)`;
        o.line.style.transform = `scaleX(${clamp(1.25 - Math.abs(dn) * 1.6, 0, 1).toFixed(3)})`;
      }
    }
    const mx = maxX();
    hudBar.style.transform = `scaleX(${mx ? clamp(-x / mx, 0, 1).toFixed(4) : 0})`;
    if (bi !== active) { active = bi; cCur.textContent = String(bi + 1).padStart(2, '0'); }
    bPrev.disabled = -x < 4;
    bNext.disabled = -x > mx - 4;
  }

  /* ---------- Karta git ---------- */
  function gotoCard(dir) {
    measure();
    const list = cache.filter(o => o.kind === 'card');
    if (!list.length) return;
    const x = (pendX !== null && performance.now() - pendT < 900) ? pendX : curX(), mid = vw / 2 - x; // ekran ortasının iz üzerindeki yeri
    let target;
    if (dir > 0) target = list.find(o => o.c > mid + 24);
    else target = [...list].reverse().find(o => o.c < mid - 24);
    if (!target) { // uçlara git
      if (dir > 0) return goX(-maxX());
      return goX(0);
    }
    goX(vw / 2 - target.c);
  }
  let pendX = null, pendT = 0;
  function goX(x) {
    x = clamp(x, -maxX(), 0);
    pendX = x; pendT = performance.now();
    if (mode === 'hz' && st) scrollToY(st.start - x);
    else if (mode === 'strip') {
      stage.style.scrollSnapType = 'none';
      gsap.killTweensOf(stage);
      gsap.to(stage, { scrollLeft: -x, duration: 0.9, ease: 'expo.out', onComplete: () => { stage.style.scrollSnapType = ''; } });
    }
  }
  function gotoEl(li) {
    const o = cache.find(c => c.li === li); if (o) goX(vw / 2 - o.c);
  }
  bPrev.addEventListener('click', () => gotoCard(-1));
  bNext.addEventListener('click', () => gotoCard(1));

  d.addEventListener('keydown', e => {
    if (mode === 'static' || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
    const r = reel.getBoundingClientRect();
    if (r.top > innerHeight * 0.5 || r.bottom < innerHeight * 0.5) return;
    e.preventDefault();
    gotoCard(e.key === 'ArrowRight' ? 1 : -1);
  });
  track.addEventListener('focusin', e => {
    if (mode === 'static') return;
    const li = e.target.closest('.it'); if (!li) return;
    stage.scrollLeft = mode === 'hz' ? 0 : stage.scrollLeft;
    if (mode === 'hz' && st && (scrollY() < st.start || scrollY() > st.end)) scrollToY(st.start, { immediate: true });
    gotoEl(li);
  });
  track.addEventListener('dragstart', e => e.preventDefault());

  /* ---------- Sürükleme (masaüstü) ---------- */
  let drag = null, suppress = false;
  stage.addEventListener('pointerdown', e => {
    if (mode !== 'hz' || e.pointerType !== 'mouse' || e.button !== 0 || !st) return;
    if (scrollY() < st.start - 2 || scrollY() > st.end + 2) return;
    drag = { x0: e.clientX, y0: scrollY(), moved: false, s: [{ t: performance.now(), x: e.clientX }] };
    cursor && cursor.classList.add('is-down');
  });
  addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x0;
    if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; stage.classList.add('dragging'); }
    if (!drag.moved) return;
    drag.s.push({ t: performance.now(), x: e.clientX });
    if (drag.s.length > 6) drag.s.shift();
    scrollToY(clamp(drag.y0 - dx * 1.15, st.start, st.end), { immediate: true });
  });
  addEventListener('pointerup', () => {
    if (!drag) return;
    cursor && cursor.classList.remove('is-down');
    if (drag.moved) {
      suppress = true; setTimeout(() => { suppress = false; }, 60);
      const s = drag.s, a = s[0], b = s[s.length - 1];
      const v = clamp((b.x - a.x) / Math.max(16, b.t - a.t), -2.5, 2.5); // px/ms
      const y = clamp(scrollY() - v * 320, st.start, st.end);
      scrollToY(y, { duration: 1 });
    }
    stage.classList.remove('dragging');
    drag = null;
  });
  stage.addEventListener('click', e => { if (suppress) { e.preventDefault(); e.stopPropagation(); } }, true);

  /* ---------- İmleç ---------- */
  let cursor = null;
  if (M && fine) {
    cursor = $('.cur');
    const txt = $('.cur-t', cursor);
    root.classList.add('has-cur');
    const qx = gsap.quickTo(cursor, 'x', { duration: 0.45, ease: 'power3' });
    const qy = gsap.quickTo(cursor, 'y', { duration: 0.45, ease: 'power3' });
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { qx(e.clientX); qy(e.clientY); } }, { passive: true });
    const setState = (card, inStage) => {
      cursor.classList.toggle('is-card', card);
      cursor.classList.toggle('is-drag', !card && inStage && mode === 'hz');
      txt.textContent = card ? 'Oku' : 'Sürükle';
    };
    d.addEventListener('pointerover', e => {
      const t = e.target;
      setState(!!t.closest('[data-card]'), !!t.closest('.stage'));
    });
    d.documentElement.addEventListener('pointerleave', () => setState(false, false));
  }

  /* ---------- Kurulum: hz / strip / static ---------- */
  let mode = 'static', tween = null, st = null;
  const wantHz = () => M && fine && innerWidth >= 900 && innerHeight >= 560;

  function teardown() {
    if (tween) { tween.scrollTrigger && tween.scrollTrigger.kill(true); tween.kill(); tween = null; st = null; }
    gsap.set(track, { clearProps: 'transform' });
    $$('.card-in, .card-img img, .scene-in img, .dim-n, .dim-l i, .it-scene', track).forEach(el => { el.style.transform = ''; el.style.opacity = ''; });
    root.classList.remove('hz', 'strip');
    stage.removeEventListener('scroll', onStripScroll);
  }
  function onStripScroll() { fx(); }

  function setup() {
    applyVisibility();
    if (!M) { mode = 'static'; return; }
    teardown();
    if (wantHz()) {
      mode = 'hz';
      root.classList.add('hz');
      tween = gsap.to(track, {
        x: () => -maxX(), ease: 'none',
        scrollTrigger: {
          trigger: reel, pin: true, start: 'top top', end: () => '+=' + maxX(),
          scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1
        }
      });
      st = tween.scrollTrigger;
    } else {
      mode = 'strip';
      root.classList.add('strip');
      stage.addEventListener('scroll', onStripScroll, { passive: true });
    }
    measure();
    ScrollTrigger.refresh();
    fx(true);
  }

  if (M) {
    setup();
    gsap.ticker.add(() => { if (mode === 'hz') fx(); });
    ScrollTrigger.addEventListener('refresh', () => { measure(); fx(true); });
    let rz, lastHz = wantHz(), lastW = innerWidth;
    addEventListener('resize', () => {
      clearTimeout(rz);
      rz = setTimeout(() => {
        const h = wantHz();
        if (h !== lastHz) { lastHz = h; setup(); }
        else if (innerWidth !== lastW) { measure(); fx(true); }
        lastW = innerWidth;
      }, 180);
    });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => ScrollTrigger.refresh());
    addEventListener('load', () => ScrollTrigger.refresh());

    /* ---------- Kapanış ---------- */
    const endT = $('.end-t');
    endT.setAttribute('aria-label', endT.textContent.replace(/\s+/g, ' ').trim());
    $$('.ln', endT).forEach(ln => { ln.setAttribute('aria-hidden', 'true'); ln.innerHTML = `<span class="ch">${ln.innerHTML}</span>`; });
    gsap.fromTo('.end', { clipPath: 'inset(6% 3% 0% 3% round 28px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
      scrollTrigger: { trigger: '.end', start: 'top bottom', end: 'top 25%', scrub: true }
    });
    gsap.from($$('.ch', endT), {
      yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.1,
      scrollTrigger: { trigger: endT, start: 'top 82%', once: true }
    });
    gsap.from('.end-k, .end-cta', {
      autoAlpha: 0, y: 20, duration: 1, ease: 'expo.out', stagger: 0.15,
      scrollTrigger: { trigger: endT, start: 'top 82%', once: true }
    });
    gsap.from('.cab', {
      autoAlpha: 0, y: 140, scale: 0.55, transformOrigin: '50% 100%',
      duration: 1.4, ease: 'expo.out', stagger: 0.13,
      scrollTrigger: { trigger: '.cabs', start: 'top 88%', once: true }
    });
    gsap.to('.cab-f img', {
      scale: 1, ease: 'none',
      scrollTrigger: { trigger: '.cabs', start: 'top bottom', end: 'bottom 40%', scrub: true }
    });
  } else {
    applyVisibility();
  }
})();

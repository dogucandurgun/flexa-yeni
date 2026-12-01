(() => {
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- Üst menü: sahne üstünde koyu ---------- */
  const header = $('#site');
  const theater = $('#sahneler');
  const onScrollHeader = () => header.classList.toggle('on-stage', theater.getBoundingClientRect().bottom > 64);
  addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  /* ---------- Süzgeç (hareketten bağımsız) ---------- */
  const buttons = $$('.filter button');
  const rows = $$('#rows li');
  const count = $('#count');
  buttons.forEach(b => b.addEventListener('click', () => {
    buttons.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    const f = b.dataset.f;
    let n = 0;
    const apply = () => rows.forEach(r => { const show = f === 'all' || r.dataset.cat === f; r.hidden = !show; if (show) n++; });
    if (window.gsap && root.classList.contains('anim')) {
      gsap.to('#rows', { autoAlpha: 0, y: 10, duration: .2, ease: 'power2.in', onComplete() {
        apply(); count.textContent = n + ' yazı';
        gsap.fromTo('#rows li:not([hidden])', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: .6, stagger: .06, ease: 'expo.out' });
        gsap.set('#rows', { autoAlpha: 1, y: 0 });
        if (window.ScrollTrigger) ScrollTrigger.refresh();
      } });
    } else { apply(); count.textContent = n + ' yazı'; }
  }));

  /* ---------- Hareket ---------- */
  if (!root.classList.contains('anim')) return;
  if (!window.gsap || !window.ScrollTrigger) { root.classList.remove('anim'); return; }
  gsap.registerPlugin(ScrollTrigger);

  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const stage = $('#stage');
  const scenes = $$('.scene');
  const plates = scenes.map(s => $('.plate', s));
  const caps = scenes.map(s => $('.cap', s));
  const boxes = scenes.map(s => s.dataset.box ? s.dataset.box.split(',').map(Number) : null);
  const lens = scenes.map(s => Number(s.dataset.len) || 0);
  const REVEAL_FALLBACK = [.2, .8, .2, .8];
  const indexLinks = $$('.index ol a');
  const dims = $('#dims'), dimW = $('.dim--w', dims), dimH = $('.dim--h', dims), dimLen = $('#dimLen');
  const swatches = $$('.swatches li');
  const rk = $$('.scene--renk .rk');

  /* Kamera: tüm sahneler için TEK ölçek ve konum. Görsellerdeki kabin aynı noktada durur. */
  let W = 0, H = 0, L = { iw: 0, ih: 0, ix: 0, iy: 0 };
  function layout() {
    W = stage.clientWidth; H = stage.clientHeight;
    const cover = Math.max(W / 1920, H / 1080);
    const fit = (W * 0.98) / (0.717 * 1920);           // en uzun kabin (600) ekrana sığsın
    const s = Math.min(cover, fit);
    const band = s < cover - 0.001;
    const iw = 1920 * s, ih = 1080 * s;
    const ix = (W - iw) / 2;
    const iy = band ? Math.max(H * 0.41 - ih / 2, 96) : (H - ih) / 2;
    L = { iw, ih, ix, iy };
    stage.classList.toggle('band', band);
    stage.style.setProperty('--iw', iw + 'px');
    stage.style.setProperty('--ih', ih + 'px');
    stage.style.setProperty('--ix', ix + 'px');
    stage.style.setProperty('--iy', iy + 'px');
  }
  const rectOf = b => ({ x0: L.ix + L.iw * b[0], x1: L.ix + L.iw * b[1], y0: L.iy + L.ih * b[2], y1: L.iy + L.ih * b[3] });
  const insetFor = i => {
    const r = rectOf(boxes[i] || REVEAL_FALLBACK);
    const p = v => (Math.max(0, v)).toFixed(3) + '%';
    return `inset(${p(r.y0 / H * 100)} ${p((W - r.x1) / W * 100)} ${p((H - r.y1) / H * 100)} ${p(r.x0 / W * 100)})`;
  };
  layout();
  // Sahneler arası atlamada boş kare kalmasın: ilk boyamadan sonra tüm sahne görsellerini yükle.
  const eager = () => $$('.scene img[loading="lazy"]').forEach(img => { img.loading = 'eager'; });
  if (document.readyState === 'complete') setTimeout(eager, 300); else addEventListener('load', () => setTimeout(eager, 300));

  /* ---------- Ölçü çizgileri ---------- */
  const ds = { x0: 0, x1: 0, y0: 0, y1: 0, len: 480 };
  function renderDims() {
    const w = ds.x1 - ds.x0, h = ds.y1 - ds.y0;
    const narrow = W < 760;
    dimW.style.width = w + 'px';
    dimW.style.transform = `translate3d(${ds.x0}px, ${ds.y0 - (narrow ? 22 : 30)}px, 0)`;
    const hx = Math.min(ds.x1 + (narrow ? 8 : 20), W - 18);
    dimH.style.height = h + 'px';
    dimH.style.transform = `translate3d(${hx}px, ${ds.y0}px, 0)`;
    dimLen.textContent = Math.round(ds.len / 10) * 10;
  }
  function dimsTo(i, instant) {
    const b = boxes[i];
    if (!b) { gsap.to(dims, { autoAlpha: 0, duration: .35, overwrite: true }); return; }
    const r = rectOf(b);
    gsap.to(dims, { autoAlpha: 1, duration: .5, delay: instant ? 0 : .15, overwrite: true });
    if (instant) { Object.assign(ds, r, { len: lens[i] }); renderDims(); return; }
    gsap.to(ds, { ...r, len: lens[i], duration: 1.05, ease: 'expo.inOut', onUpdate: renderDims, overwrite: true });
  }

  /* ---------- Açılış: kelime kelime ---------- */
  function splitWords(el) {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(w => `<span class="w"><span class="wi">${w}</span></span>`).join(' ');
    return $$('.wi', el);
  }
  const h1 = $('#intro-title');
  const w1 = splitWords($('.l1', h1)), w2 = splitWords($('.l2', h1));
  gsap.set([...w1, ...w2], { yPercent: 115 });
  gsap.set(['#opening .eyebrow', '#opening .lede', '.hint-in'], { autoAlpha: 0, y: 10 });
  gsap.set('.index', { autoAlpha: 0 });
  gsap.set(dims, { autoAlpha: 0 });
  const intro = gsap.timeline({ delay: .15 });
  intro.to(w1, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: .08 })
       .to(w2, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: .07 }, .45)
       .to(['#opening .eyebrow', '#opening .lede', '.hint-in'], { autoAlpha: 1, y: 0, duration: .9, ease: 'expo.out', stagger: .08 }, .8)
       .to('.index', { autoAlpha: 1, duration: .9 }, 1.1);

  /* ---------- Sahne zaman çizelgesi (kaydırmaya bağlı) ---------- */
  const INTRO = 1, TR = 1;
  const holds = scenes.map((s, i) => s.classList.contains('scene--renk') ? 2.1 : (i === scenes.length - 1 ? .9 : .75));
  const sceneAt = [], switchAt = [0];
  let renkStart = 0;
  gsap.set(plates.slice(1), { autoAlpha: 0 });
  gsap.set(rk.slice(1), { autoAlpha: 0 });

  const tl = gsap.timeline({ defaults: { ease: 'none' }, onUpdate: sync });
  tl.to('#opening', { y: -70, autoAlpha: 0, duration: INTRO * .7, ease: 'power1.in' }, 0)
    .to('#hint', { autoAlpha: 0, duration: INTRO * .3 }, 0)
    .to('#veil', { autoAlpha: 0, duration: INTRO * .8 }, 0);
  let cur = INTRO;
  sceneAt[0] = INTRO;
  cur += holds[0];
  for (let k = 1; k < scenes.length; k++) {
    tl.set(plates[k], { autoAlpha: 1 }, cur);
    tl.fromTo(plates[k], { clipPath: () => insetFor(k) }, { clipPath: 'inset(0.000% 0.000% 0.000% 0.000%)', duration: TR, ease: 'power2.inOut', immediateRender: true }, cur);
    // ortam önce gelir; künye geçişi sonra
    switchAt[k] = cur + TR * .62;
    cur += TR;
    sceneAt[k] = cur;
    if (scenes[k].classList.contains('scene--renk')) {
      renkStart = cur;
      rk.slice(1).forEach((img, j) => tl.to(img, { autoAlpha: 1, duration: .32, ease: 'power1.inOut' }, cur + .25 + j * .5));
    }
    cur += holds[k];
  }
  const TOTAL = cur;
  theater.style.setProperty('--units', (TOTAL * .82 + 1).toFixed(2));

  const st = ScrollTrigger.create({
    trigger: theater, start: 'top top', end: 'bottom bottom',
    animation: tl, scrub: .5, invalidateOnRefresh: true
  });

  /* ---------- Durum: aktif sahne, künye, dizin ---------- */
  let active = -2, swap = null, swatch = -1;
  function setActive(i) {
    if (i === active) return;
    const prev = active;
    active = i;
    if (swap) swap.kill();
    caps.forEach((c, j) => { if (j !== prev && j !== i) gsap.set(c, { visibility: 'hidden' }); });
    swap = gsap.timeline();
    if (prev >= 0) {
      const out = caps[prev];
      swap.to(out.children, { autoAlpha: 0, y: -6, duration: .22, ease: 'power2.in' })
          .set(out, { visibility: 'hidden' });
    }
    if (i >= 0) {
      const c = caps[i];
      const kunye = $('.kunye', c);
      const post = $('.post', c);
      const bits = post ? [...post.children] : [];
      swap.set(c, { visibility: 'visible' })
          .fromTo(kunye, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: .55, ease: 'expo.out' });
      if (post) {
        swap.set(post, { autoAlpha: 1, y: 0 }, '<')
            .fromTo(bits, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: .8, ease: 'expo.out', stagger: .06 }, '<.05');
      }
    }
    const idx = Math.max(i, 0);
    indexLinks.forEach((a, j) => {
      a.classList.toggle('active', j === idx);
      if (j === idx) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
    });
    if (i >= 0) dimsTo(i, prev < 0 && ds.x1 === 0);
    else gsap.to(dims, { autoAlpha: 0, duration: .3, overwrite: true });
  }
  function sync() {
    const t = tl.time();
    let i = -1;
    if (t > INTRO * .55) { i = 0; for (let k = 1; k < switchAt.length; k++) if (t >= switchAt[k]) i = k; }
    setActive(i);
    if (renkStart) {
      let j = 0;
      for (let n = 1; n < rk.length; n++) if (t >= renkStart + .25 + (n - 1) * .5 + .16) j = n;
      if (j !== swatch) { swatch = j; swatches.forEach((s, n) => s.classList.toggle('on', n === j)); }
    }
  }

  /* ---------- Dizin tıklama: sahneye kaydır ---------- */
  const yForTime = t => st.start + (t / TOTAL) * (st.end - st.start);
  indexLinks.forEach((a, i) => a.addEventListener('click', e => {
    e.preventDefault();
    const y = yForTime(sceneAt[i] + Math.min(holds[i] * .35, .3));
    if (lenis) lenis.scrollTo(y, { duration: 1.6, easing: x => 1 - Math.pow(1 - x, 4) });
    else scrollTo({ top: y, behavior: 'smooth' });
  }));
  $$('a[href="#liste"]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const y = $('#liste').getBoundingClientRect().top + scrollY;
    if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else scrollTo({ top: y, behavior: 'smooth' });
    $('#liste-title').setAttribute('tabindex', '-1');
    setTimeout(() => $('#liste-title').focus({ preventScroll: true }), 900);
  }));

  /* ---------- Yeniden boyutlandırma ---------- */
  ScrollTrigger.addEventListener('refreshInit', layout);
  ScrollTrigger.addEventListener('refresh', () => { if (active >= 0 && boxes[active]) { gsap.killTweensOf(ds); Object.assign(ds, rectOf(boxes[active]), { len: lens[active] }); renderDims(); } });

  /* ---------- Liste ve CTA girişleri ---------- */
  gsap.from('#rows li', { scrollTrigger: { trigger: '#rows', start: 'top 85%' }, autoAlpha: 0, y: 24, duration: .9, ease: 'expo.out', stagger: .08 });
  gsap.from('.h-cta', { scrollTrigger: { trigger: '.product', start: 'top 75%' }, y: 40, autoAlpha: 0, duration: 1.1, ease: 'expo.out' });
  gsap.from('.sizes img', { scrollTrigger: { trigger: '.sizes', start: 'top 85%' }, clipPath: 'inset(0% 100% 0% 0%)', duration: 1.4, ease: 'expo.inOut' });

  sync();
})();

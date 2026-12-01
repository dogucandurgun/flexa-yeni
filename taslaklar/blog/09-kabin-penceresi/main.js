(() => {
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  const header = $('.site');
  const onScrollHeader = () => header.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  /* ---------- Süzgeç (hareketten bağımsız çalışır) ---------- */
  const scenes = $$('.scene');
  const buttons = $$('.filter button');
  const indexLinks = $$('.index a');
  const count = $('#count');
  let lenis = null;

  function applyFilter(f) {
    let n = 0;
    scenes.forEach(s => {
      const show = f === 'all' || s.dataset.cat === f;
      s.hidden = !show;
      if (show) { n++; $('.seq', s).textContent = String(n).padStart(2, '0'); }
    });
    scenes.forEach(s => { $('.tot', s).textContent = String(n).padStart(2, '0'); });
    indexLinks.forEach(a => { a.hidden = document.getElementById(a.dataset.for).hidden; });
    count.textContent = n + ' yazı';
  }

  function scrollToEl(el) {
    const y = el.getBoundingClientRect().top + scrollY - 64;
    if (lenis) lenis.scrollTo(y, { duration: 1.1 });
    else scrollTo({ top: y, behavior: root.classList.contains('anim') ? 'smooth' : 'auto' });
  }

  buttons.forEach(b => b.addEventListener('click', () => {
    if (b.getAttribute('aria-pressed') === 'true') return;
    buttons.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    const list = $('#yazilar');
    const bar = $('#filterbar');
    const swap = () => {
      applyFilter(b.dataset.f);
      if (window.ScrollTrigger) ScrollTrigger.refresh();
      if (bar.getBoundingClientRect().top > 64.5 || list.getBoundingClientRect().top < 0) scrollToEl(list);
    };
    if (window.gsap && root.classList.contains('anim')) {
      gsap.to(list, { autoAlpha: 0, y: 24, duration: .28, ease: 'power2.in', onComplete() {
        swap();
        gsap.fromTo(list, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: .7, ease: 'expo.out', delay: .15 });
      } });
    } else swap();
  }));

  /* ---------- Dizin bağlantıları ---------- */
  indexLinks.forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    scrollToEl(document.getElementById(a.dataset.for));
  }));
  $('.latest').addEventListener('click', e => { e.preventDefault(); scrollToEl($('#yazi-03')); });

  /* ---------- Dizin: aktif sahne (IntersectionObserver, hareket gerektirmez) ---------- */
  const idx = $('#index');
  const setActive = id => indexLinks.forEach(a => a.classList.toggle('active', a.dataset.for === id));
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) setActive(en.target.id); });
  }, { rootMargin: '-50% 0px -50% 0px' });
  scenes.forEach(s => io.observe(s));
  const sceneWrap = $('#yazilar');
  new IntersectionObserver(([en]) => idx.classList.toggle('on', en.isIntersecting), { rootMargin: '-40% 0px -40% 0px' }).observe(sceneWrap);

  /* ---------- Hareket ---------- */
  if (!root.classList.contains('anim')) return;
  if (!window.gsap || !window.ScrollTrigger) { root.classList.remove('anim'); return; }
  gsap.registerPlugin(ScrollTrigger);

  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.11, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // Kelime maskesi: her kelime taşmayı gizleyen bir kutuda; satırlar birlikte yükselir.
  function splitWords(el) {
    const target = el.querySelector('a') || el;
    const words = target.textContent.trim().split(/\s+/);
    target.innerHTML = words.map(w => `<span class="w"><span class="wi">${w}</span></span>`).join(' ');
    return $$('.wi', target);
  }
  function lineDelays(inner, step) {
    const tops = inner.map(i => i.parentNode.offsetTop);
    const uniq = [...new Set(tops)];
    return inner.map((_, i) => uniq.indexOf(tops[i]) * step);
  }

  /* ===== Açılış: cephe → tam ekran ===== */
  const stage = $('.stage');
  const photo = $('#photo');
  const photoImg = $('img', photo);
  const frame = $('#frame');
  const dims = $('#dims');
  const dimW = $('.dim--w', dims);
  const dimH = $('.dim--h', dims);
  const veil = $('.veil');
  const h1Inner = splitWords($('#intro-title'));
  const introSub = $('.intro-sub');
  const eyebrow = $('#eyebrow');
  const hint = $('#hint');

  const st = { load: 0, s: 0, m: 0, sheen: 0 }; // load: açılış çizimi, s: yakınlaşma, m: kayıtların geri çekilmesi
  let G = null;
  let mulls = [];

  function geometry() {
    const vw = innerWidth, vh = stage.clientHeight;
    const mob = vw < 720;
    const mods = mob ? 2 : 4;
    const ratio = (mob ? 240 : 480) / 295;
    const W = mob ? Math.min(vw * 0.7, vh * 0.5 * ratio) : Math.min(vw * 0.58, vh * 0.56 * ratio);
    const H = W / ratio;
    const T = H * 0.085, B = H * 0.06, S = Math.max(5, W * (mob ? 0.035 : 0.017));
    const iw = W - 2 * S, ih = H - T - B;
    const cx = vw / 2, cy = vh / 2 + (mob ? vh * 0.02 : vh * 0.03);
    const dy = (T - B) / 2; // iç pencere merkezinin çerçeve merkezine göre kayması
    const need = Math.max(cx / (iw / 2), (vw - cx) / (iw / 2), cy / (ih / 2 - dy), (vh - cy) / (ih / 2 + dy));
    G = { vw, vh, mods, W, H, T, B, S, iw, ih, cx, cy, dy, smax: need * 1.06, mob };

    Object.assign(frame.style, {
      width: W + 'px', height: H + 'px', left: cx - W / 2 + 'px', top: cy - H / 2 + 'px',
      borderWidth: `${T}px ${S}px ${B}px ${S}px`
    });
    mulls.forEach(m => m.remove());
    mulls = [];
    for (let i = 1; i < mods; i++) {
      const m = document.createElement('span');
      m.className = 'mull';
      const mw = Math.max(3, S * 0.55);
      m.style.width = mw + 'px';
      m.style.left = (iw * i) / mods - mw / 2 + 'px';
      frame.appendChild(m);
      mulls.push(m);
    }
    // ölçü çizgileri
    const gap = mob ? 16 : 26;
    Object.assign(dimW.style, { left: cx - W / 2 + 'px', width: W + 'px', top: cy + H / 2 + gap + 'px' });
    Object.assign(dimH.style, { top: cy - H / 2 + 'px', height: H + 'px', left: cx + W / 2 + gap + 'px' });
    $('#dimW').textContent = (mob ? 240 : 480) + ' cm';
    $('#model').textContent = mob ? 'FLEXA 240 cephesi' : 'FLEXA 480 cephesi';
    render();
  }

  function render() {
    if (!G) return;
    const { vw, vh, iw, ih, cx, cy, dy, smax } = G;
    const sc = 1 + (smax - 1) * st.s;
    frame.style.transform = `scale(${sc})`;
    // iç pencerenin ekrandaki yeri
    const L = cx - sc * iw / 2, R = cx + sc * iw / 2;
    const Tp = cy + sc * (dy - ih / 2), Bt = cy + sc * (dy + ih / 2);
    const top = Bt - (Bt - Tp) * st.load; // açılışta alttan yukarı dolar
    const c = v => Math.max(0, v).toFixed(2);
    photo.style.clipPath = `inset(${c(top)}px ${c(vw - R)}px ${c(vh - Bt)}px ${c(L)}px)`;
    const mScale = Math.max(0, Math.min(1, st.load * 1.25 - 0.25)) * (1 - st.m);
    mulls.forEach((m, i) => { m.style.transform = `scaleY(${Math.max(0, Math.min(1, mScale * (1 + i * 0.0) ))})`; });
    // kapak görseli pencereye sığar, pencereyle birlikte büyür
    const ar = 2560 / 1440, rW = Math.max(vw, vh * ar), rH = rW / ar; // object-fit: cover boyutu
    const k0 = Math.max(iw / rW, ih / rH) * 1.04;
    const k = (k0 + (1 - k0) * st.s) * (1 + 0.08 * (1 - st.load));
    photoImg.style.transformOrigin = `${cx}px ${cy}px`;
    photoImg.style.transform = `translateY(${(dy * sc * (1 - st.s)).toFixed(2)}px) scale(${k.toFixed(4)})`;
    frame.style.setProperty('--sheen', (st.sheen * 420).toFixed(1) + '%');
  }

  // Açılışta: profiller belirir, cam alttan yukarı "dolar"
  gsap.set(frame, { autoAlpha: 0 });
  gsap.set(h1Inner, { yPercent: 115 });
  gsap.set([introSub], { autoAlpha: 0, y: 24 });
  gsap.set(veil, { autoAlpha: 0 });
  gsap.set([eyebrow, dims, hint], { autoAlpha: 0 });

  geometry();
  root.classList.add('ready');

  const load = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: .1 });
  load.to(frame, { autoAlpha: 1, duration: .9, ease: 'power2.out' })
      .to(st, { load: 1, duration: 1.8, ease: 'expo.inOut', onUpdate: render }, .15)
      .to(st, { sheen: .35, duration: 2.2, ease: 'power3.out', onUpdate: render }, .6)
      .to([eyebrow, dims], { autoAlpha: 1, duration: .9, stagger: .12 }, 1.2)
      .to(hint, { autoAlpha: 1, duration: .8 }, 1.7);

  // Kaydırma: yakınlaş, kayıtlar çekilsin, başlık yükselsin
  const intro = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '.intro', start: 'top top', end: 'bottom bottom', scrub: .8,
      onUpdate: self => { if (self.progress > 0.002 && load.isActive()) load.progress(1); } }
  });
  intro.to([hint, eyebrow], { autoAlpha: 0, duration: .08 }, 0)
       .to(dims, { autoAlpha: 0, y: 20, duration: .12 }, 0.02)
       .to(st, { m: 1, duration: .28, ease: 'power2.in', onUpdate: render }, .04)
       .to(st, { s: 1, duration: .58, ease: 'power3.inOut', onUpdate: render }, .08)
       .to(st, { sheen: 1, duration: .5, onUpdate: render }, .08)
       .to(frame, { autoAlpha: 0, duration: .06 }, .6)
       .to(veil, { autoAlpha: 1, duration: .16 }, .58)
       .to(h1Inner, { yPercent: 0, duration: .2, ease: 'power3.out', stagger: .04 }, .64)
       .to(introSub, { autoAlpha: 1, y: 0, duration: .14, ease: 'power2.out' }, .78)
       .to({}, { duration: .1 }, .9);

  let rt;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { geometry(); ScrollTrigger.refresh(); }, 120);
  });

  /* ===== Sahneler ===== */
  scenes.forEach(scene => {
    const clip = $('.clip', scene);
    const img = $('img', clip);
    const lines = $$('.rule .line', scene);
    const lbl = $('.rule .lbl', scene);
    const kunye = $('.kunye', scene);
    const title = $('.title', scene);
    const rest = [$('.ozet', scene), $('.read', scene), $('.tag', scene)];

    // Ölçü çizgisi gibi geçiş
    gsap.fromTo(lines, { scaleX: 0 }, { scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: scene, start: 'top 95%', end: 'top 55%', scrub: .6 } });
    gsap.fromTo(lbl, { autoAlpha: 0 }, { autoAlpha: 1, scrollTrigger: { trigger: scene, start: 'top 75%', end: 'top 60%', scrub: .6 } });

    // Cephe "giyinir": alttan yukarı açılan maske + parallaks
    gsap.fromTo(clip, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
      scrollTrigger: { trigger: clip, start: 'top bottom', end: 'top 30%', scrub: .6 } });
    gsap.fromTo(img, { scale: 1.22 }, { scale: 1, ease: 'none',
      scrollTrigger: { trigger: clip, start: 'top bottom', end: 'top 20%', scrub: .6 } });
    gsap.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: 'none',
      scrollTrigger: { trigger: clip, start: 'top bottom', end: 'bottom top', scrub: true } });

    // Künye yazılır
    const txt = kunye.textContent;
    kunye.setAttribute('aria-label', txt);
    kunye.innerHTML = [...txt].map(ch => `<span class="ch" aria-hidden="true">${ch}</span>`).join('');
    const chars = $$('.ch', kunye);
    const words = splitWords(title);

    gsap.set(chars, { autoAlpha: 0 });
    gsap.set(words, { yPercent: 115 });
    gsap.set(rest, { autoAlpha: 0, y: 18 });

    ScrollTrigger.create({
      trigger: $('.text', scene), start: 'top 88%', once: true,
      onEnter() {
        const d = lineDelays(words, .09);
        gsap.to(words, { yPercent: 0, duration: 1.15, ease: 'expo.out', delay: i => d[i] });
        gsap.to(chars, { autoAlpha: 1, duration: .01, stagger: .022, ease: 'none' });
        gsap.to(rest, { autoAlpha: 1, y: 0, duration: .9, ease: 'expo.out', stagger: .08, delay: .35 });
      }
    });
  });

  /* ===== Ürün ===== */
  const prod = $('.product');
  gsap.fromTo($$('.rule .line', prod), { scaleX: 0 }, { scaleX: 1, ease: 'none',
    scrollTrigger: { trigger: prod, start: 'top 90%', end: 'top 50%', scrub: .6 } });
  const pWords = splitWords($('#product-title'));
  gsap.set(pWords, { yPercent: 115 });
  ScrollTrigger.create({ trigger: '#product-title', start: 'top 85%', once: true, onEnter() {
    const d = lineDelays(pWords, .1);
    gsap.to(pWords, { yPercent: 0, duration: 1.2, ease: 'expo.out', delay: i => d[i] });
  } });
  gsap.fromTo('.sizes-clip', { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
    scrollTrigger: { trigger: '.sizes', start: 'top 85%', end: 'top 35%', scrub: .6 } });
  gsap.fromTo('.sizes-dims span', { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, stagger: .15, duration: .6, ease: 'expo.out',
    scrollTrigger: { trigger: '.sizes', start: 'top 55%', once: true } });
  gsap.fromTo(['.product .spec', '.product .cta'], { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, stagger: .1, duration: .9, ease: 'expo.out',
    scrollTrigger: { trigger: '.sizes', start: 'top 60%', once: true } });

  // Yazı tipleri yüklenince ölçümler yenilensin
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();

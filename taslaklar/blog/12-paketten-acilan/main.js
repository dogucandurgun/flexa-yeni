/* Konsept 12 — Paketten açılan.
   Tüm 3D durum CSS değişkenleriyle (resize-güvenli). Hareket yalnız html.m varken (JS + GSAP + reduce değil). */
(() => {
  const d = document, root = d.documentElement;
  const hasG = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (!hasG) root.classList.remove('m');
  const M = root.classList.contains('m') && hasG;
  window.__p = 1;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];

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

  /* ---------- Açılış: paket → mekân (pinned, scrub) ---------- */
  const hero = $('.hero');
  const steps = [
    [0, '01', 'Paket'],
    [0.07, '02', 'Üst panel kalkar'],
    [0.2, '03', 'Dikmeler uzar'],
    [0.36, '04', 'Cepheler açılır'],
    [0.86, '05', 'Mekân'],
  ];
  const hudN = $('.hud-n'), hudL = $('.hud-l');
  let curStep = -1;
  const setStep = (p) => {
    let i = 0;
    steps.forEach((s, k) => { if (p >= s[0]) i = k; });
    if (i === curStep) return;
    curStep = i;
    hudN.textContent = steps[i][1];
    hudL.textContent = steps[i][2];
  };

  if (M) {
    setStep(0);
    const v = (o) => o; // okunabilirlik
    const tl = gsap.timeline({ defaults: { ease: 'none' } });
    tl.to(hero, v({ '--rx': '-14deg', '--ry': '-27deg', '--sc': 1, duration: 10, ease: 'power1.inOut' }), 0)
      .to(hero, { '--pr': 1, duration: 10 }, 0)
      .to(hero, { '--hint': 0, duration: 0.7 }, 0)
      .to(hero, { '--band': 0, duration: 0.6 }, 0.7)
      .to(hero, { '--roof': 1, duration: 3.4, ease: 'power2.inOut' }, 0.6)
      .to(hero, { '--t': 1, duration: 3.6, ease: 'power3.out' }, 1.1)
      // ön cephe: alt yarım dikilir, üst yarım açılır (akordeon)
      .to(hero, { '--f1a': 0, duration: 2.6, ease: 'power2.inOut' }, 3.4)
      .to(hero, { '--f1b': 0, duration: 2.6, ease: 'power2.inOut' }, 3.9)
      .to(hero, { '--f4a': 0, duration: 2.4, ease: 'power2.inOut' }, 4.1)
      .to(hero, { '--f4b': 0, duration: 2.4, ease: 'power2.inOut' }, 4.6)
      .to(hero, { '--f3a': 0, duration: 2.4, ease: 'power2.inOut' }, 4.7)
      .to(hero, { '--f3b': 0, duration: 2.4, ease: 'power2.inOut' }, 5.2)
      .to(hero, { '--f2a': 0, duration: 2.4, ease: 'power2.inOut' }, 5.3)
      .to(hero, { '--f2b': 0, duration: 2.4, ease: 'power2.inOut' }, 5.8)
      .to(hero, { '--s2': 1, duration: 1.2, ease: 'power2.out' }, 8.4)
      .to({}, { duration: 0.4 }, 9.6);

    ScrollTrigger.create({
      trigger: hero,
      start: 'top top',
      end: () => '+=' + Math.round(innerHeight * 2.6),
      pin: true,
      scrub: 0.9,
      animation: tl,
      invalidateOnRefresh: true,
      onUpdate: (st) => setStep(st.progress),
    });
  }

  /* ---------- Kartlar: cephe gibi dikilir ---------- */
  const posts = $$('.post');
  const cards = posts.map((li) => {
    const c = { li };
    if (!M) return c;
    // künye: harf harf yazılır
    const k = $('.kunye', li);
    const chars = [];
    const walk = (node) => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = d.createDocumentFragment();
          [...n.textContent].forEach(ch => {
            const s = d.createElement('span');
            s.className = 'kc'; s.textContent = ch; frag.appendChild(s); chars.push(s);
          });
          n.replaceWith(frag);
        } else walk(n);
      });
    };
    k.setAttribute('aria-label', k.textContent.replace(/\s+/g, ' ').trim());
    walk(k);
    $$('.kc', k).forEach(s => s.setAttribute('aria-hidden', 'true'));
    // başlık: kelime kelime yükselir
    const t = $('.t', li);
    const txt = t.textContent.trim();
    t.setAttribute('aria-label', txt);
    t.innerHTML = txt.split(' ').map(w => `<span class="tw" aria-hidden="true"><span>${w}</span></span>`).join(' ');
    const words = $$('.tw > span', t);
    // cam parıltısı
    $$('.half', li).forEach(h => { const s = d.createElement('i'); s.className = 'sheen'; h.appendChild(s); });
    const sheens = $$('.sheen', li);

    gsap.set(chars, { opacity: 0 });
    gsap.set(words, { yPercent: 110 });
    gsap.set($$('.ex, .go', li), { y: 14 });

    const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.inOut' } });
    tl.to(li, { '--sl': 1, duration: 0.6, ease: 'expo.out' }, 0)
      .to(li, { '--oa': 1, duration: 1.15 }, 0.15)
      .to(li, { '--ob': 1, duration: 1.15 }, 0.5)
      .to(li, { '--gl': 0, duration: 0.9, ease: 'power2.out' }, 1.15)
      .fromTo(sheens, { xPercent: -120 }, { xPercent: 120, duration: 1.1, ease: 'power2.inOut' }, 1.2)
      .set($('.kunye', li), { opacity: 1 }, 0.55)
      .to(chars, { opacity: 1, duration: 0.01, stagger: 0.022, ease: 'none' }, 0.6)
      .set(t, { opacity: 1 }, 0.75)
      .to(words, { yPercent: 0, duration: 0.9, stagger: 0.05, ease: 'expo.out' }, 0.8)
      .to($$('.ex, .go', li), { opacity: 1, y: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out' }, 1.15);
    c.tl = tl;
    c.st = ScrollTrigger.create({
      trigger: $('.fac', li),
      start: 'top 82%',
      onEnter: () => { if (!li.dataset.out) tl.timeScale(1).play(); },
      onLeaveBack: () => { if (!li.dataset.out) tl.timeScale(1.5).reverse(); },
    });
    return c;
  });

  /* ---------- Süzgeç: süzülenler katlanır, kalanlar açılır ---------- */
  const filters = $('.filters');
  const count = $('.count');
  filters.hidden = false;
  const bar = $('.bar');
  $$('.pill', filters).forEach(b => b.addEventListener('click', () => {
    if (b.getAttribute('aria-pressed') === 'true') return;
    const f = b.dataset.f;
    $$('.pill', filters).forEach(p => p.setAttribute('aria-pressed', p === b ? 'true' : 'false'));
    const n = posts.filter(li => f === 'all' || li.dataset.cat === f).length;
    count.textContent = n + ' yazı gösteriliyor';

    if (!M) { posts.forEach(li => { li.hidden = !(f === 'all' || li.dataset.cat === f); }); return; }

    // 1) kapanacaklar: cephe geri katlanır, sonra satır daralır
    let wait = 0;
    cards.forEach(c => {
      const show = f === 'all' || c.li.dataset.cat === f;
      if (show || c.li.hidden) return;
      c.li.dataset.out = '1';
      const tFold = c.tl.time() / 2.2;
      wait = Math.max(wait, tFold + 0.55);
      c.tl.timeScale(2.2).reverse();
      gsap.to(c.li, {
        height: 0, paddingBottom: 0, opacity: 0, duration: 0.55, delay: tFold, ease: 'expo.inOut',
        onComplete: () => { c.li.hidden = true; gsap.set(c.li, { clearProps: 'height,paddingBottom,opacity' }); },
      });
    });
    // 2) açılacaklar: satır açılır, cephe dikilir
    const shown = [];
    cards.forEach(c => {
      const show = f === 'all' || c.li.dataset.cat === f;
      if (!show || !c.li.hidden) return;
      shown.push(c);
    });
    gsap.delayedCall(wait, () => {
      shown.forEach(c => {
        delete c.li.dataset.out;
        c.li.hidden = false;
        c.tl.pause(0);
        gsap.fromTo(c.li, { height: 0, paddingBottom: 0, opacity: 0 }, {
          height: 'auto', paddingBottom: () => getComputedStyle(posts[0]).paddingBottom, opacity: 1, duration: 0.6, ease: 'expo.inOut',
          clearProps: 'height,paddingBottom,opacity',
        });
      });
      gsap.delayedCall(shown.length ? 0.62 : 0, () => {
        ScrollTrigger.refresh();
        const top = bar.getBoundingClientRect().top;
        if (top < 0) { lenis ? lenis.scrollTo(bar, { offset: -24, duration: 1.1 }) : bar.scrollIntoView({ behavior: 'smooth' }); }
        // görünürdeki (ve üstte kalan) kartlar açılır
        gsap.delayedCall(top < 0 ? 0.5 : 0, () => {
          cards.forEach((c) => {
            if (c.li.hidden) return;
            const r = $('.fac', c.li).getBoundingClientRect();
            if (r.top < innerHeight * 0.82) c.tl.timeScale(1).play();
          });
        });
      });
    });
  }));

  /* ---------- Kapanış ---------- */
  if (M) {
    const end = $('.end');
    gsap.set($('.end-band'), { scaleX: 0 });
    gsap.set($$('.end h2 .ln > span'), { yPercent: 110 });
    gsap.set($$('.end-k, .end-p, .end-cta'), { opacity: 0, y: 18 });
    gsap.timeline({ scrollTrigger: { trigger: end, start: 'top 72%', once: true } })
      .to($('.end-band'), { scaleX: 1, duration: 1.2, ease: 'expo.inOut' }, 0)
      .to($('.end-k'), { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 0.3)
      .to($$('.end h2 .ln > span'), { yPercent: 0, duration: 1.1, stagger: 0.1, ease: 'expo.out' }, 0.4)
      .to($$('.end-p, .end-cta'), { opacity: 1, y: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out' }, 0.75);
  }

  // yazı tipleri yüklenince ölçüleri tazele
  if (M && d.fonts && d.fonts.ready) d.fonts.ready.then(() => ScrollTrigger.refresh());
})();

/* Konsept 11 — Kinetik indeks. Hareket yalnız html.m varken (JS + GSAP + reduce değil). */
(() => {
  const d = document, root = d.documentElement;
  const hasG = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (!hasG) root.classList.remove('m', 'cur-in');
  const M = root.classList.contains('m') && hasG;
  window.__k = 1;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const page = d.body.dataset.page;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];

  /* ---------- Metin bölme ---------- */
  function splitChars(el) {
    const text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    let i = 0;
    el.innerHTML = text.split(' ').map(w =>
      '<span class="wd" aria-hidden="true">' + [...w].map(c => `<span class="ch" style="--i:${i++}">${c}</span>`).join('') + '</span>'
    ).join(' ');
  }
  function splitWords(el, cls) {
    // korur: iç span'leri (ör. tırnak) tek kelime gibi
    const out = [];
    el.childNodes.forEach(n => {
      if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach(t => {
        if (!t) return;
        out.push(/^\s+$/.test(t) ? ' ' : `<span class="${cls}"><span>${t}</span></span>`);
      });
      else out.push(`<span class="${cls}"><span>${n.outerHTML}</span></span>`);
    });
    el.innerHTML = out.join('');
    return $$('.' + cls + ' > span', el);
  }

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
  const scrollToEl = (el) => {
    const off = innerWidth <= 1000 ? -76 : -32;
    if (lenis) lenis.scrollTo(el, { offset: off, duration: 1.3 });
    else el.scrollIntoView({ behavior: M ? 'smooth' : 'auto' });
  };

  /* ---------- Perde (sayfa geçişi) ---------- */
  const curtain = $('.curtain');
  const cK = $('.c-k', curtain), cT = $('.c-t > span', curtain);
  let arriving = false;
  if (M && root.classList.contains('cur-in')) {
    let info = {};
    try { info = JSON.parse(sessionStorage.getItem('k-cur') || '{}'); sessionStorage.removeItem('k-cur'); } catch (e) {}
    cK.textContent = info.k || ''; cT.textContent = info.t || '';
    curtain.classList.toggle('dark', !!info.dark);
    arriving = true;
    gsap.set(curtain, { yPercent: 0, visibility: 'visible' });
    root.classList.remove('cur-in');
    gsap.timeline({ delay: 0.15 })
      .to(cT, { yPercent: -110, duration: 0.6, ease: 'expo.in' })
      .to(curtain, { yPercent: -100, duration: 1, ease: 'expo.inOut' }, '-=.25')
      .set(curtain, { visibility: 'hidden', yPercent: 100 })
      .set(cT, { yPercent: 0 });
  }
  if (M) {
    $$('a[data-t]').forEach(a => a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      const href = a.getAttribute('href');
      const titleEl = $('.row-t', a);
      const info = { k: a.dataset.k || '', t: a.dataset.title || (titleEl ? titleEl.getAttribute('aria-label') || titleEl.textContent.trim() : ''), dark: a.hasAttribute('data-dark') };
      try { sessionStorage.setItem('k-cur', JSON.stringify(info)); } catch (err) {}
      cK.textContent = info.k; cT.textContent = info.t;
      curtain.classList.toggle('dark', info.dark);
      hideCard && hideCard();
      gsap.timeline({ onComplete: () => { location.href = href; } })
        .fromTo(curtain, { yPercent: 100, visibility: 'visible' }, { yPercent: 0, duration: 0.85, ease: 'expo.inOut' })
        .fromTo(cT, { yPercent: 110 }, { yPercent: 0, duration: 0.7, ease: 'expo.out' }, '-=.35')
        .fromTo($('.c-bar', curtain), { scaleX: 0, transformOrigin: 'left' }, { scaleX: 1, duration: 0.6, ease: 'expo.out' }, '<')
        .to({}, { duration: 0.12 });
    }));
    addEventListener('pageshow', e => {
      if (e.persisted) { gsap.set(curtain, { visibility: 'hidden', yPercent: 100 }); try { sessionStorage.removeItem('k-cur'); } catch (err) {} }
    });
  }
  const introDelay = arriving ? 0.75 : 0.1;

  /* ---------- Mıknatıslı düğmeler ---------- */
  if (M && fine) {
    $$('.mag').forEach(el => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
      const inner = el.firstElementChild;
      const ixTo = inner ? gsap.quickTo(inner, 'x', { duration: 0.6, ease: 'power3' }) : null;
      const iyTo = inner ? gsap.quickTo(inner, 'y', { duration: 0.6, ease: 'power3' }) : null;
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
        xTo(dx * 0.3); yTo(dy * 0.4);
        if (ixTo) { ixTo(dx * 0.12); iyTo(dy * 0.16); }
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); if (ixTo) { ixTo(0); iyTo(0); } });
    });
  }

  /* ---------- Fareyi izleyen eğik kart ---------- */
  let hideCard = null;
  function hoverCard(zone, items) {
    const card = $('.hcard'); if (!card || !(M && fine)) return;
    const inner = $('.hcard-in', card), imgs = $$('img', card);
    let mx = innerWidth / 2, my = innerHeight / 2, x = mx, y = my, rot = 0, on = false, cur = -1;
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
    gsap.ticker.add(() => {
      const dx = mx - x;
      x += dx * 0.11; y += (my - y) * 0.11;
      rot += ((-5 + gsap.utils.clamp(-12, 12, dx * 0.05)) - rot) * 0.12;
      card.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-55%) rotate(${rot}deg)`;
    });
    const show = (i) => {
      if (!on) {
        on = true; x = mx; y = my;
        gsap.killTweensOf(card); gsap.killTweensOf(inner);
        gsap.set(card, { visibility: 'visible' });
        gsap.to(card, { opacity: 1, duration: 0.35, ease: 'power2.out' });
        gsap.fromTo(inner, { scale: 0.6, clipPath: 'inset(45% 45% 45% 45% round 14px)' }, { scale: 1, clipPath: 'inset(0% 0% 0% 0% round 14px)', duration: 0.9, ease: 'expo.out' });
      }
      if (i === cur) return;
      imgs.forEach((im, k) => {
        if (k === i) gsap.fromTo(im, { opacity: 0, scale: 1.3 }, { opacity: 1, scale: 1.06, duration: 0.9, ease: 'expo.out', overwrite: true });
        else if (k === cur) gsap.to(im, { opacity: 0, duration: 0.4, overwrite: true });
      });
      cur = i;
    };
    hideCard = () => {
      if (!on) return; on = false; cur = -1;
      gsap.to(inner, { scale: 0.7, duration: 0.5, ease: 'power3.in' });
      gsap.to(card, { opacity: 0, duration: 0.4, ease: 'power2.in', onComplete: () => { if (!on) { gsap.set(card, { visibility: 'hidden' }); imgs.forEach(im => gsap.set(im, { opacity: 0 })); } } });
    };
    items.forEach(a => a.addEventListener('pointerenter', () => show(+a.dataset.img || 0)));
    zone.addEventListener('pointerleave', hideCard);
    addEventListener('scroll', () => { if (on && !d.elementFromPoint(mx, my)?.closest('[data-img]')) hideCard(); }, { passive: true });
  }

  /* ---------- Okunabilirlik: kart başlıklarını harflere böl ---------- */
  $$('.row-t').forEach(splitChars);

  /* =================== LİSTE =================== */
  if (page === 'index') {
    const list = $('.list');
    const lis = $$('li', list);

    // süzgeç
    const filters = $('.filters');
    filters.hidden = false;
    const count = $('.count');
    $$('.pill', filters).forEach(b => b.addEventListener('click', () => {
      const f = b.dataset.f;
      $$('.pill', filters).forEach(p => p.setAttribute('aria-pressed', p === b ? 'true' : 'false'));
      let n = 0, k = 0;
      lis.forEach(li => {
        const show = f === 'all' || li.dataset.cat === f;
        if (show) n++;
        if (!M) { li.hidden = !show; return; }
        gsap.killTweensOf(li);
        if (show && (li.hidden || li.dataset.out)) {
          delete li.dataset.out;
          li.hidden = false; li.classList.add('in');
          const row = $('.row', li);
          gsap.set(row, { clearProps: 'opacity,transform' });
          gsap.fromTo(li, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: 0.8, ease: 'expo.out', delay: k * 0.07, clearProps: 'height,opacity', onComplete: () => ScrollTrigger.refresh() });
          gsap.fromTo($$('.wd', li), { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.03, delay: 0.05 + k * 0.07, clearProps: 'all' });
          k++;
        } else if (!show && !li.hidden) {
          li.dataset.out = 1;
          gsap.to(li, { height: 0, opacity: 0, duration: 0.55, ease: 'expo.inOut', onComplete: () => { li.hidden = true; delete li.dataset.out; gsap.set(li, { clearProps: 'height,opacity' }); ScrollTrigger.refresh(); } });
        }
      });
      count.textContent = n + ' yazı gösteriliyor';
    }));

    hoverCard(list, $$('.row', list));

    if (M) {
      // açılış
      const tl = gsap.timeline({ delay: introDelay });
      tl.to('.hero .line > span', { y: 0, duration: 1.4, ease: 'expo.out', stagger: 0.12 })
        .to('[data-fade]', { opacity: 1, duration: 1, ease: 'power2.out', stagger: 0.08 }, 0.45);

      // satırlar kaydırınca
      lis.forEach((li, i) => {
        const row = $('.row', li);
        ScrollTrigger.create({
          trigger: li, start: 'top 94%', once: true,
          onEnter: () => {
            li.classList.add('in');
            gsap.fromTo(row, { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', delay: 0.05, clearProps: 'all' });
            gsap.fromTo($$('.wd', li), { yPercent: 40 }, { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: 0.04, clearProps: 'transform' });
          }
        });
      });

      // hafif paralaks: başlık kaydırırken biraz kalkar
      gsap.to('.hero h1', { yPercent: -18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

      // şerit: hızı ve yönü kaydırmaya bağlı
      const track = $('.mq-track');
      let half = track.scrollWidth / 2, mx = 0, dir = -1;
      addEventListener('resize', () => { half = track.scrollWidth / 2; });
      gsap.ticker.add((t, dt) => {
        const v = lenis ? lenis.velocity : 0;
        if (v > 0.5) dir = -1; else if (v < -0.5) dir = 1;
        mx += dir * (0.035 + Math.min(Math.abs(v) * 0.02, 0.6)) * dt;
        if (mx <= -half) mx += half; if (mx > 0) mx -= half;
        track.style.transform = `translate3d(${mx}px,0,0)`;
      });
    }
  }

  /* =================== YAZI =================== */
  if (page === 'post') {
    // okuma ilerlemesi (hareket kapalıyken de çalışır)
    const bar = $('.progress');
    let ticking = false;
    const upd = () => {
      const max = d.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
      ticking = false;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();

    // içindekiler: aktif başlık
    const links = $$('.toc a');
    const secs = links.map(a => d.getElementById(a.getAttribute('href').slice(1)));
    const tocList = $('.toc ol');
    const setActive = (id) => links.forEach(a => {
      const on = a.getAttribute('href') === '#' + id;
      if (on) {
        a.setAttribute('aria-current', 'true');
        if (tocList.scrollWidth > tocList.clientWidth) tocList.scrollTo({ left: a.parentElement.offsetLeft - 16, behavior: M ? 'smooth' : 'auto' });
      } else a.removeAttribute('aria-current');
    });
    const io = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: '-35% 0px -60% 0px' });
    secs.forEach(s => io.observe(s));
    links.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); scrollToEl(secs[i]); history.replaceState(null, '', '#' + secs[i].id); }));

    hoverCard($('.next'), $$('.next-a'));

    if (M) {
      // başlık kelime kelime
      const h1 = $('.post-title');
      const ws = splitWords(h1, 'w');
      h1.setAttribute('aria-label', h1.textContent);
      $$('.w', h1).forEach(w => w.setAttribute('aria-hidden', 'true'));
      gsap.set(ws, { yPercent: 110 });
      h1.style.visibility = 'visible';
      const tl = gsap.timeline({ delay: introDelay });
      tl.to(ws, { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: 0.06 })
        .to('[data-fade]', { opacity: 1, duration: 1, ease: 'power2.out', stagger: 0.1 }, 0.35);

      // kapak: kenarlara açılır
      const cover = $('.cover'), cimg = $('img', cover);
      const side = innerWidth < 760 ? 5 : 12;
      gsap.fromTo(cover, { clipPath: `inset(0% ${side}% 0% ${side}% round 24px)` }, {
        clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
        scrollTrigger: { trigger: cover, start: 'top 90%', end: 'top 10%', scrub: true }
      });
      gsap.fromTo(cimg, { scale: 1.22 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: cover, start: 'top bottom', end: 'bottom top', scrub: true } });

      // bölüm öğeleri
      $$('[data-rv]').forEach(el => gsap.from(el, { opacity: 0, y: 40, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } }));

      // tablo satırları sırayla + uzunluk çubukları
      const rows = $$('.sizes tbody tr');
      gsap.from(rows, { opacity: 0, y: 24, duration: 0.9, ease: 'expo.out', stagger: 0.14, scrollTrigger: { trigger: '.sizes', start: 'top 82%', once: true } });
      gsap.from('.lbar i', { scaleX: 0, duration: 1.4, ease: 'expo.out', stagger: 0.14, delay: 0.2, scrollTrigger: { trigger: '.sizes', start: 'top 82%', once: true } });

      // modüller tek tek dizilir
      $$('.mod-r').forEach((r, i) => gsap.from($$('i', r), { opacity: 0, scaleY: 0.2, transformOrigin: 'bottom', duration: 0.7, ease: 'back.out(2)', stagger: 0.08, delay: i * 0.12, scrollTrigger: { trigger: '.mods', start: 'top 85%', once: true } }));

      // alıntı kelime kelime koyulaşır
      const q = $('[data-words-scrub]');
      q.setAttribute('aria-label', q.textContent);
      const qw = splitWords(q, 'qw');
      $$('.qw', q).forEach(w => w.setAttribute('aria-hidden', 'true'));
      gsap.fromTo(qw, { opacity: 0.14 }, { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: q, start: 'top 78%', end: 'bottom 42%', scrub: true } });

      // sonraki yazı harfleri
      gsap.from($$('.next .wd'), { yPercent: 50, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: '.next', start: 'top 80%', once: true } });
    }
  }

  if (M) addEventListener('load', () => ScrollTrigger.refresh());
})();

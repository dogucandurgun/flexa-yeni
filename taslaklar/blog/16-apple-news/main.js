/* Konsept 16 — Yayın sayfası. İçerik JS'siz okunur; hareket yalnız html.m varken (JS + GSAP + reduce değil). */
(() => {
  const d = document, root = d.documentElement;
  const hasG = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (!hasG) root.classList.remove('m');
  const M = root.classList.contains('m') && hasG;
  window.__an = 1;
  const page = d.body.dataset.page;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const DATA = window.FLEXA_YAZILAR || [];
  const CAT = window.FLEXA_KATEGORI || { urun: 'Ürün', rehber: 'Rehber', saha: 'Saha' };
  const IMG = '../ortak/img/';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- Lenis + ScrollTrigger ---------- */
  let lenis = null;
  if (M) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.Flip) gsap.registerPlugin(Flip);
    if (typeof window.Lenis !== 'undefined') {
      lenis = new Lenis({ lerp: 0.11, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
  }
  const lnH = () => ($('.ln') ? $('.ln').offsetHeight : 0) + 8;
  const scrollToEl = el => {
    if (lenis) lenis.scrollTo(el, { offset: -lnH(), duration: 1.2 });
    else el.scrollIntoView({ behavior: M ? 'smooth' : 'auto', block: 'start' });
  };
  d.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.classList.contains('skip')) return;
    const id = a.getAttribute('href').slice(1);
    const el = id && d.getElementById(id);
    if (!el) return;
    e.preventDefault();
    scrollToEl(el);
    history.replaceState(null, '', '#' + id);
  });

  /* ---------- Ortak: görünür olma ---------- */
  if (M) {
    ScrollTrigger.batch('[data-r]', {
      start: 'top 90%', once: true,
      onEnter: b => gsap.to(b, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08 })
    });
  }

  /* ---------- Kelime kelime koyulaşma ---------- */
  function splitWords(el) {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = d.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(t => {
            if (!t) return;
            if (/^\s+$/.test(t)) frag.appendChild(d.createTextNode(t));
            else { const s = d.createElement('span'); s.className = 'w'; s.textContent = t; frag.appendChild(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
    return $$('.w', el);
  }
  function inkOnScroll(el, start, end) {
    const words = splitWords(el);
    gsap.to(words, {
      color: i => (words[i].closest('strong') ? '#8A5F00' : '#141414'),
      ease: 'none', stagger: 0.12,
      scrollTrigger: { trigger: el, start, end, scrub: 0.6 }
    });
  }

  const cardHTML = (p, lazy = true) => `<li class="card" data-cat="${p.cat}" data-id="${p.id}"><a href="yazi.html"><div class="card-img"><img src="${IMG + p.img}" width="${p.w}" height="${p.h}" alt="${esc(p.alt)}"${lazy ? ' loading="lazy"' : ''} decoding="async"></div><div class="card-b"><p class="card-k mono"><i class="dot"></i>${CAT[p.cat]}${p.ornek ? ' <span class="tag">Örnek</span>' : ''}</p><h3>${esc(p.title)}</h3><p class="card-m"><time datetime="${p.iso}">${p.date}</time> · ${p.min} dk</p></div></a></li>`;

  /* =================== Liste sayfası =================== */
  if (page === 'index') {
    const counts = { all: DATA.length };
    DATA.forEach(p => { counts[p.cat] = (counts[p.cat] || 0) + 1; });
    $$('[data-count]').forEach(el => { el.textContent = counts[el.dataset.count] || 0; });

    /* akan kapaklar */
    const cv = p => `<div class="cv"><img src="${IMG + p.img}" alt="" width="${p.w}" height="${p.h}" loading="lazy" decoding="async"><span class="mono">${CAT[p.cat]}</span><b>${esc(p.title)}</b></div>`;
    const halves = { a: DATA.slice(0, 6), b: DATA.slice(6) };
    $$('[data-mq]').forEach(t => { const h = halves[t.dataset.mq].map(cv).join(''); t.innerHTML = h + h; });
    $$('[data-nl]').forEach(t => {
      const k = +t.dataset.nl;
      const h = DATA.filter((_, i) => i % 3 === k).map(p => `<img src="${IMG + p.img}" alt="" width="${p.w}" height="${p.h}" loading="lazy" decoding="async">`).join('');
      t.innerHTML = h + h;
    });

    /* ızgara: diziden yeniden kur (HTML'deki ilk 6 yazı JS'siz yedek) */
    const grid = $('.grid');
    const LIMIT = 6;
    grid.innerHTML = DATA.map(p => cardHTML(p)).join('');
    const cards = $$('.card', grid);
    const filters = $('.filters'), pills = $$('.pill', filters);
    const more = $('.more'), countEl = $('.count');
    let f = 'all', expanded = false;
    filters.hidden = false;

    function apply(animate, focusNew) {
      const before = new Set(cards.filter(c => !c.hidden));
      const state = animate && M && window.Flip ? Flip.getState(cards) : null;
      const h0 = grid.offsetHeight;
      let shown = 0, n = 0;
      cards.forEach(c => {
        const match = f === 'all' || c.dataset.cat === f;
        if (match) n++;
        const vis = match && (f !== 'all' || expanded || n <= LIMIT);
        c.hidden = !vis;
        if (vis) shown++;
      });
      const total = f === 'all' ? DATA.length : counts[f];
      countEl.textContent = `Gösterilen: ${shown} / ${total} yazı` + (f === 'all' ? '' : ` · ${CAT[f]}`);
      const rest = total - shown;
      more.hidden = rest <= 0;
      $('.more-n', more).textContent = rest > 0 ? `(${rest})` : '';
      const added = cards.filter(c => !c.hidden && !before.has(c));
      if (state) {
        gsap.fromTo(grid, { height: h0 }, { height: grid.offsetHeight, duration: 0.75, ease: 'expo.inOut', clearProps: 'height' });
        Flip.from(state, {
          duration: 0.75, ease: 'expo.inOut', absolute: true, nested: true,
          onEnter: els => gsap.fromTo(els, { opacity: 0, y: 40, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: 'expo.out', stagger: 0.06, delay: 0.2 }),
          onLeave: els => gsap.to(els, { opacity: 0, scale: 0.94, duration: 0.35, ease: 'power2.in' }),
          onComplete: () => ScrollTrigger.refresh()
        });
      }
      if (focusNew && M && added.length) {
        gsap.fromTo(grid, { height: h0 }, { height: grid.offsetHeight, duration: 0.9, ease: 'expo.inOut', clearProps: 'height' });
        gsap.fromTo(added, { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', stagger: 0.07, delay: 0.1, clearProps: 'transform,opacity', onComplete: () => ScrollTrigger.refresh() });
      }
      if (focusNew && added[0]) $('a', added[0]).focus({ preventScroll: true });
    }
    pills.forEach(b => b.addEventListener('click', () => {
      if (b.dataset.f === f) return;
      f = b.dataset.f;
      pills.forEach(p => p.setAttribute('aria-pressed', String(p === b)));
      apply(true);
    }));
    more.addEventListener('click', () => { expanded = true; apply(false, true); });
    $$('[data-goto]').forEach(a => a.addEventListener('click', () => {
      const p = pills.find(x => x.dataset.f === a.dataset.goto);
      if (p) setTimeout(() => p.click(), M ? 500 : 0);
    }));
    apply(false);

    /* SSS: yumuşak açılır */
    $$('.faq details').forEach(dt => {
      const sum = $('summary', dt), a = $('.faq-a', dt);
      let busy = false;
      sum.addEventListener('click', e => {
        if (!M) return;
        e.preventDefault();
        if (busy) return;
        busy = true;
        if (dt.open) {
          gsap.to(a, { height: 0, duration: 0.45, ease: 'expo.inOut', onComplete: () => { dt.open = false; a.style.height = ''; busy = false; ScrollTrigger.refresh(); } });
        } else {
          dt.open = true;
          gsap.fromTo(a, { height: 0 }, { height: 'auto', duration: 0.65, ease: 'expo.out', onComplete: () => { a.style.height = ''; busy = false; ScrollTrigger.refresh(); } });
          gsap.fromTo($('p', a), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', delay: 0.08 });
        }
      });
    });

    /* bülten (taslak: gönderim yok) */
    const form = $('.nl-f'), inp = $('#nl-e'), msg = $('.nl-msg');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const ok = inp.value.trim() !== '' && inp.checkValidity();
      inp.setAttribute('aria-invalid', String(!ok));
      msg.classList.toggle('err', !ok);
      msg.textContent = ok ? 'Taslak: gönderim kapalı. Adresiniz kaydedilmedi.' : 'Geçerli bir e-posta adresi yazın.';
      if (!ok) inp.focus();
    });

    if (M) {
      /* kahraman */
      gsap.to('.hero-h > span', { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12, delay: 0.1 });
      const fan = $('.fan');
      const st = { a: 0.25, b: 0 };
      const upd = () => fan.style.setProperty('--s', (st.a + 0.3 * st.b).toFixed(4));
      upd();
      gsap.to('.fan-in', { opacity: 1, y: 0, duration: 1.5, ease: 'expo.out', stagger: { each: 0.07, from: 'center' }, delay: 0.35 });
      gsap.to(st, { a: 0.7, duration: 2, ease: 'expo.out', delay: 0.45, onUpdate: upd });
      const ftl = { trigger: fan, start: 'top 80%', end: 'bottom 20%', scrub: 0.7 };
      gsap.to(st, { b: 1, ease: 'none', onUpdate: upd, scrollTrigger: ftl });
      $$('.fan-card', fan).forEach(c => {
        const a = +getComputedStyle(c).getPropertyValue('--a') || 0;
        c.style.setProperty('--ly', '0px');
        gsap.to(c, { '--ly': -(26 + (3 - a) * 20) + 'px', ease: 'none', scrollTrigger: { ...ftl } });
      });

      /* büyük cümleler */
      $$('.say-p').forEach(p => inkOnScroll(p, 'top 82%', 'bottom 52%'));

      /* bant sayıları */
      $$('.band [data-count]').forEach(el => {
        const n = +el.textContent;
        const o = { v: 0 };
        el.textContent = '0';
        gsap.to(o, { v: n, duration: 1.4, ease: 'expo.out', onUpdate: () => { el.textContent = Math.round(o.v); },
          scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
      });

      /* tablet içi kayar önizleme */
      const scr = $('.tab-scr'), doc = $('.tab-doc');
      gsap.to(doc, { y: () => -Math.max(0, doc.scrollHeight - scr.clientHeight), ease: 'none',
        scrollTrigger: { trigger: '.stage', start: 'top 75%', end: 'bottom 25%', scrub: 0.8, invalidateOnRefresh: true } });

      /* ızgara kartları */
      ScrollTrigger.batch('.grid .card:not([hidden])', {
        start: 'top 92%', once: true,
        onEnter: b => gsap.from(b, { opacity: 0, y: 50, duration: 1, ease: 'expo.out', stagger: 0.08, clearProps: 'transform,opacity' })
      });

      /* seriler: yığılan kartlar */
      const mm = gsap.matchMedia();
      mm.add('(min-width: 861px)', () => {
        const sers = $$('.ser');
        sers.forEach((s, i) => {
          const next = sers[i + 1];
          if (!next) return;
          gsap.to(s, { scale: 0.94, ease: 'none',
            scrollTrigger: { trigger: next, start: 'top bottom', end: () => 'top ' + (84 + (i + 1) * 18) + 'px', scrub: true } });
        });
      });
      $$('.ser').forEach(s => {
        gsap.from($$('.ser-v img', s), { y: 60, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1,
          scrollTrigger: { trigger: s, start: 'top 75%', once: true } });
      });

      /* karşılaştırma satırları */
      gsap.from('.cmp-t tbody tr', { opacity: 0, y: 24, duration: 0.9, ease: 'expo.out', stagger: 0.09,
        scrollTrigger: { trigger: '.cmp-t', start: 'top 75%', once: true } });
      gsap.from('.cmp-t thead img', { opacity: 0, y: 30, scale: 0.9, duration: 1, ease: 'expo.out', stagger: 0.1,
        scrollTrigger: { trigger: '.cmp-t', start: 'top 80%', once: true } });

      /* yerel menü: etkin bağlantı */
      const lnLinks = $$('.ln-links a');
      ['one-cikanlar', 'kategoriler', 'yazilar'].forEach(id => {
        const sec = d.getElementById(id);
        const link = lnLinks.find(l => l.getAttribute('href') === '#' + id);
        if (sec && link) ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: s => link.classList.toggle('on', s.isActive) });
      });

      addEventListener('load', () => ScrollTrigger.refresh());
    }
  }

  /* =================== Yazı sayfası =================== */
  if (page === 'yazi') {
    /* paylaş */
    const msg = $('.sh-msg');
    let tm;
    const say = (t, btn) => {
      msg.textContent = t;
      if (btn) btn.classList.add('done');
      clearTimeout(tm);
      tm = setTimeout(() => { msg.textContent = ''; if (btn) btn.classList.remove('done'); }, 2400);
    };
    const copyBtn = $('[data-copy]');
    copyBtn.addEventListener('click', async () => {
      const url = location.href.split('#')[0];
      let ok = false;
      try { await navigator.clipboard.writeText(url); ok = true; } catch (e) {
        const ta = d.createElement('textarea');
        ta.value = url; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        d.body.appendChild(ta); ta.select();
        try { ok = d.execCommand('copy'); } catch (err) {}
        ta.remove();
      }
      say(ok ? 'Bağlantı kopyalandı' : 'Kopyalanamadı', ok ? copyBtn : null);
    });
    const mail = $('[data-mail]');
    mail.href = 'mailto:?subject=' + encodeURIComponent(d.querySelector('h1').textContent) + '&body=' + encodeURIComponent(location.href.split('#')[0]);
    const nat = $('[data-native]');
    if (navigator.share) {
      nat.hidden = false;
      nat.addEventListener('click', () => navigator.share({ title: d.title, url: location.href.split('#')[0] }).catch(() => {}));
    }

    /* okuma ilerlemesi (hareket değil, gösterge) */
    const prog = $('.ln-prog'), art = $('.art');
    let raf = 0;
    const onScroll = () => {
      raf = 0;
      const r = art.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
      prog.style.transform = `scaleX(${p.toFixed(4)})`;
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(onScroll); }, { passive: true });
    onScroll();

    if (M) {
      const cc = $('.cover-c'), g = parseFloat(getComputedStyle($('.art-h')).paddingLeft) || 24;
      gsap.fromTo(cc, { clipPath: `inset(0px ${g}px round 28px)` }, { clipPath: 'inset(0px 0px round 0px)', ease: 'none',
        scrollTrigger: { trigger: '.cover', start: 'top 80%', end: 'top 10%', scrub: 0.5 } });
      gsap.fromTo($('img', cc), { scale: 1.14 }, { scale: 1, ease: 'none',
        scrollTrigger: { trigger: '.cover', start: 'top 100%', end: 'bottom top', scrub: 0.5 } });
      inkOnScroll($('.pull p'), 'top 80%', 'bottom 45%');
      gsap.from('.who > div', { opacity: 0, y: 30, duration: 1, ease: 'expo.out', stagger: 0.1,
        scrollTrigger: { trigger: '.who', start: 'top 82%', once: true } });
      gsap.from('.same li', { opacity: 0, y: 24, duration: 0.9, ease: 'expo.out', stagger: 0.07,
        scrollTrigger: { trigger: '.same', start: 'top 82%', once: true } });
      gsap.from('.tbl tbody tr', { opacity: 0, x: -16, duration: 0.8, ease: 'expo.out', stagger: 0.08,
        scrollTrigger: { trigger: '.tbl', start: 'top 82%', once: true } });
      gsap.from('.next-c', { opacity: 0, y: 60, duration: 1.2, ease: 'expo.out',
        scrollTrigger: { trigger: '.next-c', start: 'top 85%', once: true } });
      gsap.from('.strip .card', { opacity: 0, x: 60, duration: 1.1, ease: 'expo.out', stagger: 0.08,
        scrollTrigger: { trigger: '.strip', start: 'top 88%', once: true } });
      addEventListener('load', () => ScrollTrigger.refresh());
    }
  }
})();

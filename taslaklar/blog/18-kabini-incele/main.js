/* Konsept 18 — Kabini incele.
   Duraklı ilerleme (scrub yok): tekerlek / tuş / kaydırma / düğme = tek durak; geçiş bitene kadar giriş kilitli.
   Her yazı durağında kamera o cama yaklaşır; künye, başlık, özet HTML kartta. Kapağa tıkla = tam inceleme. */
import { YAZILAR, KAT, pad } from './yazilar.js';

const d = document, root = d.documentElement;
window.__k18 = 1;
const $ = (s, c = d) => c.querySelector(s);
const $$ = (s, c = d) => [...c.querySelectorAll(s)];
const hasG = typeof window.gsap !== 'undefined';
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ANIM = hasG && !RM;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
if (!ANIM) root.classList.remove('cur-in');
const stage = $('#stage'), card = $('#card'), hsL = $('#hs'), rail = $('#rail');
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const now = () => performance.now();
const isMob = () => innerWidth < 860;

/* ---------- Perde (sayfa geçişi) ---------- */
const curtain = $('.curtain'), cK = $('.c-k', curtain), cT = $('.c-tt > span', curtain);
if (ANIM && root.classList.contains('cur-in')) {
  let info = {};
  try { info = JSON.parse(sessionStorage.getItem('k18-cur') || '{}'); sessionStorage.removeItem('k18-cur'); } catch (e) {}
  cK.textContent = info.k || ''; cT.textContent = info.t || '';
  gsap.set(curtain, { yPercent: 0, visibility: 'visible' });
  root.classList.remove('cur-in');
  gsap.timeline({ delay: 0.15 })
    .to(cT, { yPercent: -110, duration: 0.6, ease: 'expo.in' })
    .to(curtain, { yPercent: -100, duration: 1, ease: 'expo.inOut' }, '-=.25')
    .set(curtain, { visibility: 'hidden', yPercent: 100 }).set(cT, { yPercent: 0 });
}
function goHref(href, k, t) {
  if (!ANIM) { location.href = href; return; }
  try { sessionStorage.setItem('k18-cur', JSON.stringify({ k, t })); } catch (e) {}
  cK.textContent = k; cT.textContent = t;
  gsap.timeline({ onComplete: () => { location.href = href; } })
    .fromTo(curtain, { yPercent: 100, visibility: 'visible' }, { yPercent: 0, duration: 0.85, ease: 'expo.inOut' })
    .fromTo(cT, { yPercent: 110 }, { yPercent: 0, duration: 0.7, ease: 'expo.out' }, '-=.35')
    .fromTo($('.c-bar', curtain), { scaleX: 0, transformOrigin: 'left' }, { scaleX: 1, duration: 0.6, ease: 'expo.out' }, '<')
    .to({}, { duration: 0.12 });
}
d.addEventListener('click', e => {
  const a = e.target.closest('a[data-post]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  const y = YAZILAR[+a.dataset.post - 1];
  goHref(a.getAttribute('href'), `${pad(y.no)} · ${KAT[y.kat]}`, y.baslik);
});
addEventListener('pageshow', e => { if (e.persisted && hasG) gsap.set(curtain, { visibility: 'hidden', yPercent: 100 }); });

/* =========================================================
   Duraklar
   ========================================================= */
const DOOR = 4; // cam 05 = sağ kısa yüzün öne yakın modülü = kapı
const FACE = ['ön yüz', 'sağ yüz', 'arka yüz', 'sol yüz'];
const faceOf = i => i < 4 ? 0 : i < 6 ? 1 : i < 10 ? 2 : 3;
const SW = [['Sarı', '#F2B300', 'renk-sari.webp'], ['Petrol', '#1F7F86', 'renk-petrol.webp'], ['Yeşil', '#4F7F45', 'renk-yesil.webp'], ['Krem', '#E3D8C1', 'renk-krem.webp']];
const STOPS = [
  { k: 'genel', ad: 'Genel bakış' },
  { k: 'zemin', ad: 'Zemin', y: 2 },
  { k: 'profil', ad: 'Profil', y: 0 },
  { k: 'camlar', ad: 'Camlar takılır', kisa: 'Camlar' },
  ...YAZILAR.map((y, i) => ({ k: 'cam', ad: `Cam ${pad(y.no)}`, y: i, m: i })),
  { k: 'bant', ad: 'Bantlar' },
  { k: 'kapi', ad: 'Kapı ve iç mekân', kisa: 'İç mekân' },
  { k: 'aksam', ad: 'Akşam' }
];
const LAST = STOPS.length - 1;
const S = { stop: 0, mode: 'stop', busy: true, cool: 0, filter: 'all', paint: 0, night: null, board: -1, flip: new Set() };
const catOk = i => S.filter === 'all' || YAZILAR[i].kat === S.filter;
const allowed = s => STOPS[s].k !== 'cam' || catOk(STOPS[s].m);
const nextS = (s, dir) => { let t = s + dir; while (t >= 0 && t <= LAST && !allowed(t)) t += dir; return t < 0 || t > LAST ? null : t; };
const isNight = () => S.night ?? (S.stop === LAST);
let E = null; // motor (3D ya da statik)

/* ---------- Kart ---------- */
const kick = (s, t) => `<p class="mono c-k"><b>${pad(s)}</b><span>${t}</span></p>`;
const post = (y, o = {}) => `${o.thumb ? `<div class="c-thumb"><img src="../ortak/img/${y.img}" alt="${y.alt}" width="1920" height="1080"></div>` : ''}
  <p class="mono c-meta"><span>No ${pad(y.no)}</span><span>${KAT[y.kat]}</span><span>${y.tarih} · ${y.dk} dk</span>${y.ornek ? '<span class="ornek">Örnek</span>' : ''}</p>
  <h2 class="c-t">${y.baslik}</h2><p class="c-x">${y.ozet}</p>
  <div class="c-in">${y.giris.map(p => `<p>${p}</p>`).join('')}${y.ornek ? '<p class="c-note mono">Örnek yazı · taslak içerik</p>' : ''}</div>`;
const read = y => `<a class="btn btn-y" href="yazi.html?id=${y.no}" data-post="${y.no}"><span>Yazıyı oku <span class="arr" aria-hidden="true">→</span></span></a>`;
const btn = (act, label, cls = 'btn-o') => `<button class="btn ${cls}" type="button" data-act="${act}"><span>${label}</span></button>`;
const ARR = ' <span class="arr" aria-hidden="true">→</span>';
const hint = (h) => `<p class="mono c-hint">${h}</p>`;

function cardState() {
  const s = S.stop, st = STOPS[s], m = S.mode, ins = m === 'inspect';
  const gl = E && E.gl;
  const insBtn = ins ? btn('back', '← Geri') : btn('inspect', 'Yakından incele');
  switch (st.k) {
    case 'genel': return { cls: 'intro', html: `${kick(0, 'Blog · FLEXA 480 · Kasım 2026')}<div class="c-body"><h2 class="c-h1">Sahadan<br>notlar.</h2><p class="c-x">Bir kabin kuruyoruz; her parçası bir yazı. Durak durak ilerleyin, her camda durup yakından bakın.</p></div><div class="c-acts">${btn('next', 'Kabini kur' + ARR, 'btn-d')}${btn('list', 'Listeyi göster')}</div>${hint('Tekerlek, ok tuşları ya da İleri · tek durak')}` };
    case 'zemin': { const y = YAZILAR[st.y]; return { cls: ins ? 'ins' : '', html: `${kick(1, 'Zemin · meşe döşeme · zemindeki kapak')}<div class="c-body">${post(y)}</div><div class="c-acts">${read(y)}${insBtn}</div>` }; }
    case 'profil': { const y = YAZILAR[st.y]; return { cls: ins ? 'ins' : '', html: `${kick(2, 'Profil · RAL 9005 alüminyum · 295 cm')}<div class="c-body">${post(y, { thumb: !ins })}</div><div class="c-acts">${read(y)}${insBtn}</div>` }; }
    case 'camlar': return { cls: 'ov', html: `${kick(3, 'Camlar · 112 cm modül · 12 cam')}<div class="c-body"><h2 class="s-big">Her cam bir yazı.</h2><p class="c-x">On iki cephe modülünün her birinde bir yazının kapağı var. Bir numaraya dokunun; o cama yaklaşalım.</p></div><div class="c-acts">${btn('first', 'Cam 01’den başla' + ARR, 'btn-d')}${btn('list', 'Listeyi göster')}</div>${gl ? hint('<i>Sürükleyin</i> kabinin etrafında dönün') : ''}` };
    case 'cam': {
      const y = YAZILAR[st.m], door = st.m === DOOR, fl = S.flip.has(st.m);
      const third = door ? btn('door', 'Kapıyı aç, içeri gir') : (gl && !ins ? btn('flip', fl ? 'Cama çevir' : 'Panele çevir') : '');
      return { cls: ins ? 'ins' : '', html: `${kick(s, `Cam ${pad(y.no)} / 12 · ${FACE[faceOf(st.m)]}${door ? ' · kapı' : ''}`)}<div class="c-body">${post(y)}</div><div class="c-acts">${read(y)}${insBtn}${third}</div>` };
    }
    case 'bant': return { cls: '', html: `${kick(16, 'Bant · marka rengi')}<div class="c-body"><h2 class="s-big">Bantlar markanın rengini taşır.</h2><p class="c-x">Profil ve cam aynı kalır; alt ve üst bantlar markanın rengine boyanır. Bir renk seçin.</p><div class="sw" role="group" aria-label="Bant rengi">${SW.map((c, i) => `<button type="button" style="--c:${c[1]}" data-sw="${i}" aria-pressed="${i === S.paint}">${c[0]}</button>`).join('')}</div><div class="c-rel"><p class="mono">İlgili yazılar</p>${[3, 10].map(i => `<button type="button" data-stop="${i + 4}"><span class="mono">${pad(i + 1)}</span><span class="t">${YAZILAR[i].baslik}</span></button>`).join('')}</div></div>` };
    case 'kapi': {
      if (m === 'inside') return { cls: 'ov', html: `${kick(17, 'İçerideyiz · tüm yazılar')}<div class="c-body"><h2 class="s-big">Pano.</h2><p class="c-x">On iki yazının kapağı: dört sütun, üç sıra. Bir kapağa dokunun; yaklaşalım.</p></div><div class="c-acts">${btn('back', '← Dışarı çık')}${btn('list', 'Listeyi göster')}</div>` };
      if (m === 'board') { const y = YAZILAR[S.board]; return { cls: '', html: `${kick(17, `Pano · ${pad(y.no)} / 12`)}<div class="c-body">${post(y)}</div><div class="c-acts">${read(y)}${btn('back', '← Panoya dön')}${btn('tocam', 'Camına git')}</div>` }; }
      return { cls: 'ov', html: `${kick(17, 'Kapı · iç mekân')}<div class="c-body"><h2 class="s-big">İçeride tüm yazılar.</h2><p class="c-x">Kapı, 05 numaralı cam modülü. İçeri girin; panoda on iki yazının kapağı asılı.</p></div><div class="c-acts">${btn('enter', 'İçeri gir' + ARR, 'btn-d')}${btn('door5', 'Kapıdaki yazı · 05')}</div>` };
    }
    case 'aksam': return { cls: 'ov', html: `${kick(18, 'Akşam · serbest mod')}<div class="c-body"><h2 class="s-big">12 yazı, 12 cam.</h2><p class="c-x">${isNight() ? 'Işıklar yandı.' : 'Gün ışığı.'} ${gl ? 'Kabini sürükleyerek çevirin, bir numaraya dokunun.' : 'Bir yazı seçin ya da listeyi açın.'}</p></div><div class="c-acts">${btn('night', isNight() ? 'Işıkları kapat' : 'Işıkları aç')}<a class="btn btn-y" href="#"><span>Kabinini tasarla${ARR}</span></a></div>` };
  }
  return { cls: '', html: '' };
}
function renderCard(delay = 0, quick = false) {
  const { cls, html } = cardState();
  const hadFocus = card.contains(d.activeElement);
  const put = () => {
    card.className = 'card ' + cls; card.innerHTML = html;
    if (hadFocus) { const f = card.querySelector('.c-acts button, .c-acts a, .sw button'); if (f) f.focus({ preventScroll: true }); }
  };
  if (!ANIM) { put(); return; }
  gsap.killTweensOf(card);
  gsap.set(card, { yPercent: isMob() ? 0 : -50 }); // gsap, CSS translate'i sıfırlar; ortalamayı kendisi taşır
  if (quick) { gsap.to(card, { opacity: 0, duration: 0.2, onComplete() { put(); gsap.to(card, { opacity: 1, duration: 0.45, ease: 'power2.out' }); } }); return; }
  gsap.to(card, { opacity: 0, y: 12, duration: 0.3, ease: 'power2.in', onComplete() { put(); gsap.fromTo(card, { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out', delay }); } });
}

if (ANIM) addEventListener('resize', () => gsap.set(card, { yPercent: isMob() ? 0 : -50 }));
/* ---------- Durak listesi, alt çubuk, çekmece ---------- */
const railItem = s => `<button type="button" data-stop="${s}"><span class="rl">${STOPS[s].kisa || STOPS[s].ad}</span><span class="mono">${pad(s)}</span></button>`;
rail.innerHTML = [0, 1, 2, 3].map(railItem).join('') +
  `<div class="r-cams" role="group" aria-label="Camlar 01–12">${YAZILAR.map((y, i) => `<button type="button" data-stop="${i + 4}" aria-label="Cam ${pad(y.no)}: ${y.baslik}" title="${pad(y.no)} · ${y.baslik}">${pad(y.no)}</button>`).join('')}</div>` +
  [16, 17, 18].map(railItem).join('');
const drList = $('#dr-list'), drStops = $('#dr-stops'), drawer = $('#liste');
drList.innerHTML = YAZILAR.map((y, i) => `<li class="dr-it" data-cat="${y.kat}">
  <div class="im"><img src="../ortak/img/${y.img}" alt="" width="1920" height="1080" loading="lazy" decoding="async"></div>
  <div><p class="mono m"><span>${pad(y.no)}</span><span>${KAT[y.kat]}</span><span>${y.tarih}</span>${y.ornek ? '<span class="ornek">Örnek</span>' : ''}</p>
  <h3>${y.baslik}</h3>
  <div class="a"><button class="pill" type="button" data-stop="${i + 4}">Kabinde göster</button><a class="pill" href="yazi.html?id=${y.no}" data-post="${y.no}">Yazıyı oku →</a></div></div></li>`).join('');
drStops.innerHTML = STOPS.map((st, s) => `<li><button type="button" data-stop="${s}"><span class="mono">${pad(s)}</span>${st.ad}</button></li>`).join('');
const barN = $('.bar-n'), barT = $('.bar-t'), barP = $('.bar-p i'), bPrev = $('.bb-prev'), bNext = $('.bb-next'), dnB = $('.dn'), dnT = $('.dn-t');

function syncUI() {
  const s = S.stop, st = STOPS[s];
  let t = st.ad;
  if (st.k === 'cam') t = `Cam ${pad(st.m + 1)} · ${KAT[YAZILAR[st.m].kat]}`;
  if (S.mode === 'inside') t = 'İç mekân · pano';
  if (S.mode === 'board') t = `Pano · ${pad(S.board + 1)}`;
  if (S.mode === 'inspect') t += ' · yakından';
  barN.textContent = `${pad(s)} / ${pad(LAST)}`; barT.textContent = t;
  barP.style.width = (s / LAST * 100) + '%';
  bPrev.disabled = s === 0 && S.mode === 'stop';
  bNext.disabled = nextS(s, 1) == null && S.mode === 'stop';
  $$('[data-stop]', rail).concat($$('[data-stop]', drStops)).forEach(b => {
    const k = +b.dataset.stop;
    if (k === s) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    b.classList.toggle('off', !allowed(k));
  });
  stage.classList.toggle('ins', S.mode === 'inspect');
  stage.classList.toggle('inn', S.mode === 'inside' || S.mode === 'board');
  const n = isNight();
  stage.classList.toggle('night', n); d.body.classList.toggle('night', n);
  dnB.setAttribute('aria-pressed', n); dnT.textContent = n ? 'Gece ışığı' : 'Gün ışığı';
  try { history.replaceState(null, '', '#durak-' + pad(s)); } catch (e) {}
}

/* ---------- Süzgeç ---------- */
const FN = { all: 'Tüm yazılar', urun: 'Ürün', rehber: 'Rehber', saha: 'Saha' };
function setFilter(f) {
  S.filter = f;
  $$('.pill[data-f]').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
  $$('.dr-it').forEach(li => { li.hidden = !(f === 'all' || li.dataset.cat === f); });
  $('#count').textContent = `${FN[f]}: ${$$('.dr-it').filter(i => !i.hidden).length} yazı`;
  E && E.filter();
  syncUI();
}

/* ---------- Çekmece ---------- */
let drOpener = null;
function openList() {
  drOpener = d.activeElement; drawer.hidden = false;
  if (ANIM) { gsap.fromTo('.dr-in', { xPercent: 100 }, { xPercent: 0, duration: 0.7, ease: 'expo.out' }); gsap.fromTo('.dr-scrim', { opacity: 0 }, { opacity: 1, duration: 0.4 }); }
  setTimeout(() => $('.dr-x').focus(), 30);
}
function closeList(then) {
  const done = () => { drawer.hidden = true; if (drOpener && drOpener.isConnected && !then) drOpener.focus({ preventScroll: true }); then && then(); };
  if (!ANIM) return done();
  gsap.to('.dr-in', { xPercent: 100, duration: 0.45, ease: 'power2.in' }); gsap.to('.dr-scrim', { opacity: 0, duration: 0.4, onComplete: done });
}
drawer.addEventListener('keydown', e => {
  if (e.key !== 'Tab') return;
  const f = $$('button:not([hidden]), a[href]', drawer).filter(el => el.offsetParent);
  if (!f.length) return;
  if (e.shiftKey && d.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && d.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
});

/* =========================================================
   Denetleyici
   ========================================================= */
const COOL = 600;
async function goStop(t, o = {}) {
  if (t == null || t < 0 || t > LAST || S.busy) return;
  if (t === S.stop && S.mode === 'stop') return;
  S.busy = true;
  const from = S.stop;
  if (S.mode === 'inside' || S.mode === 'board') { S.mode = 'stop'; renderCard(0, true); syncUI(); await E.exit(); }
  S.mode = 'stop'; S.stop = t; S.night = null;
  syncUI(); renderCard(E.gl ? 0.85 : 0);
  await E.go(t, from);
  S.busy = false; S.cool = now() + COOL;
  if (o.then) o.then();
}
const fwd = () => { if (S.busy) return; goStop(nextS(S.stop, 1)); };
function back() {
  if (S.busy) return;
  if (S.mode === 'inspect') return setInspect(false);
  if (S.mode === 'board') return boardFocus(-1);
  if (S.mode === 'inside') return exitInside();
  goStop(nextS(S.stop, -1));
}
async function setInspect(on) {
  const st = STOPS[S.stop];
  if (S.busy || !['zemin', 'profil', 'cam'].includes(st.k) || on === (S.mode === 'inspect')) return;
  S.busy = true; S.mode = on ? 'inspect' : 'stop';
  if (on && st.k === 'cam' && S.flip.has(st.m)) { S.flip.delete(st.m); await E.flip(st.m, true); }
  renderCard(0, true); syncUI();
  await E.inspect(on);
  S.busy = false; S.cool = now() + 300;
}
async function flip() {
  const st = STOPS[S.stop];
  if (S.busy || st.k !== 'cam' || st.m === DOOR) return;
  S.busy = true;
  if (S.flip.has(st.m)) S.flip.delete(st.m); else S.flip.add(st.m);
  renderCard(0, true);
  await E.flip(st.m);
  S.busy = false;
}
async function enterInside() {
  if (S.busy || STOPS[S.stop].k !== 'kapi' || S.mode !== 'stop') return;
  S.busy = true; S.mode = 'inside'; syncUI(); renderCard(E.gl ? 1.6 : 0);
  await E.enter();
  S.busy = false; S.cool = now() + COOL;
}
async function exitInside() {
  if (S.busy || S.mode !== 'inside') return;
  S.busy = true; S.mode = 'stop'; syncUI(); renderCard(E.gl ? 1 : 0);
  await E.exit();
  S.busy = false; S.cool = now() + COOL;
}
async function boardFocus(j) {
  if (S.busy) return;
  S.busy = true; S.mode = j < 0 ? 'inside' : 'board'; S.board = j; syncUI(); renderCard(E.gl ? 0.6 : 0);
  await E.board(j);
  S.busy = false; S.cool = now() + 300;
}
function setPaint(i) {
  S.paint = i; $$('.sw button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.sw === i));
  E.paint(i);
}
function toggleNight() { S.night = !isNight(); syncUI(); E.night(); if (STOPS[S.stop].k === 'aksam') renderCard(0, true); }

/* tıklamalar (kart, araçlar, çubuk, liste) */
d.addEventListener('click', e => {
  const t = e.target.closest('[data-act], [data-stop], [data-f], [data-sw]');
  if (!t) return;
  if (t.dataset.f) { setFilter(t.dataset.f); return; }
  if (t.dataset.sw) { setPaint(+t.dataset.sw); return; }
  if (t.dataset.stop) {
    const k = +t.dataset.stop;
    if (!drawer.hidden) { closeList(() => goStop(k)); return; }
    goStop(k); return;
  }
  const a = t.dataset.act;
  if (a === 'list') { e.preventDefault(); openList(); }
  else if (a === 'list-close') closeList();
  else if (a === 'next') fwd();
  else if (a === 'back') back();
  else if (a === 'inspect') setInspect(true);
  else if (a === 'flip') flip();
  else if (a === 'enter') enterInside();
  else if (a === 'door') goStop(17, { then: () => enterInside() });
  else if (a === 'door5') goStop(4 + DOOR);
  else if (a === 'first') goStop(nextS(3, 1));
  else if (a === 'tocam') goStop(4 + S.board);
  else if (a === 'night') toggleNight();
});

/* tek durak girişleri: tekerlek, tuşlar, kaydırma */
function step(dir) {
  if (S.busy || now() < S.cool) return false;
  if (dir > 0) fwd(); else back();
  return true;
}
let wLast = 0, wAbs = 0, wUsed = false;
stage.addEventListener('wheel', e => {
  const sc = e.target.closest('.c-body');
  if (sc && sc.scrollHeight > sc.clientHeight + 2) return; // kart içeriği kayar
  e.preventDefault();
  const t = now(), dv = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX, a = Math.abs(dv);
  const gap = t - wLast; wLast = t;
  if (gap > 220 || a > wAbs * 1.8 + 12) wUsed = false; // yeni hareket (atalet değil)
  wAbs = a;
  if (wUsed || a < 3) return;
  wUsed = true; // bu hareket tükendi (kilitliyken de: atalet yutulur)
  step(dv > 0 ? 1 : -1);
}, { passive: false });
addEventListener('keydown', e => {
  if (!drawer.hidden) { if (e.key === 'Escape') { e.preventDefault(); closeList(); } return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const tag = (d.activeElement && d.activeElement.tagName) || '';
  if (e.key === 'Escape') { if (S.mode !== 'stop') { e.preventDefault(); back(); } return; }
  if (e.repeat) { if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'PageDown', 'PageUp', ' '].includes(e.key)) e.preventDefault(); return; }
  if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key) || (e.key === ' ' && !/^(BUTTON|A|SUMMARY)$/.test(tag))) { e.preventDefault(); step(1); }
  else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); step(-1); }
  else if (e.key === 'Home') { e.preventDefault(); goStop(0); }
  else if (e.key === 'End') { e.preventDefault(); goStop(LAST); }
});
/* dokunmatik kaydırma (3D yüzeyi dışında: kart, statik görsel) */
let tch = null;
stage.addEventListener('touchstart', e => {
  if (e.target.closest('.gl-host')) return;
  const t = e.touches[0]; tch = { x: t.clientX, y: t.clientY, sc: e.target.closest('.c-body') };
}, { passive: true });
stage.addEventListener('touchend', e => {
  if (!tch) return; const t = e.changedTouches[0], dx = t.clientX - tch.x, dy = t.clientY - tch.y, sc = tch.sc; tch = null;
  if (sc && sc.scrollHeight > sc.clientHeight + 2) return;
  if (Math.abs(dy) > 50 && Math.abs(dy) > Math.abs(dx) * 1.3) step(dy < 0 ? 1 : -1);
  else if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.3 && !e.target.closest('.tools')) step(dx < 0 ? 1 : -1);
}, { passive: true });
addEventListener('hashchange', () => { const m = /durak-(\d+)/.exec(location.hash); if (m && +m[1] !== S.stop) goStop(cl(+m[1], 0, LAST)); });

/* =========================================================
   Statik motor (hareket azaltma / WebGL yok)
   ========================================================= */
const T = {
  gl: false,
  fig: $('.st-fig'), img: $('.st-img'),
  show() {
    const st = STOPS[S.stop];
    let src = 'kabin-4k.webp', grid = null;
    if (S.mode === 'inside') grid = 'board';
    else if (S.mode === 'board') src = YAZILAR[S.board].img;
    else if (st.k === 'camlar') grid = 'cam';
    else if (st.y != null) src = YAZILAR[st.y].img;
    else if (st.k === 'bant') src = SW[S.paint][2];
    if (this.img.getAttribute('src') !== '../ortak/img/' + src) this.img.src = '../ortak/img/' + src;
    this.fig.classList.toggle('grid', !!grid);
    hsL.setAttribute('aria-label', grid === 'board' ? 'Panodaki yazılar' : 'Kabin camları');
    hsL.innerHTML = grid ? `<div class="sg-grid">${YAZILAR.map((y, i) => `<button class="sg${catOk(i) ? '' : ' off'}" type="button" ${grid === 'board' ? `data-board="${i}"` : `data-stop="${i + 4}"`} aria-label="${pad(y.no)} · ${y.baslik}"><img src="../ortak/img/${y.img}" alt="" width="1920" height="1080" loading="lazy"><span>${pad(y.no)}</span></button>`).join('')}</div>` : '';
  },
  async go() { this.show(); }, jump() { this.show(); }, async inspect() {}, async flip() {},
  async enter() { this.show(); }, async exit() { this.show(); }, async board() { this.show(); },
  paint() { this.show(); }, night() {}, filter() { this.show(); }
};
hsL.addEventListener('click', e => { const b = e.target.closest('[data-board]'); if (b) boardFocus(+b.dataset.board); });

/* =========================================================
   3D motor
   ========================================================= */
async function kurGL() {
  const [THREE, { RoomEnvironment }, { CSS2DRenderer, CSS2DObject }] = await Promise.all([
    import('three'), import('three/addons/environments/RoomEnvironment.js'), import('three/addons/renderers/CSS2DRenderer.js')
  ]);
  try { await Promise.all([d.fonts.load('650 40px "Inter Tight"'), d.fonts.load('500 20px "IBM Plex Mono"'), d.fonts.load('400 20px "IBM Plex Mono"')]); } catch (e) {}

  const host = $('#gl');
  const LITE = isMob() || !fine;
  const RAD = Math.PI / 180, PI = Math.PI;
  const seg = (p, a, b) => cl((p - a) / (b - a));
  const eo = t => 1 - Math.pow(1 - t, 3);
  const back = t => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const tw = (o, v) => new Promise(res => gsap.to(o, { ...v, onComplete: res }));

  /* ölçüler (1 birim = 1 m): 480 × 240 × 295 */
  const L = 4.8, W = 2.4, H = 2.95, P = 0.06, BB = 0.2, TB = 2.69, PY = 1.5;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, LITE ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = !LITE; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  const css2 = new CSS2DRenderer();
  Object.assign(css2.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
  host.appendChild(css2.domElement);
  const ANISO = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  const BG_D = new THREE.Color('#ECEAE6'), BG_N = new THREE.Color('#0e1014'), STUDIO_N = new THREE.Color('#121418');
  scene.background = BG_D.clone();
  scene.fog = new THREE.Fog(BG_D.clone(), 40, 120);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd9d3c9, 0.45);
  const sun = new THREE.DirectionalLight(0xfff4e6, 1.7); sun.position.set(-4, 10, 6);
  sun.castShadow = !LITE; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
  sun.shadow.radius = 4;
  scene.add(hemi, sun, sun.target);
  const inL = [new THREE.PointLight(0xffd6a0, 0, 7, 1.4), new THREE.PointLight(0xffd6a0, 0, 7, 1.4)];
  inL[0].position.set(-1.2, 2.45, 0); inL[1].position.set(1.2, 2.45, 0); scene.add(...inL);

  /* --- tuvaller --- */
  const cv = (w, h) => { const c = d.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
  const wrap = (g, text, maxW, maxL) => {
    const words = text.split(' '), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur);
    if (lines.length > maxL) { lines.length = maxL; lines[maxL - 1] = lines[maxL - 1].replace(/\s*\S*$/, '…'); }
    return lines;
  };
  const MONO = '"IBM Plex Mono", ui-monospace, monospace', SANS = '"Inter Tight", system-ui, sans-serif';
  const imgCache = new Map();
  const loadImg = (src) => {
    if (!imgCache.has(src)) imgCache.set(src, new Promise(res => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = () => res(null); i.src = '../ortak/img/' + src; }));
    return imgCache.get(src);
  };
  const cover = (g, img, x, y, w, h) => {
    const r = Math.max(w / img.width, h / img.height), iw = img.width * r, ih = img.height * r;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); g.restore();
  };
  const TW = LITE ? 640 : 1024;
  /* kapak: 4:3 görsel + künye bandı (1 : 1.25) */
  function posterTex(y) {
    const Wd = TW, Hd = TW * 1.25, s = TW / 1024, c = cv(Wd, Hd), g = c.getContext('2d'), t = tex(c);
    const draw = (img) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, Wd, Hd);
      const ih = Wd * 0.75;
      if (img) cover(g, img, 0, 0, Wd, ih); else { g.fillStyle = '#E4E2DD'; g.fillRect(0, 0, Wd, ih); }
      const px = 56 * s;
      g.fillStyle = '#F2B300'; g.fillRect(px, ih + 46 * s, 56 * s, 8 * s);
      g.fillStyle = '#65605A'; g.font = `500 ${26 * s}px ${MONO}`; g.letterSpacing = `${3 * s}px`;
      g.fillText(`${pad(y.no)} · ${KAT[y.kat].toLocaleUpperCase('tr')}`, px, ih + 104 * s);
      if (y.ornek) { g.font = `400 ${20 * s}px ${MONO}`; const tw0 = g.measureText('ÖRNEK').width; g.strokeStyle = '#65605A'; g.lineWidth = 2 * s; g.strokeRect(Wd - px - tw0 - 18 * s, ih + 78 * s, tw0 + 18 * s, 36 * s); g.fillText('ÖRNEK', Wd - px - tw0 - 9 * s, ih + 103 * s); }
      g.fillStyle = '#141414'; g.font = `650 ${54 * s}px ${SANS}`; g.letterSpacing = `${-1.8 * s}px`;
      wrap(g, y.baslik, Wd - 2 * px, 3).forEach((l, i) => g.fillText(l, px, ih + 178 * s + i * 60 * s));
      g.letterSpacing = '0px';
      t.needsUpdate = true;
    };
    draw(null); loadImg(y.img).then(draw);
    return t;
  }
  function panelTex(y) {
    const s = TW / 1024, Wd = Math.round(640 * s * 1.25), Hd = Math.round(Wd * 2.36), k = Wd / 640, c = cv(Wd, Hd), g = c.getContext('2d');
    g.fillStyle = '#1d1c1a'; g.fillRect(0, 0, Wd, Hd);
    g.strokeStyle = 'rgba(245,242,236,.14)'; g.lineWidth = 2 * k; g.strokeRect(32 * k, 32 * k, Wd - 64 * k, Hd - 64 * k);
    g.fillStyle = '#B5AFA6'; g.font = `400 ${22 * k}px ${MONO}`; g.letterSpacing = `${3 * k}px`;
    g.fillText(`MODÜL ${pad(y.no)} / 12`, 64 * k, 104 * k);
    g.fillText('KAPALI PANEL · 112 CM', 64 * k, Hd - 80 * k);
    g.fillText(KAT[y.kat].toLocaleUpperCase('tr') + ' · ' + y.tarih.toLocaleUpperCase('tr'), 64 * k, Hd * 0.36);
    g.fillStyle = '#F2B300'; g.fillRect(64 * k, Hd * 0.39, 48 * k, 7 * k);
    g.fillStyle = '#F5F2EC'; g.font = `500 ${38 * k}px ${MONO}`; g.letterSpacing = `${1 * k}px`;
    wrap(g, y.baslik.toLocaleUpperCase('tr'), Wd - 128 * k, 8).forEach((l, i) => g.fillText(l, 64 * k, Hd * 0.39 + 80 * k + i * 54 * k));
    g.letterSpacing = '0px';
    return tex(c);
  }
  function floorCoverTex(y) {
    const s = TW / 1024, Wd = Math.round(1600 * s), Hd = Math.round(940 * s), c = cv(Wd, Hd), g = c.getContext('2d'), t = tex(c);
    const draw = (img) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, Wd, Hd);
      if (img) cover(g, img, 0, 0, 880 * s, Hd); else { g.fillStyle = '#E4E2DD'; g.fillRect(0, 0, 880 * s, Hd); }
      const x = 940 * s;
      g.fillStyle = '#F2B300'; g.fillRect(x, 84 * s, 64 * s, 9 * s);
      g.fillStyle = '#65605A'; g.font = `500 ${28 * s}px ${MONO}`; g.letterSpacing = `${3 * s}px`;
      g.fillText(`NO ${pad(y.no)} · ${KAT[y.kat].toLocaleUpperCase('tr')}`, x, 160 * s);
      g.fillStyle = '#141414'; g.font = `650 ${64 * s}px ${SANS}`; g.letterSpacing = `${-2.2 * s}px`;
      wrap(g, y.baslik, 600 * s, 5).forEach((l, i) => g.fillText(l, x, 262 * s + i * 70 * s));
      g.letterSpacing = '0px';
      t.needsUpdate = true;
    };
    draw(null); loadImg(y.img).then(draw);
    return t;
  }
  function woodTex() {
    const c = cv(1024, 512), g = c.getContext('2d');
    g.fillStyle = '#B98A5E'; g.fillRect(0, 0, 1024, 512);
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) {
      const y = rnd() * 512, a = 0.03 + rnd() * 0.07;
      g.strokeStyle = rnd() > 0.5 ? `rgba(90,55,25,${a})` : `rgba(255,230,190,${a})`;
      g.lineWidth = 0.6 + rnd() * 2.2; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + Math.sin(x * 0.004 + i) * 3);
      g.stroke();
    }
    for (let i = 1; i < 4; i++) { g.fillStyle = 'rgba(60,35,15,.25)'; g.fillRect(0, i * 128 - 1, 1024, 2); }
    const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }

  /* --- malzemeler --- */
  const MAT = {
    studio: new THREE.MeshStandardMaterial({ color: '#E2E0DB', roughness: 1, metalness: 0 }),
    profil: new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.34, metalness: 0.55 }),
    kaide: new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.8 }),
    mese: new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.55, metalness: 0 }),
    cati: new THREE.MeshStandardMaterial({ color: '#151515', roughness: 0.5, metalness: 0.4 }),
    isik: new THREE.MeshStandardMaterial({ color: '#f4efe6', emissive: '#ffe2b8', emissiveIntensity: 0, roughness: 0.9 }),
    hat: new THREE.LineBasicMaterial({ color: '#141414', transparent: true, opacity: 0 }),
    kesik: new THREE.LineDashedMaterial({ color: '#141414', dashSize: 0.12, gapSize: 0.08, transparent: true, opacity: 0 })
  };
  const SH = (m) => { m.castShadow = !LITE; m.receiveShadow = !LITE; return m; };
  const bandU = { uFrom: { value: new THREE.Color('#161616') }, uTo: { value: new THREE.Color('#F2B300') }, uFlow: { value: -4 }, uGlow: { value: 0 } };
  MAT.bant = new THREE.MeshStandardMaterial({ color: '#161616', roughness: 0.42, metalness: 0.15 });
  MAT.bant.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, bandU);
    sh.vertexShader = 'varying float vWX;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWX = (modelMatrix * vec4(transformed, 1.0)).x;');
    sh.fragmentShader = 'uniform vec3 uFrom; uniform vec3 uTo; uniform float uFlow; uniform float uGlow; varying float vWX;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uGlow;').replace('vec4 diffuseColor = vec4( diffuse, opacity );',
      'vec4 diffuseColor = vec4( mix(uFrom, uTo, smoothstep(uFlow + 0.22, uFlow - 0.22, vWX)), opacity );');
  };
  const glassMat = () => {
    const m = new THREE.MeshStandardMaterial({ color: '#d5e6df', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.7 });
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
        float fr = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 3.0);
        diffuseColor.a = mix(diffuseColor.a, min(1.0, diffuseColor.a + 0.45), fr);
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'flexa-cam';
    return m;
  };
  /* kapak malzemesi: ışıktan bağımsız (okunurluk), ton eşlemesiz */
  const posterMat = (t) => new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, toneMapped: false });
  const box = (w, h, dp, mat) => SH(new THREE.Mesh(new THREE.BoxGeometry(w, h, dp), mat));

  /* --- stüdyo zemini + temas gölgesi + gece ışık lekesi --- */
  const studio = new THREE.Mesh(new THREE.CircleGeometry(60, 64), MAT.studio);
  studio.rotation.x = -PI / 2; studio.receiveShadow = !LITE; scene.add(studio);
  const radial = (a0, a1) => { const c = cv(256, 256), g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, a0); r.addColorStop(0.5, a1); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); };
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.5, W * 2), new THREE.MeshBasicMaterial({ map: radial('rgba(0,0,0,.5)', 'rgba(0,0,0,.2)'), transparent: true, depthWrite: false, opacity: 0 }));
  contact.rotation.x = -PI / 2; contact.position.y = 0.003; scene.add(contact);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(L * 2.6, W * 4.2), new THREE.MeshBasicMaterial({ map: radial('rgba(255,205,140,.9)', 'rgba(255,190,120,.25)'), transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending }));
  glow.rotation.x = -PI / 2; glow.position.y = 0.004; scene.add(glow);

  /* --- ölçü çizgileri --- */
  function dim(len, label, place, cls = '') {
    const g = new THREE.Group();
    const pts = [0, 0, 0, len, 0, 0, 0, -0.12, 0, 0, 0.12, 0, len, -0.12, 0, len, 0.12, 0];
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const lineG = new THREE.Group(); lineG.add(new THREE.LineSegments(geo, MAT.hat)); g.add(lineG);
    const el = d.createElement('div'); el.className = 'lbl3 ' + cls; el.textContent = label;
    const lb = new CSS2DObject(el); lb.position.set(len / 2, 0, 0); g.add(lb);
    place(g); scene.add(g);
    return { g, lineG, el };
  }
  const d480 = dim(L, '480 CM', g => { g.position.set(-L / 2, 0.01, W / 2 + 0.6); g.rotation.x = -PI / 2; });
  const d240 = dim(W, '240 CM', g => { g.position.set(L / 2 + 0.6, 0.01, W / 2); g.rotation.set(-PI / 2, 0, PI / 2); });
  const d295 = dim(H, '295 CM', g => { g.position.set(L / 2 + 0.5, 0, W / 2 + 0.5); g.rotation.set(0, -PI / 4, PI / 2); }, 'b');
  const pLblEl = d.createElement('div'); pLblEl.className = 'lbl3'; pLblEl.textContent = 'PROFİL · RAL 9005 · 6 × 6 CM';
  const pLbl = new CSS2DObject(pLblEl); pLbl.position.set(L / 2 - 0.4, H - 0.2, W / 2 + 0.3); scene.add(pLbl);
  const rectG = new THREE.BufferGeometry().setFromPoints([[-L / 2, W / 2], [L / 2, W / 2], [L / 2, -W / 2], [-L / 2, -W / 2], [-L / 2, W / 2]].map(([x, z]) => new THREE.Vector3(x, 0.006, z)));
  const rect = new THREE.Line(rectG, MAT.kesik); rect.computeLineDistances(); scene.add(rect);
  const ghostG = new THREE.EdgesGeometry(new THREE.BoxGeometry(L, H, W)); ghostG.translate(0, H / 2, 0);
  const ghostM = new THREE.LineDashedMaterial({ color: '#141414', dashSize: 0.06, gapSize: 0.06, transparent: true, opacity: 0 });
  const ghost = new THREE.LineSegments(ghostG, ghostM); ghost.computeLineDistances(); scene.add(ghost);

  /* --- zemin --- */
  const cab = new THREE.Group(); scene.add(cab);
  const kaide = box(L, 0.12, W, MAT.kaide); kaide.geometry.translate(0, 0.06, 0); cab.add(kaide);
  const decks = [];
  for (let i = 0; i < 6; i++) {
    const m = box(L / 6 - 0.006, 0.05, W - 0.004, MAT.mese);
    const uv = m.geometry.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * 0.25 + i * 0.17);
    m.userData.bx = -L / 2 + (i + 0.5) * (L / 6); cab.add(m); decks.push(m);
  }
  const Y3 = YAZILAR[2];
  const FC = new THREE.Vector3(0.55, 0.178, 0.05);
  const fcover = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.0), new THREE.MeshBasicMaterial({ map: floorCoverTex(Y3), transparent: true, opacity: 0, toneMapped: false }));
  fcover.rotation.order = 'YXZ'; cab.add(fcover);

  /* --- profiller --- */
  const posts = [];
  [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([sx, sz]) => {
    const m = box(P, H, P, MAT.profil); m.geometry.translate(0, H / 2, 0);
    m.position.set(sx * (L / 2 - P / 2), 0, sz * (W / 2 - P / 2)); cab.add(m); posts.push(m);
  });
  const ring = (y) => {
    const g = new THREE.Group();
    [W / 2 - P / 2, -W / 2 + P / 2].forEach(z => { const m = box(L, P, P, MAT.profil); m.position.set(0, 0, z); g.add(m); });
    [L / 2 - P / 2, -L / 2 + P / 2].forEach(x => { const m = box(P, P, W - 2 * P, MAT.profil); m.position.set(x, 0, 0); g.add(m); });
    g.position.y = y; cab.add(g); return g;
  };
  const ringB = ring(BB - P / 2), ringT = ring(H - P / 2);

  /* --- cephe modülleri (12) --- */
  const faces = [
    { n: 4, len: L - 2 * P, c: [0, W / 2], ry: 0 },
    { n: 2, len: W - 2 * P, c: [L / 2, 0], ry: PI / 2 },
    { n: 4, len: L - 2 * P, c: [0, -W / 2], ry: PI },
    { n: 2, len: W - 2 * P, c: [-L / 2, 0], ry: -PI / 2 }
  ];
  const mods = [], mulls = [], rails = [];
  const PW = 0.96, PH = 1.2; // kapak 0,96 × 1,20 m
  let mi = 0;
  faces.forEach(f => {
    const w = f.len / f.n;
    for (let k = 0; k < f.n; k++, mi++) {
      const y = YAZILAR[mi], i = mi;
      const g = new THREE.Group(); g.rotation.y = f.ry;
      const lx = -f.len / 2 + (k + 0.5) * w;
      const nrm = new THREE.Vector3(Math.sin(f.ry), 0, Math.cos(f.ry));
      const tng = new THREE.Vector3(Math.cos(f.ry), 0, -Math.sin(f.ry));
      const base = new THREE.Vector3(f.c[0], 0, f.c[1]).addScaledVector(tng, lx);
      g.position.copy(base); cab.add(g);
      if (k > 0) { const m = box(P * 0.7, H - BB, P * 0.7, MAT.profil); m.geometry.translate(0, (H - BB) / 2, 0); m.position.set(-w / 2, BB, -P / 2); g.add(m); mulls.push(m); }
      [BB + 0.015, TB - 0.015].forEach(yy => { const m = box(w, 0.03, 0.045, MAT.profil); m.position.set(0, yy, -0.03); g.add(m); rails.push(m); });
      const bb = box(w + 0.002, BB - 0.005, 0.05, MAT.bant); bb.position.set(0, BB / 2, -0.02);
      const bt = box(w + 0.002, H - TB - 0.005, 0.05, MAT.bant); bt.position.set(0, (TB + H) / 2, -0.02);
      const bandG = new THREE.Group(); bandG.add(bb, bt); g.add(bandG);
      const gw = w - 0.07, gh = TB - BB - 0.03;
      const piv = new THREE.Group(); piv.position.set(0, (BB + TB) / 2, -0.03);
      const slot = new THREE.Group(); slot.add(piv); g.add(slot);
      const gm = glassMat();
      const isDoor = i === DOOR;
      let glass, panel = null, door = null;
      const poster = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), posterMat(posterTex(y)));
      poster.userData.mod = i;
      if (isDoor) {
        door = new THREE.Group(); door.position.x = -gw / 2; piv.add(door);
        glass = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, 0.012), gm); glass.position.x = gw / 2; glass.renderOrder = 3; door.add(glass);
        [[0.03, gh, 0.015, 0], [0.03, gh, gw - 0.015, 0], [gw, 0.03, gw / 2, gh / 2 - 0.015], [gw, 0.03, gw / 2, -gh / 2 + 0.015]].forEach(([ew, eh, x, yy]) => { const m = box(ew, eh, 0.03, MAT.profil); m.position.set(x, yy, 0); door.add(m); });
        const handle = box(0.5, 0.025, 0.04, MAT.profil); handle.position.set(gw / 2, 0.62 - (BB + TB) / 2, 0.04); door.add(handle);
        poster.position.set(gw / 2, PY - (BB + TB) / 2, -0.03); door.add(poster);
      } else {
        glass = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, 0.012), gm); glass.renderOrder = 3; piv.add(glass);
        const pm = [MAT.profil, MAT.profil, MAT.profil, MAT.profil, new THREE.MeshStandardMaterial({ map: panelTex(y), roughness: 0.7, metalness: 0.05 }), MAT.profil];
        panel = SH(new THREE.Mesh(new THREE.BoxGeometry(gw, gh, 0.03), pm));
        panel.rotation.y = PI; panel.visible = false; piv.add(panel);
        poster.position.set(0, PY, -0.16); g.add(poster);
      }
      // kapak dünya konumu (kamera hedefi + sıcak nokta): modül tabanı + yükseklik, cam düzleminin hemen arkası
      const pc = base.clone().addScaledVector(nrm, -0.06); pc.y = PY;
      const md = { i, y, g, slot, piv, glass, gm, panel, poster, door, bandG, base, nrm, w, isDoor, pc, az: f.ry / RAD,
        open: 0, flip: 0, pa: 1, hover: 0, focus: 0, dim: 0, dimT: 0, t: 0 };
      mods.push(md);
    }
  });

  /* --- çatı --- */
  const roof = new THREE.Group(); cab.add(roof);
  const roofM = box(L, 0.05, W, MAT.cati); roofM.position.y = 0.025; roof.add(roofM);
  [-1.2, 1.2].forEach(x => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.6), MAT.isik); m.rotation.x = PI / 2; m.position.set(x, -0.01, 0); roof.add(m); });

  /* --- içerideki pano --- */
  const BX = -L / 2 + 0.14;
  const board = new THREE.Group(); board.position.set(BX, 0, 0); board.rotation.y = PI / 2; board.visible = false; cab.add(board);
  const boardMats = [];
  const bm = (m) => { m.transparent = true; m.opacity = 0; boardMats.push(m); return m; };
  const boardBack = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 2.34), bm(new THREE.MeshStandardMaterial({ color: '#F5F2EC', roughness: 1 })));
  boardBack.position.y = 1.47; board.add(boardBack);
  { const c = cv(1024, 96), g = c.getContext('2d'); g.fillStyle = '#F5F2EC'; g.fillRect(0, 0, 1024, 96);
    g.fillStyle = '#141414'; g.font = `700 54px ${SANS}`; g.letterSpacing = '-2px'; g.fillText('Tüm yazılar', 0, 64);
    g.font = `400 20px ${MONO}`; g.letterSpacing = '2px'; g.fillStyle = '#65605A'; const t = '12 YAZI · ÜRÜN · REHBER · SAHA'; g.fillText(t, 1024 - g.measureText(t).width, 60);
    const hm = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 0.18), bm(new THREE.MeshBasicMaterial({ map: tex(c), toneMapped: false })));
    hm.position.set(0, 2.5, 0.002); board.add(hm); }
  const CBW = 0.44, CBH = 0.55;
  const bcovers = YAZILAR.map((y, j) => {
    const col = j % 4, row = Math.floor(j / 4);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(CBW, CBH), bm(new THREE.MeshBasicMaterial({ map: mods[j].poster.material.map, toneMapped: false })));
    m.position.set(-0.75 + col * 0.5, 2.03 - row * 0.64, 0.004); board.add(m);
    m.userData.d = 0; return m;
  });
  scene.updateMatrixWorld(true);
  const coverWorld = j => bcovers[j].getWorldPosition(new THREE.Vector3());

  /* --- kamera --- */
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 160);
  const target = new THREE.Vector3(), cpos = new THREE.Vector3(), tmpV = new THREE.Vector3(), tmpW = new THREE.Vector3();
  let vw = 1, vh = 1;
  const HH = () => (innerWidth < 860 ? 56 : 64);
  const gpx = () => cl(innerWidth * 0.034, 16, 48);
  /* ekranda konunun yeri: fx, fy (merkez), fh, fw (kaplama oranı) */
  function frame(kind) {
    if (vw < 860) {
      const top = HH() + 44, bot = vh * (kind === 'ins' ? 0.66 : 0.52);
      const avail = Math.max(120, vh - bot - top);
      return { fx: 0.5, fy: (top + vh - bot) / 2 / vh, fh: avail / vh * 0.96, fw: kind === 'over' ? 0.94 : 0.9 };
    }
    const G = gpx();
    const cardW = kind === 'intro' ? Math.min(640, vw * 0.46) : kind === 'over' ? Math.min(440, vw * 0.32) : Math.min(520, vw * 0.36);
    const cardR = G + cardW + 28;
    const railL = kind === 'ins' ? vw - 28 : vw - (vw >= 1280 ? 250 : 130);
    const top = kind === 'ins' ? HH() + 14 : HH() + 70, bot = kind === 'ins' ? 94 : 104;
    return { fx: (cardR + railL) / 2 / vw, fy: (top + vh - bot) / 2 / vh, fh: (vh - top - bot) / vh * (kind === 'ins' ? 1 : kind === 'post' ? 0.9 : 0.9), fw: (railL - cardR) / vw * (kind === 'over' || kind === 'intro' ? 0.84 : 0.94) };
  }
  const fitR = (h, w, fr, fov) => { const t = Math.tan(fov * RAD / 2), asp = vw / vh; return Math.max(h / (fr.fh * 2 * t), w / (fr.fw * 2 * t * asp)); };
  const fitFov = (h, w, fr, r) => { const asp = vw / vh; const t = Math.max(h / (fr.fh * 2 * r), w / (fr.fw * 2 * r * asp)); return cl(2 * Math.atan(t) / RAD, 34, 86); };
  const V = (t, az, pol, r, fov, fr) => ({ t: [t.x ?? t[0], t.y ?? t[1], t.z ?? t[2]], az, pol, r, fov, fx: fr.fx, fy: fr.fy });
  function viewFor() {
    const st = STOPS[S.stop], m = S.mode, ins = m === 'inspect';
    switch (st.k) {
      case 'genel': { const fr = frame('intro'); return V([0, 0.5, 0], -32, 57, fitR(4.4, 6.6, fr, 30), 30, fr); }
      case 'zemin': { const fr = frame(ins ? 'ins' : 'post'); return V(FC, -4, ins ? 26 : 36, fitR(ins ? 0.95 : 0.9, 1.75, fr, 30), 30, fr); }
      case 'profil': { const fr = frame(ins ? 'ins' : 'post'); return ins ? V([L / 2, 2.3, W / 2], 42, 84, fitR(1.5, 1.4, fr, 30), 30, fr) : V([L / 2 + 0.2, 1.7, W / 2 + 0.2], 40, 82, fitR(2.5, 1.5, fr, 30), 30, fr); }
      case 'camlar': { const fr = frame('over'); return V([0, 1.35, 0], 26, 74, fitR(3.9, 5.8, fr, 30), 30, fr); }
      case 'cam': {
        const md = mods[st.m], fl = S.flip.has(st.m), fr = frame(ins ? 'ins' : 'post');
        const pc = md.pc.clone(); if (fl) pc.y = (BB + TB) / 2;
        return V(pc, md.az, 86, fl ? fitR(2.55, 1.15, fr, 30) : fitR(PH, PW, fr, 30), 30, fr);
      }
      case 'bant': { const fr = frame('post'); return V([-0.2, 1.15, 0], -30, 79, fitR(3.6, 5.8, fr, 30), 30, fr); }
      case 'kapi': {
        if (m === 'inside') {
          const fr = frame('over'), r = 3.6;
          return V([BX + 0.01, 1.48, 0], 81, 89, r, fitFov(2.5, 2.3, fr, r), fr);
        }
        if (m === 'board') {
          const fr = frame('post'), c = coverWorld(S.board);
          let r = fitR(CBH, CBW, fr, 36), fov = 36;
          if (r > 3.6) { r = 3.6; fov = fitFov(CBH, CBW, fr, r); }
          return V(c, 90, 89, r, fov, fr);
        }
        const fr = frame('over'), md = mods[DOOR];
        return V([L / 2, 1.45, md.base.z], 78, 85, fitR(3.4, 2.2, fr, 30), 30, fr);
      }
      case 'aksam': { const fr = frame('over'); return V([0, 1.35, 0], 36, 70, fitR(3.9, 5.8, fr, 30), 30, fr); }
    }
  }
  const C = { tx: 0, ty: 0.5, tz: 0, az: -32, pol: 57, r: 14, fov: 30, fx: 0.6, fy: 0.5 };
  const drag = { az: 0, pol: 0 }, ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  let camTw = null;
  function camSet(v) { Object.assign(C, { tx: v.t[0], ty: v.t[1], tz: v.t[2], az: v.az, pol: v.pol, r: v.r, fov: v.fov, fx: v.fx, fy: v.fy }); }
  function camTo(v, dur, o = {}) {
    return new Promise(res => {
      C.az += drag.az; C.pol += drag.pol; drag.az = 0; drag.pol = 0;
      const f = { ...C };
      const dAz = ((v.az - f.az) % 360 + 540) % 360 - 180;
      const dist = Math.hypot(v.t[0] - f.tx, v.t[1] - f.ty, v.t[2] - f.tz);
      const bump = o.noBump ? 0 : Math.min(7, dist * 0.55 + Math.abs(dAz) / 180 * 5) * cl((10 - Math.max(f.r, v.r)) / 5);
      if (camTw) camTw.kill();
      const k = { v: 0 };
      camTw = gsap.to(k, { v: 1, duration: dur, ease: o.ease || 'power2.inOut', onUpdate() {
        const t = k.v, b = Math.sin(PI * t) * bump;
        C.tx = lerp(f.tx, v.t[0], t); C.ty = lerp(f.ty, v.t[1], t); C.tz = lerp(f.tz, v.t[2], t);
        C.az = f.az + dAz * t; C.pol = lerp(f.pol, v.pol, t) - b * 1.6; C.r = lerp(f.r, v.r, t) + b;
        C.fov = lerp(f.fov, v.fov, t); C.fx = lerp(f.fx, v.fx, t); C.fy = lerp(f.fy, v.fy, t);
      }, onComplete: res });
    });
  }
  const closeUp = () => { const k = STOPS[S.stop].k; return S.mode !== 'stop' || ['zemin', 'profil', 'cam'].includes(k); };
  const freeOrbit = () => S.mode === 'stop' && ['genel', 'camlar', 'bant', 'aksam'].includes(STOPS[S.stop].k);
  function placeCam(dt) {
    const k = 1 - Math.pow(0.03, dt);
    ptr.sx = lerp(ptr.sx, ptr.x, k); ptr.sy = lerp(ptr.sy, ptr.y, k);
    const la = closeUp() ? 3 : 1.2;
    const az = (C.az + drag.az - ptr.sx * la) * RAD;
    const pol = cl(C.pol + drag.pol + ptr.sy * la * 0.6, 3, 92) * RAD;
    target.set(C.tx, C.ty, C.tz);
    cpos.set(Math.sin(az) * Math.sin(pol), Math.cos(pol), Math.cos(az) * Math.sin(pol)).multiplyScalar(C.r).add(target);
    camera.position.copy(cpos); camera.lookAt(target);
    camera.fov = C.fov;
    camera.setViewOffset(vw, vh, -(C.fx - 0.5) * vw, (0.5 - C.fy) * vh, vw, vh);
  }

  /* --- canlı değerler --- */
  const B = { v: 0 }, DIM = { a: 0, b: 0 };
  let nightV = 0, boardA = 0, painted = false, hoverMod = -1;
  const PAINT = { flow: null };

  function apply(dt) {
    const b = B.v, a0 = DIM.a, a2 = DIM.b;
    // ölçüler
    d480.lineG.scale.x = Math.max(0.001, eo(cl(a0 * 1.3))); d240.lineG.scale.x = Math.max(0.001, eo(cl(a0 * 1.3 - 0.3)));
    d295.lineG.scale.x = Math.max(0.001, eo(a2));
    MAT.hat.opacity = Math.max(a0, a2) * 0.85; MAT.kesik.opacity = a0 * 0.6;
    ghostM.opacity = a0 * 0.3; ghost.visible = a0 > 0.01; rect.visible = a0 > 0.01;
    d480.el.style.opacity = cl(a0 * 2 - 1); d240.el.style.opacity = cl(a0 * 2 - 1); d295.el.style.opacity = cl(a2 * 2 - 0.6); pLblEl.style.opacity = cl(a2 * 2 - 1);
    d480.g.visible = d240.g.visible = a0 > 0.01; d295.g.visible = a2 > 0.01; pLbl.visible = a2 > 0.01;
    // zemin
    const kt = eo(seg(b, 0, 0.3)); kaide.scale.y = Math.max(0.001, kt); kaide.visible = kt > 0.001;
    contact.material.opacity = kt * 0.8;
    decks.forEach((m, i) => {
      const t = eo(seg(b, 0.12 + i * 0.07, 0.5 + i * 0.07));
      m.visible = t > 0.001; m.position.set(m.userData.bx, 0.145 + (1 - t) * 0.5, (1 - t) * -2.2); m.rotation.x = (1 - t) * -0.25;
    });
    const ct = seg(b, 0.6, 0.95);
    fcover.visible = ct > 0.001; fcover.material.opacity = Math.min(1, ct * 2);
    fcover.position.set(FC.x, FC.y + (1 - eo(ct)) * 1.2, FC.z);
    fcover.rotation.set(-PI / 2, (1 - ct) * 0.4, 0);
    // profiller
    posts.forEach((m, i) => { const t = eo(seg(b, 1.0 + i * 0.07, 1.45 + i * 0.07)); m.scale.y = Math.max(0.001, t); m.visible = t > 0.001; });
    const rb = eo(seg(b, 1.05, 1.4)); ringB.scale.set(Math.max(0.001, rb), 1, Math.max(0.001, rb)); ringB.visible = rb > 0.001;
    const mt = eo(seg(b, 1.25, 1.65)); mulls.forEach(m => { m.scale.y = Math.max(0.001, mt); m.visible = mt > 0.001; });
    rails.forEach(m => { m.scale.x = Math.max(0.001, mt); m.visible = mt > 0.001; });
    const rt = eo(seg(b, 1.5, 1.95)); ringT.position.y = H - P / 2 + (1 - rt) * 1.4; ringT.visible = rt > 0.001;
    // modüller
    const kh = 1 - Math.pow(0.002, dt);
    mods.forEach(md => {
      const i = md.i;
      const t = eo(seg(b, 2.05 + i * 0.05, 2.38 + i * 0.05)); md.t = t;
      const tb = eo(seg(b, 2.0 + i * 0.05, 2.28 + i * 0.05));
      md.bandG.visible = tb > 0.001; md.bandG.position.y = (1 - tb) * 0.6; md.bandG.scale.y = Math.max(0.001, tb);
      md.slot.visible = t > 0.001;
      md.slot.position.set(0, (1 - t) * 0.55, (1 - t) * 0.9); md.slot.rotation.y = (1 - t) * 0.6;
      md.hover = lerp(md.hover, hoverMod === i ? 1 : 0, kh);
      md.dim = lerp(md.dim, md.dimT, kh);
      md.gm.opacity = (0.16 + md.dim * 0.5) * t * (1 - md.focus * 0.88);
      md.gm.color.setRGB(lerp(0.66, 0.42, md.dim), lerp(0.79, 0.45, md.dim), lerp(0.74, 0.44, md.dim));
      if (md.isDoor) md.door.rotation.y = -md.open * 1.6;
      else { md.piv.rotation.y = md.flip; md.glass.visible = md.flip < PI / 2; md.panel.visible = md.flip >= PI / 2; }
      const tp = seg(b, 2.15 + i * 0.05, 2.45 + i * 0.05);
      const pm = md.poster.material;
      md.poster.visible = tp > 0.001 && md.pa > 0.01;
      pm.opacity = Math.min(1, tp * 2.2) * md.pa;
      const pcv = lerp(0.93, 1.0, Math.max(nightV, md.focus)) * (1 - md.dim * 0.7) * (1 + md.hover * 0.06);
      pm.color.setRGB(pcv, pcv, pcv);
      if (!md.isDoor) md.poster.position.set(0, PY + (1 - back(tp)) * 1.1, lerp(-0.16, -0.07, md.focus) + md.hover * 0.04);
    });
    // bant boyası
    bandU.uFlow.value = PAINT.flow ?? (painted ? 4 : -4);
    // çatı
    const rf = eo(seg(b, 2.55, 3.0)); roof.visible = rf > 0.001; roof.position.y = H + (1 - rf) * 2.4;
    // gece
    nightV = lerp(nightV, isNight() ? 1 : 0, 1 - Math.pow(0.05, dt));
    const n = nightV;
    scene.background.copy(BG_D).lerp(BG_N, n); scene.fog.color.copy(scene.background);
    MAT.studio.color.set('#E2E0DB').lerp(STUDIO_N, n);
    scene.environmentIntensity = lerp(0.9, 0.16, n);
    hemi.intensity = lerp(0.45, 0.03, n); sun.intensity = lerp(1.7, 0.06, n);
    const inside = S.mode === 'inside' || S.mode === 'board';
    inL.forEach(l => { l.intensity = Math.max(n * 16, inside ? 6 : 0) * rf; });
    MAT.isik.emissiveIntensity = Math.max(n * 2.4, inside ? 1 : 0);
    bandU.uGlow.value = n * 0.22;
    glow.material.opacity = n * 0.7 * rf;
    // pano
    boardA = lerp(boardA, inside ? 1 : 0, 1 - Math.pow(0.004, dt));
    board.visible = boardA > 0.01; boardMats.forEach(m => { m.opacity = boardA; });
    bcovers.forEach((m, j) => { m.userData.d = lerp(m.userData.d, catOk(j) ? 0 : 1, kh); const c = 1 - m.userData.d * 0.7; m.material.color.setRGB(c, c, c); });
  }

  /* --- sıcak noktalar --- */
  hsL.innerHTML = '';
  const hsB = YAZILAR.map((y, i) => {
    const b = d.createElement('button'); b.type = 'button'; b.className = 'hs';
    b.setAttribute('aria-label', `Cam ${pad(y.no)} · ${KAT[y.kat]}: ${y.baslik}`);
    b.innerHTML = `${pad(y.no)}<span class="hs-l" aria-hidden="true"><span class="mono">Cam ${pad(y.no)} · ${KAT[y.kat]}</span>${y.baslik}</span>`;
    b.addEventListener('click', () => goStop(i + 4));
    b.addEventListener('pointerenter', () => { hoverMod = i; }); b.addEventListener('pointerleave', () => { hoverMod = -1; });
    b.addEventListener('focus', () => { hoverMod = i; }); b.addEventListener('blur', () => { hoverMod = -1; });
    hsL.appendChild(b); return b;
  });
  const bhB = YAZILAR.map((y, j) => {
    const b = d.createElement('button'); b.type = 'button'; b.className = 'bh';
    b.setAttribute('aria-label', `Panoda ${pad(y.no)}: ${y.baslik}`);
    b.innerHTML = `<span class="n" aria-hidden="true">${pad(y.no)}</span><span class="t" aria-hidden="true">${y.baslik}</span>`;
    b.addEventListener('click', () => boardFocus(j));
    hsL.appendChild(b); return b;
  });
  const proj = (v) => { tmpV.copy(v).project(camera); return [(tmpV.x * 0.5 + 0.5) * vw, (-tmpV.y * 0.5 + 0.5) * vh, tmpV.z]; };
  function updHot() {
    const st = STOPS[S.stop];
    const showG = S.mode === 'stop' && (st.k === 'camlar' || st.k === 'aksam') && !S.busy;
    mods.forEach((md, i) => {
      const b = hsB[i];
      if (!showG || !catOk(i) || md.t < 0.95) { if (b.classList.contains('on')) { b.classList.remove('on'); b.tabIndex = -1; } return; }
      tmpW.copy(camera.position).sub(md.pc).normalize();
      const a = cl((md.nrm.dot(tmpW) - 0.04) / 0.26);
      const [x, y] = proj(md.pc);
      b.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      b.style.setProperty('--a', a.toFixed(2));
      b.classList.add('on'); b.classList.toggle('far', a < 0.5); b.classList.toggle('lft', x > vw * 0.66);
      b.tabIndex = a < 0.5 ? -1 : 0;
    });
    const showB = S.mode === 'inside' && !S.busy;
    bcovers.forEach((m, j) => {
      const b = bhB[j];
      if (!showB) { if (b.classList.contains('on')) { b.classList.remove('on'); b.tabIndex = -1; } return; }
      const c = coverWorld(j);
      const [x0, y0] = proj(tmpW.set(c.x, c.y + CBH / 2, c.z + CBW / 2));
      const [x1, y1] = proj(tmpW.set(c.x, c.y - CBH / 2, c.z - CBW / 2));
      b.style.transform = `translate3d(${Math.min(x0, x1).toFixed(1)}px,${Math.min(y0, y1).toFixed(1)}px,0)`;
      b.style.width = Math.abs(x1 - x0).toFixed(1) + 'px'; b.style.height = Math.abs(y1 - y0).toFixed(1) + 'px';
      b.classList.add('on'); b.classList.toggle('dim', !catOk(j)); b.tabIndex = 0;
    });
  }

  /* --- seçme (raycast: yalnız büyük yüzeyler) --- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(x, y) {
    const st = STOPS[S.stop];
    let list = [];
    if (S.mode === 'stop') {
      if (st.k === 'cam') list = [{ o: mods[st.m].poster, r: 'inspect' }];
      else if (st.k === 'zemin') list = [{ o: fcover, r: 'inspect' }];
      else if (st.k === 'kapi') list = [{ o: mods[DOOR].glass, r: 'enter' }, { o: mods[DOOR].poster, r: 'enter' }];
      else if (st.k === 'camlar' || st.k === 'aksam') list = mods.filter(m => catOk(m.i) && m.t > 0.95).map(m => ({ o: m.poster, r: 'cam', i: m.i }));
    }
    if (!list.length) return null;
    ndc.set((x / vw) * 2 - 1, -(y / vh) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const objs = list.map(l => l.o).filter(o => o.visible);
    const h = ray.intersectObjects(objs, false)[0];
    if (!h) return null;
    const l = list.find(q => q.o === h.object);
    if (l.r === 'cam') { if (mods[l.i].nrm.dot(tmpW.copy(camera.position).sub(mods[l.i].pc).normalize()) < 0.2) return null; }
    return l;
  }
  let down = null, hoverQ = false, lastMove = null;
  host.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    down = { x: e.clientX, y: e.clientY, type: e.pointerType, mode: null, az: drag.az, pol: drag.pol };
  });
  host.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { ptr.x = (e.clientX / vw) * 2 - 1; ptr.y = (e.clientY / vh) * 2 - 1; }
    lastMove = e;
    if (down) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!down.mode && Math.hypot(dx, dy) > 8) {
        down.mode = down.type !== 'mouse' && Math.abs(dy) > Math.abs(dx) ? 'swipe' : 'drag';
        if (down.mode === 'drag') host.classList.add('drag');
        try { host.setPointerCapture(e.pointerId); } catch (er) {}
      }
      if (down.mode === 'drag' && !S.busy) {
        const free = freeOrbit();
        let az = down.az - dx * (free ? 0.3 : 0.08), pol = down.pol - dy * 0.1;
        if (!free) az = cl(az, -15, 15);
        drag.az = az; drag.pol = cl(pol, free ? -22 : -8, free ? 12 : 8);
      }
      return;
    }
    if (fine && !hoverQ) { hoverQ = true; requestAnimationFrame(() => { hoverQ = false; if (!lastMove || down) return; host.classList.toggle('pick', !S.busy && !!pick(lastMove.clientX, lastMove.clientY)); }); }
  }, { passive: true });
  host.addEventListener('pointerleave', () => { ptr.x = 0; ptr.y = 0; host.classList.remove('pick'); });
  const up = (e, cancel) => {
    if (!down) return;
    const dn = down; down = null; host.classList.remove('drag');
    if (cancel) return;
    if (dn.mode === 'swipe') { const dy = e.clientY - dn.y; if (Math.abs(dy) > 50) step(dy < 0 ? 1 : -1); return; }
    if (dn.mode) return;
    if (S.busy) return;
    const h = pick(e.clientX, e.clientY);
    if (h) { if (h.r === 'inspect') setInspect(true); else if (h.r === 'cam') goStop(h.i + 4); else if (h.r === 'enter') enterInside(); return; }
    if (S.mode === 'inspect' || S.mode === 'board') back();
  };
  host.addEventListener('pointerup', e => up(e));
  host.addEventListener('pointercancel', e => up(e, true));

  /* --- boyut + döngü --- */
  const size = () => {
    vw = stage.clientWidth; vh = stage.clientHeight; if (!vw || !vh) return;
    renderer.setSize(vw, vh, false); css2.setSize(vw, vh);
    camera.aspect = vw / vh; camera.updateProjectionMatrix();
    if (!S.busy && E === eng) camSet(viewFor());
  };
  let raf = 0, last = now();
  function frameLoop(t) {
    raf = requestAnimationFrame(frameLoop);
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    apply(dt); placeCam(dt);
    renderer.render(scene, camera); css2.render(scene, camera);
    updHot();
  }
  const startLoop = () => { if (!raf && !d.hidden) { last = now(); raf = requestAnimationFrame(frameLoop); } };
  const stopLoop = () => { cancelAnimationFrame(raf); raf = 0; };
  d.addEventListener('visibilitychange', () => { d.hidden ? stopLoop() : startLoop(); });

  /* --- durak durumu --- */
  const stopTargets = (s) => ({ b: Math.min(s, 3), a: s === 0 ? 1 : 0, d2: STOPS[s].k === 'profil' ? 1 : 0 });
  function filterNow() { mods.forEach(md => { md.dimT = catOk(md.i) ? 0 : 1; }); }
  function paintSweep(i, dur = 1.8, delay = 0) {
    bandU.uFrom.value.copy(painted ? bandU.uTo.value : new THREE.Color('#161616'));
    bandU.uTo.value.set(SW[i][1]);
    painted = true;
    const o = { v: -3.4 }; PAINT.flow = -3.4;
    gsap.to(o, { v: 3.4, duration: dur, delay, ease: 'power2.inOut', onUpdate: () => { PAINT.flow = o.v; }, onComplete: () => { PAINT.flow = null; bandU.uFrom.value.copy(bandU.uTo.value); } });
  }

  const eng = {
    gl: true,
    jump(s) {
      const tg = stopTargets(s);
      B.v = tg.b; DIM.a = tg.a; DIM.b = tg.d2;
      mods.forEach(md => { md.focus = STOPS[s].m === md.i ? 1 : 0; });
      if (s >= 16 && !painted) { painted = true; bandU.uTo.value.set(SW[S.paint][1]); }
      nightV = isNight() ? 1 : 0;
      filterNow(); camSet(viewFor());
    },
    async go(s, from) {
      const tg = stopTargets(s), st = STOPS[s];
      const dur = (s === 3 && from < 3) ? 2.3 : Math.abs(s - from) > 4 ? 1.8 : 1.6;
      gsap.to(B, { v: tg.b, duration: dur * 0.92, ease: 'power1.inOut' });
      gsap.to(DIM, { a: tg.a, b: tg.d2, duration: dur * 0.6, delay: (tg.a || tg.d2) ? dur * 0.4 : 0, ease: 'power2.inOut' });
      mods.forEach(md => {
        gsap.to(md, { focus: st.m === md.i ? 1 : 0, duration: dur, ease: 'power2.inOut' });
        if (md.flip > 0.01 && st.m !== md.i) { S.flip.delete(md.i); gsap.to(md, { flip: 0, duration: dur * 0.7, ease: 'power2.inOut' }); gsap.to(md, { pa: 1, duration: 0.4, delay: dur * 0.7 }); }
      });
      if (st.k === 'bant') paintSweep(S.paint, 2.0, dur * 0.55);
      await camTo(viewFor(), dur);
    },
    async inspect() { await camTo(viewFor(), 1.4, { noBump: true }); },
    async flip(i, fast) {
      const md = mods[i], toPanel = S.flip.has(i);
      if (toPanel) {
        camTo(viewFor(), 1.6, { noBump: true });
        await tw(md, { pa: 0, duration: 0.35, ease: 'power1.in' });
        await tw(md, { flip: PI, duration: 1.3, ease: 'power2.inOut' });
      } else {
        if (!fast) camTo(viewFor(), 1.6, { noBump: true });
        await tw(md, { flip: 0, duration: fast ? 0.6 : 1.3, ease: 'power2.inOut' });
        await tw(md, { pa: 1, duration: 0.35 });
      }
    },
    async enter() {
      const md = mods[DOOR];
      gsap.to(md, { focus: 0, duration: 0.6 });
      await tw(md, { open: 1, duration: 1.1, ease: 'power2.inOut' });
      await camTo(viewFor(), 2.2, { noBump: true, ease: 'power2.inOut' });
    },
    async exit() {
      await camTo(viewFor(), 1.8, { noBump: true });
      await tw(mods[DOOR], { open: 0, duration: 0.9, ease: 'power2.inOut' });
    },
    async board() { await camTo(viewFor(), 1.4, { noBump: true }); },
    paint(i) { if (STOPS[S.stop].k === 'bant' || painted) paintSweep(i, 1.6); },
    night() {},
    filter() { filterNow(); }
  };

  new ResizeObserver(size).observe(stage); size();
  renderer.compile(scene, camera);
  startLoop();
  return eng;
}

/* =========================================================
   Açılış
   ========================================================= */
(async function init() {
  const m = /durak-(\d+)/.exec(location.hash);
  S.stop = m ? cl(+m[1], 0, LAST) : 0;
  setFilter('all');
  renderCard();
  syncUI();
  let eng = T;
  if (root.classList.contains('gl3d') && ANIM) {
    try { eng = await kurGL(); }
    catch (err) { console.warn('3D kurulamadı; statik görünüm kullanılıyor.', err); root.classList.remove('gl3d'); eng = T; }
  } else root.classList.remove('gl3d');
  E = eng;
  E.jump(S.stop);
  renderCard(); syncUI();
  stage.classList.add('ready');
  S.busy = false;
})();

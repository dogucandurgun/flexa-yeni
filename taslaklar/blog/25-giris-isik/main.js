/* Konsept 21 — Kabin, akan (20'nin varyantı): camlar arasında kamera kaydırmaya doğrudan bağlı; bırakınca en yakın
   cama yumuşakça oturur. Hareketler arasında bekleme yok; hızlı kaydırma birkaç camı akarak geçer.
   (19'dan kalan açıklama:) Konsept 19 — Kabin, sade.
   Duraklar: 0 açılış · 1–12 camlar (her cam bir yazı) · 13 son (akşam).
   Tekerlek / ok / kaydırma = tek durak; geçiş bitene kadar kilit + kısa soğuma; atalet yutulur. */
import { YAZILAR, KAT, pad } from './yazilar.js';
/* açılış türü: kur (parça parça) · giydirme · isik · suzulus · paket · giysuz (giydirme + süzülüş) */
const INTRO = document.documentElement.dataset.intro || 'kur';

const d = document, root = d.documentElement;
const $ = (s, c = d) => c.querySelector(s);
const $$ = (s, c = d) => [...c.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const now = () => performance.now();
const isMob = () => innerWidth < 860;

const N = YAZILAR.length, END = N + 1;
/* hafif geçiş (kullanıcı: "ağır hissettiriyor"): kısa süre, hızlı başlayıp yumuşak oturan eğri, yarıda yeni komut kabul */
const DUR = 0.6, DUR_UZAK = 0.95;
const ease = t => 1 - Math.pow(1 - t, 3.4); /* ease-out: tepki anında, yavaşlayarak oturur */
const easeIO = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; /* yalnız açılış kurulumu */
const S = { stop: 0, busy: true, cool: 0 };
let E = null;
let assembledUI = false; /* açılış kurulumu bitene kadar gezinme kapalı */

const stage = $('#stage'), card = $('#card'), intro = $('#intro'), endEl = $('#end');
const pn = $('.pn'), pp = $('.pp i'), [bPrev, bNext] = $$('.pb');
const list = $('#liste'), ls = $('#ls');

/* ---------- Hash ---------- */
const hashStop = () => {
  const m = /cam-(\d+)/.exec(location.hash);
  if (m) return cl(+m[1], 1, N);
  return 0;
};
const stopHash = s => s >= 1 && s <= N ? '#cam-' + pad(s) : ' ';

/* ---------- Arayüz ---------- */
let cardT = 0;
function showCard(s, delay) {
  clearTimeout(cardT);
  const acik = card.classList.contains('on');
  if (s < 1 || s > N) { card.classList.remove('on', 'swap'); return; }
  const y = YAZILAR[s - 1];
  if (acik && !RM) { /* yazıdan yazıya: kart yerinde kalır, yalnız içerik hızlıca değişir */
    card.classList.add('swap');
    cardT = setTimeout(() => { fill(); requestAnimationFrame(() => card.classList.remove('swap')); }, 140);
    return;
  }
  card.classList.remove('on');
  function fill() {
    card.innerHTML = `<h2 class="c-t">${y.baslik.replace(/(\S+-\S+)/g, '<span class="nw">$1</span>')}</h2><p class="c-x">${y.ozet}</p><a class="btn btn-d" href="yazi.html?id=${y.no}">Oku</a>`;
    card.setAttribute('aria-label', y.baslik);
  }
  const put = () => { fill(); requestAnimationFrame(() => card.classList.add('on')); };
  if (RM || delay === 0) put(); else cardT = setTimeout(put, Math.max(120, delay * 1000));
}
let endT = 0;
function syncUI(s, delay = 0) {
  intro.classList.toggle('on', s === 0);
  clearTimeout(endT);
  if (s === END) endT = setTimeout(() => endEl.classList.add('on'), RM ? 0 : delay * 1000); else endEl.classList.remove('on');
  pn.textContent = s === 0 ? '12 yazı' : `${Math.min(s, N)} / ${N}`;
  pp.style.transform = `scaleX(${s / END})`;
  bPrev.disabled = s === 0; bNext.disabled = s === END;
  $$('button', ls).forEach((b, i) => { if (i + 1 === s) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  d.body.classList.toggle('dusk', s === END);
  stage.classList.toggle('close', s >= 1 && s <= N);
  try { history.replaceState(null, '', stopHash(s) === ' ' ? location.pathname + location.search : stopHash(s)); } catch (e) {}
}

/* ---------- Sayfa listesi (Newsroom kartları) ---------- */
const yzOne = $('#yz-one'), yzGrid = $('#yz-grid');
const meta = y => `${y.tarih} · ${y.dk} dk okuma${y.ornek ? ' · Örnek' : ''}`;
if (yzOne && YAZILAR[0]) {
  const y = YAZILAR[0];
  yzOne.innerHTML = `<a class="yk one" href="yazi.html?id=${y.no}"><span class="yk-g"><img src="../ortak/img/${y.img}" alt="${y.alt}" loading="lazy" decoding="async"></span><span class="yk-m"><span class="yk-t">${y.baslik}</span><span class="yk-o">${y.ozet}</span><span class="yk-a">${meta(y)}</span><span class="yk-r">Yazıyı oku →</span></span></a>`;
}
if (yzGrid) yzGrid.innerHTML = YAZILAR.slice(1).map(y => `<li><a class="yk" href="yazi.html?id=${y.no}"><span class="yk-g"><img src="../ortak/img/${y.img}" alt="${y.alt}" loading="lazy" decoding="async"></span><span class="yk-m"><span class="yk-t">${y.baslik}</span><span class="yk-a">${meta(y)}</span></span></a></li>`).join('');

/* ---------- Liste (eski katman; kullanılmıyor) ---------- */
ls.innerHTML = YAZILAR.map((y, i) => `<li><button type="button" data-go="${i + 1}"><span class="t">${y.baslik}</span></button></li>`).join('');
let opener = null;
/* "Tüm yazılar": kabinin altındaki sayfa listesine iner (21: akşam durağı yok; son camdan sonra sayfa aşağı kayar) */
const yzEl = $('#yazilar');
function toList() {
  clearTimeout(snapT); AK.p = null;
  if (yzEl) yzEl.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
}
function openList() { toList(); }
function eskiListe() {
  opener = d.activeElement; list.hidden = false;
  requestAnimationFrame(() => list.classList.add('on'));
  const cur = $('[aria-current]', ls);
  setTimeout(() => (cur || $('.ls-x')).focus({ preventScroll: true }), 30);
}
function closeList(then) {
  list.classList.remove('on');
  setTimeout(() => {
    list.hidden = true;
    if (then) then(); else if (opener && opener.isConnected) opener.focus({ preventScroll: true });
  }, RM ? 0 : 300);
}
list.addEventListener('keydown', e => {
  if (e.key !== 'Tab') return;
  const f = $$('button', list);
  if (e.shiftKey && d.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && d.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
});

/* ---------- Denetleyici ---------- */
let goTok = 0;
async function goStop(t) {
  if (t == null || t < 0 || t > END || t === S.stop || !assembledUI) return;
  S.busy = true; S.cool = now() + 200; /* yarıda yeni komut: kamera yeni hedefe yumuşakça döner */
  const from = S.stop; S.stop = t;
  const dur = RM ? 0 : (Math.abs(t - from) > 2 ? DUR_UZAK : DUR);
  syncUI(t, dur * 0.5);
  showCard(t, dur * 0.35);
  const tok = ++goTok;
  await E.go(t, from, dur);
  if (tok === goTok) S.busy = false;
}
/* ---------- Akış: camlar arasında sürekli konum ---------- */
const AK = { p: null }; let snapT = 0;
function akabilir() { return assembledUI && list.hidden && E && E.scrub && !S.busy && S.stop >= 1 && S.stop <= N; }
function scrubBy(dp) {
  if (AK.p == null && !akabilir()) return false;
  if (AK.p == null) AK.p = S.stop;
  const p = AK.p + dp;
  if (p < 0.6) { AK.p = null; clearTimeout(snapT); goStop(0); return true; }      /* baştan taşınca genel görünüm */
  if (p > N + 0.4) { AK.p = null; clearTimeout(snapT); snap(0); toList(); return true; } /* sondan taşınca sayfa aşağı kayar */
  AK.p = p;
  const pc = cl(p, 1, N);
  goTok++; E.scrub(pc);
  const yakin = Math.round(pc);
  if (yakin !== S.stop) { S.stop = yakin; syncUI(yakin); showCard(yakin, 0.08); }
  clearTimeout(snapT); snapT = setTimeout(() => snap(0), 130);
  return true;
}
function snap(bias) {
  clearTimeout(snapT);
  if (AK.p == null) return;
  const hedef = Math.round(cl(AK.p + bias, 1, N)); AK.p = null;
  if (hedef !== S.stop) { S.stop = hedef; syncUI(hedef); showCard(hedef, 0.08); }
  goTok++; E.go(hedef, hedef, RM ? 0 : 0.42);
}

function step(dir) {
  if (now() < S.cool || !list.hidden || !assembledUI) return;
  if (dir > 0 && S.stop >= N) { toList(); return; }
  goStop(S.stop + dir);
}

d.addEventListener('click', e => {
  const g = e.target.closest('[data-go]');
  if (g) { const k = +g.dataset.go; closeList(() => goStop(k)); return; }
  const t = e.target.closest('[data-act]');
  if (!t) return;
  const a = t.dataset.act;
  if (a === 'list') { e.preventDefault(); openList(); }
  else if (a === 'list-close') closeList();
  else if (a === 'next') step(1);
  else if (a === 'prev') step(-1);
});

/* tekerlek / izleme dörtgeni: her hareket (gesture) tek adım. Hareketin deltaları toplanır, baskın eksende
   eşik aşılınca bir kez adım atılır; 180 ms sessizlik = hareket bitti (atalet aynı hareketin parçası sayılır). */
let wMin = 0, wPrev = 0, wAdim = 0, wLast = 0, wSum = 0, wSumX = 0, wUsed = false;
let ustaDonus = 0;
addEventListener('scroll', () => { if (scrollY <= 2 && !ustaDonus) ustaDonus = now(); if (scrollY > 2) ustaDonus = 0; }, { passive: true });
stage.addEventListener('wheel', e => {
  if (scrollY > 2) return; /* liste görünürken sayfa normal kayar */
  e.preventDefault();
  if (ustaDonus && now() - ustaDonus < 450) return; /* listeden yukarı dönerken kalan atalet kabini oynatmasın */
  const t = now();
  const kk = e.deltaMode === 1 ? 16 : 1;
  const dx0 = e.deltaX * kk, dy0 = e.deltaY * kk, a = Math.max(Math.abs(dx0), Math.abs(dy0));
  /* her hareket = bir cam; kamera tek hamlede sonraki camın ortasına gider (ara durak, sonradan ortalama yok).
     Yeni hareket ataletin içinde de yakalanır: sönmekte olan delta birden büyürse yeni kaydırmadır. */
  if (t - wLast > 180) { wSum = 0; wSumX = 0; wUsed = false; }
  else if (wUsed && a >= 12 && a > wMin * 2.2 + 6 && t - wAdim > 200) { wSum = 0; wSumX = 0; wUsed = false; } /* ataletin en yavaş anından sonra belirgin hızlanma = yeni kaydırma */
  wLast = t; wPrev = a; wMin = Math.min(wMin, a);
  if (wUsed) return;
  wSum += dy0; wSumX += dx0;
  const v = Math.abs(wSumX) > Math.abs(wSum) ? wSumX : wSum;
  if (Math.abs(v) < 28 || a < 3) return; /* çok hafif, istem dışı dokunuşlar sayılmaz */
  wUsed = true; wAdim = t; wMin = a;
  step(v > 0 ? 1 : -1);
}, { passive: false });

addEventListener('keydown', e => {
  if (!list.hidden) { if (e.key === 'Escape') { e.preventDefault(); closeList(); } return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (scrollY > 4) return; /* sayfa aşağıdayken klavye normal kaydırır */
  const tag = (d.activeElement && d.activeElement.tagName) || '';
  const nav = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'PageDown', 'PageUp', ' '];
  if (e.key === 'Escape') { if (S.stop > 0 && S.stop <= N) { e.preventDefault(); if (!S.busy) goStop(0); } return; }
  if (e.repeat) { if (nav.includes(e.key)) e.preventDefault(); return; }
  if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key) || (e.key === ' ' && !/^(BUTTON|A|SUMMARY)$/.test(tag))) { e.preventDefault(); step(1); }
  else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); step(-1); }
  else if (e.key === 'Home') { e.preventDefault(); goStop(0); }
  else if (e.key === 'End') { e.preventDefault(); toList(); }
});

/* dokunmatik kaydırma: kart, son durak ve 3D yüzeyi (3D'de işaretçi olaylarıyla) */
let tch = null;
stage.addEventListener('touchstart', e => {
  if (e.target.closest('.gl-host, .pill, .all-b, .site-h')) { tch = null; return; }
  const t = e.touches[0]; tch = { x: t.clientX, y: t.clientY };
}, { passive: true });
stage.addEventListener('touchend', e => {
  if (!tch) return;
  const t = e.changedTouches[0], dx = t.clientX - tch.x, dy = t.clientY - tch.y; tch = null;
  swipe(dx, dy);
}, { passive: true });
function swipe(dx, dy) {
  if (Math.abs(dx) > 36 && Math.abs(dx) >= Math.abs(dy)) step(dx < 0 ? 1 : -1);
  else if (Math.abs(dy) > 36) step(dy < 0 ? 1 : -1);
}
addEventListener('hashchange', () => { const s = hashStop(); if (s !== S.stop) goStop(s); });

/* =========================================================
   Statik motor (WebGL yok)
   ========================================================= */
const T = {
  img: $('.st-img'),
  show(s) {
    const src = '../ortak/img/' + (s >= 1 && s <= N ? YAZILAR[s - 1].img : 'kabin-4k.webp');
    if (this.img.getAttribute('src') !== src) this.img.src = src;
  },
  async go(s) { this.show(s); },
  jump(s) { this.show(s); },
  async assemble() {}
};

/* =========================================================
   3D motor
   ========================================================= */
async function kurGL() {
  const [THREE, { RoomEnvironment }] = await Promise.all([import('three'), import('three/addons/environments/RoomEnvironment.js')]);
  const host = $('#gl');
  const LITE = isMob() || !fine;
  const RAD = Math.PI / 180, PI = Math.PI;
  const seg = (p, a, b) => cl((p - a) / (b - a));
  const eo = t => 1 - Math.pow(1 - t, 3);

  /* ölçüler (1 birim = 1 m): FLEXA 480 = 480 × 240 × 295 */
  const L = 4.8, W = 2.4, H = 2.95, P = 0.06, BB = 0.2, TB = 2.69, PY = 1.5;
  const GH = TB - BB, GY = (BB + TB) / 2; /* folyo: camın tamamı (yükseklik, orta nokta) */
  const PH = GH;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  const ANISO = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  const BG_D = new THREE.Color('#F3F2EF'), BG_N = new THREE.Color('#24221F');
  scene.background = BG_D.clone();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  const hemi = new THREE.HemisphereLight(0xffffff, 0xe8e2d8, 0.5);
  const sun = new THREE.DirectionalLight(0xfff6ea, 1.6); sun.position.set(-5, 11, 7);
  sun.castShadow = true; sun.shadow.mapSize.set(LITE ? 1024 : 2048, LITE ? 1024 : 2048);
  sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02; sun.shadow.radius = 6;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
  scene.add(hemi, sun, sun.target);
  const inL = [new THREE.PointLight(0xffd29a, 0, 7, 1.4), new THREE.PointLight(0xffd29a, 0, 7, 1.4)];
  inL[0].position.set(-1.2, 2.5, 0); inL[1].position.set(1.2, 2.5, 0); scene.add(...inL);

  /* --- dokular --- */
  const cv = (w, h) => { const c = d.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t; };
  const imgCache = new Map();
  const loadImg = src => {
    if (!imgCache.has(src)) imgCache.set(src, new Promise(res => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = () => res(null); i.src = '../ortak/img/' + src; }));
    return imgCache.get(src);
  };
  const TW = LITE ? 768 : 1024;
  /* kapak: camın tamamına boydan uygulanmış baskılı folyo (kenar boşluğu yok, görsel camı doldurur) */
  function posterTex(y, oran) {
    /* görselin cam oranındaki en büyük orta kesiti, kaynağın kendi çözünürlüğünde (yeniden örnekleme yok) */
    const c = cv(64, Math.round(64 / oran)), g = c.getContext('2d'), t = tex(c);
    g.fillStyle = '#E6E4DF'; g.fillRect(0, 0, c.width, c.height);
    loadImg(y.cam ? '../img-cam/' + y.cam : y.img).then(img => { /* y.cam: cam oranında hazırlanmış dikey görsel (varsa) */
      if (!img) return;
      let cw = Math.min(img.width, img.height * oran), ch = cw / oran;
      const k = Math.min(1, 2048 / ch); /* GPU sınırı */
      c.width = Math.round(cw * k); c.height = Math.round(ch * k);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(img, (img.width - cw) / 2, (img.height - ch) / 2, cw, ch, 0, 0, c.width, c.height);
      t.dispose(); t.needsUpdate = true;
    });
    return t;
  }
  /* parlama: odaktaki folyonun üzerinden bir kez geçen yumuşak çapraz ışık şeridi */
  const sheenTex = (() => {
    const c = cv(512, 512), g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 512, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.42, 'rgba(255,255,255,0)');
    gr.addColorStop(0.5, 'rgba(255,255,255,.95)'); gr.addColorStop(0.58, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.setTransform(1, 0, -0.35, 1, 90, 0); g.fillStyle = gr; g.fillRect(-200, 0, 912, 512);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
  })();
  function woodTex() {
    const c = cv(1024, 512), g = c.getContext('2d');
    g.fillStyle = '#C0915F'; g.fillRect(0, 0, 1024, 512);
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) {
      const y = rnd() * 512, a = 0.03 + rnd() * 0.06;
      g.strokeStyle = rnd() > 0.5 ? `rgba(95,58,26,${a})` : `rgba(255,232,196,${a})`;
      g.lineWidth = 0.6 + rnd() * 2.2; g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + Math.sin(x * 0.004 + i) * 3);
      g.stroke();
    }
    for (let i = 1; i < 4; i++) { g.fillStyle = 'rgba(60,35,15,.22)'; g.fillRect(0, i * 128 - 1, 1024, 2); }
    const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  /* temas gölgesi: bulanık yuvarlatılmış dikdörtgen (AO hissi) */
  function contactTex() {
    const c = cv(512, 320), g = c.getContext('2d');
    const draw = (blur, a, inset) => {
      g.filter = `blur(${blur}px)`; g.fillStyle = `rgba(20,18,14,${a})`;
      const x = 256 - 176 + inset, y = 160 - 88 + inset, w = 352 - inset * 2, h = 176 - inset * 2;
      g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, 10) : g.rect(x, y, w, h); g.fill();
    };
    draw(34, 0.35, -6); draw(12, 0.45, 2); draw(4, 0.5, 6);
    g.filter = 'none';
    return new THREE.CanvasTexture(c);
  }

  /* --- malzemeler --- */
  const MAT = {
    profil: new THREE.MeshStandardMaterial({ color: '#161616', roughness: 0.45, metalness: 0.35 }),
    kaide: new THREE.MeshStandardMaterial({ color: '#1c1b1a', roughness: 0.7 }),
    mese: new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.6, metalness: 0 }),
    cati: new THREE.MeshStandardMaterial({ color: '#161616', roughness: 0.5, metalness: 0.3 }),
    isik: new THREE.MeshStandardMaterial({ color: '#f4efe6', emissive: '#ffe0b0', emissiveIntensity: 0, roughness: 0.9 })
  };
  const SH = m => { m.castShadow = true; m.receiveShadow = !LITE; return m; };
  const glassMat = () => {
    const m = new THREE.MeshStandardMaterial({ color: '#dcebe3', roughness: 0.03, metalness: 0.1, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5 });
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
        float fr = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 3.0);
        diffuseColor.a = mix(diffuseColor.a, min(1.0, diffuseColor.a + 0.4), fr);
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'flexa-cam19';
    return m;
  };
  const box = (w, h, dp, mat) => SH(new THREE.Mesh(new THREE.BoxGeometry(w, h, dp), mat));

  /* --- sonsuz stüdyo: zemin yalnız gölge alır, arka plan düz renk (birleşim çizgisi yok) --- */
  const shadowM = new THREE.ShadowMaterial({ color: 0x1a1712, opacity: 0.14 });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), shadowM);
  floor.rotation.x = -PI / 2; floor.receiveShadow = true; scene.add(floor);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.45, W * 1.45 * 1.25), new THREE.MeshBasicMaterial({ map: contactTex(), transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
  contact.rotation.x = -PI / 2; contact.position.y = 0.002; contact.renderOrder = -1; scene.add(contact);
  const radial = (a0, a1) => { const c = cv(256, 256), g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, a0); r.addColorStop(0.5, a1); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); };
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(L * 2.6, W * 4.2), new THREE.MeshBasicMaterial({ map: radial('rgba(255,200,140,.85)', 'rgba(255,185,120,.22)'), transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending }));
  glow.rotation.x = -PI / 2; glow.position.y = 0.003; scene.add(glow);

  /* --- zemin --- */
  const cab = new THREE.Group(); scene.add(cab);
  const kaide = box(L, 0.12, W, MAT.kaide); kaide.geometry.translate(0, 0.06, 0); cab.add(kaide);
  const decks = [];
  for (let i = 0; i < 6; i++) {
    const m = box(L / 6 - 0.006, 0.05, W - 0.004, MAT.mese);
    const uv = m.geometry.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * 0.25 + i * 0.17);
    m.userData.bx = -L / 2 + (i + 0.5) * (L / 6); cab.add(m); decks.push(m);
  }

  /* --- profiller --- */
  const posts = [];
  [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([sx, sz]) => {
    const m = box(P, H, P, MAT.profil); m.geometry.translate(0, H / 2, 0);
    m.position.set(sx * (L / 2 - P / 2), 0, sz * (W / 2 - P / 2)); cab.add(m); posts.push(m);
  });
  const ring = y => {
    const g = new THREE.Group();
    [W / 2 - P / 2, -W / 2 + P / 2].forEach(z => { const m = box(L, P, P, MAT.profil); m.position.set(0, 0, z); g.add(m); });
    [L / 2 - P / 2, -L / 2 + P / 2].forEach(x => { const m = box(P, P, W - 2 * P, MAT.profil); m.position.set(x, 0, 0); g.add(m); });
    g.position.y = y; cab.add(g); return g;
  };
  const ringB = ring(BB - P / 2), ringT = ring(H - P / 2);

  /* --- cephe modülleri (12): ön 4 · sağ 2 · arka 4 · sol 2 --- */
  const faces = [
    { n: 4, len: L - 2 * P, c: [0, W / 2], ry: 0 },
    { n: 2, len: W - 2 * P, c: [L / 2, 0], ry: PI / 2 },
    { n: 4, len: L - 2 * P, c: [0, -W / 2], ry: PI },
    { n: 2, len: W - 2 * P, c: [-L / 2, 0], ry: -PI / 2 }
  ];
  const mods = [], mulls = [], rails = [], bands = [];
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
      const bb = box(w + 0.002, BB - 0.005, 0.05, MAT.profil); bb.position.set(0, BB / 2, -0.02);
      const bt = box(w + 0.002, H - TB - 0.005, 0.05, MAT.profil); bt.position.set(0, (TB + H) / 2, -0.02);
      const bandG = new THREE.Group(); bandG.add(bb, bt); g.add(bandG); bands.push(bandG);
      const gw = w + 0.006, gh = TB - BB + 0.004; /* cam ve folyo: modülün tamamı (+bindirme); ekler profillerin, köşeler dikmelerin arkasında kalır */
      const slot = new THREE.Group(); g.add(slot);
      const gm = glassMat();
      const glass = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, 0.012), gm);
      glass.position.set(0, (BB + TB) / 2, -0.03); glass.renderOrder = 3; slot.add(glass);
      /* folyo: camın iç yüzüne yapışık, camla aynı ölçüde */
      const poster = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), new THREE.MeshBasicMaterial({ map: posterTex(y, gw / gh), transparent: true, opacity: 0, toneMapped: false }));
      poster.position.set(0, GY, -0.038); poster.userData.mod = i; poster.renderOrder = 2; g.add(poster);
      const shMap = sheenTex.clone(); shMap.needsUpdate = true;
      const sheen = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), new THREE.MeshBasicMaterial({ map: shMap, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      sheen.position.set(0, GY, -0.0372); sheen.renderOrder = 4; g.add(sheen);
      const pc = base.clone().addScaledVector(nrm, -0.03); pc.y = GY;
      /* 3/4 açı: kamera yüzün ortasına doğru durur; köşe profili kadraja girmez */
      const side = k < (f.n - 1) / 2 ? 1 : -1;
      mods.push({ i, g, slot, glass, gm, poster, sheen, shT: -1, gh, bandG, nrm, pc, az: f.ry / RAD, side, t: 0, focus: 0 });
    }
  });

  /* --- çatı --- */
  const roof = new THREE.Group(); cab.add(roof);
  const roofM = box(L, 0.05, W, MAT.cati); roofM.position.y = 0.025; roof.add(roofM);
  [-1.2, 1.2].forEach(x => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.6), MAT.isik); m.rotation.x = PI / 2; m.position.set(x, -0.01, 0); roof.add(m); });
  scene.updateMatrixWorld(true);

  /* --- kamera --- */
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 160);
  const target = new THREE.Vector3(), cpos = new THREE.Vector3(), tmpV = new THREE.Vector3(), tmpW = new THREE.Vector3();
  let vw = 1, vh = 1;
  const HH = () => (vw < 860 ? 56 : 64);
  const G = () => cl(vw * 0.034, 16, 48);
  const T2 = fov => 2 * Math.tan(fov * RAD / 2);
  /* yakın çekim: kapak ekranın ~%55'i; kartın dışındaki alanda, 3/4 açı */
  function closeFrame() {
    if (vw < 860) {
      const ch = card.offsetHeight > 120 ? card.offsetHeight : 250;
      const top = HH() + 60, bot = 16 + 44 + 16 + ch + 12;
      const avail = Math.max(140, vh - top - bot);
      return { fx: 0.5, fy: (top + avail / 2) / vh, fh: Math.min(avail * 0.8, vw * 0.66 * 1.25) / vh };
    }
    const cardR = G() + Math.min(420, vw * 0.32) + 24;
    const top = HH() + 56, bot = 88;
    const fh = Math.min(0.55, (vh - top - bot) / vh * 0.95);
    return { fx: (cardR + vw - G()) / 2 / vw, fy: (top + vh - bot) / 2 / vh, fh };
  }
  const OFF = 24; // 3/4 açı: yüz normalinden 24°
  function viewFor(s) {
    if (s >= 1 && s <= N) {
      const md = mods[s - 1], fr = closeFrame(), fov = 28;
      const r = PH / (fr.fh * T2(fov));
      return { t: [md.pc.x, md.pc.y, md.pc.z], az: md.az + OFF, pol: 85, r, fov, fx: fr.fx, fy: fr.fy }; /* 20: yüz boyunca sabit açı → komşu camlar arası yalnız yana kayma */
    }
    const mob = vw < 860, asp = vw / vh;
    const fit = (h, w, fh, fw, fov) => Math.max(h / (fh * T2(fov)), w / (fw * T2(fov) * asp));
    if (s === END) return { t: [0, 1.3, 0], az: 36, pol: 79, r: fit(3.4, 5.6, mob ? 0.26 : 0.34, mob ? 0.72 : 0.5, 30), fov: 30, fx: 0.5, fy: mob ? 0.4 : 0.44 };
    return { t: [0, 1.3, 0], az: -30, pol: 80, r: fit(3.6, 5.7, mob ? 0.34 : 0.5, mob ? 0.9 : 0.64, 30), fov: 30, fx: 0.5, fy: mob ? 0.6 : 0.62 };
  }
  const C = { tx: 0, ty: 1.3, tz: 0, az: -30, pol: 80, r: 14, fov: 30, fx: 0.5, fy: 0.6 };
  const drag = { az: 0, pol: 0, on: false }, ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  const camSet = v => Object.assign(C, { tx: v.t[0], ty: v.t[1], tz: v.t[2], az: v.az, pol: v.pol, r: v.r, fov: v.fov, fx: v.fx, fy: v.fy });

  /* tween'ler kendi döngümüzde: tek eğri */
  const tweens = new Set();
  const tween = (dur, fn) => new Promise(res => {
    if (!(dur > 0)) { fn(1); res(); return; }
    tweens.add({ t0: now(), dur: dur * 1000, fn, res });
  });
  function runTweens(t) {
    for (const tw of tweens) {
      const k = cl((t - tw.t0) / tw.dur);
      tw.fn((tw.e || ease)(k));
      if (k >= 1) { tweens.delete(tw); tw.res(); }
    }
  }
  let camTok = 0;
  function camTo(v, dur) {
    C.az += drag.az; C.pol += drag.pol; drag.az = 0; drag.pol = 0;
    const f = { ...C }, tok = ++camTok;
    const dAz = ((v.az - f.az) % 360 + 540) % 360 - 180;
    const dist = Math.hypot(v.t[0] - f.tx, v.t[1] - f.ty, v.t[2] - f.tz);
    /* uzak geçişte hafif geri çekil: kamera kabinin içinden geçmez */
    const kay = Math.abs(dAz) < 0.5; /* aynı yüz: düz kayma, yay yok */
    const bump = kay ? 0 : Math.min(1.6, Math.max(0, dist - 1.4) * 0.3 + Math.abs(dAz) / 180 * 1.6) * cl((9 - Math.min(f.r, v.r)) / 4);
    return tween(dur, t => {
      if (tok !== camTok) return;
      const b = Math.sin(PI * t) * bump;
      C.tx = lerp(f.tx, v.t[0], t); C.ty = lerp(f.ty, v.t[1], t); C.tz = lerp(f.tz, v.t[2], t);
      C.az = f.az + dAz * t; C.pol = lerp(f.pol, v.pol, t) - b * 1.2; C.r = lerp(f.r, v.r, t) + b;
      C.fov = lerp(f.fov, v.fov, t); C.fx = lerp(f.fx, v.fx, t); C.fy = lerp(f.fy, v.fy, t);
    });
  }
  const isClose = () => S.stop >= 1 && S.stop <= N;
  function placeCam(dt) {
    const k = 1 - Math.pow(0.04, dt);
    ptr.sx = lerp(ptr.sx, ptr.x, k); ptr.sy = lerp(ptr.sy, ptr.y, k);
    if (!drag.on && isClose()) { const kb = 1 - Math.pow(0.08, dt); drag.az = lerp(drag.az, 0, kb); drag.pol = lerp(drag.pol, 0, kb); }
    const la = isClose() ? 1.2 : 0.8;
    const az = (C.az + drag.az - ptr.sx * la) * RAD;
    const pol = cl(C.pol + drag.pol + ptr.sy * la * 0.5, 40, 89) * RAD;
    target.set(C.tx, C.ty, C.tz);
    cpos.set(Math.sin(az) * Math.sin(pol), Math.cos(pol), Math.cos(az) * Math.sin(pol)).multiplyScalar(C.r).add(target);
    camera.position.copy(cpos); camera.lookAt(target);
    if (camera.fov !== C.fov) { camera.fov = C.fov; }
    camera.setViewOffset(vw, vh, -(C.fx - 0.5) * vw, (0.5 - C.fy) * vh, vw, vh);
  }

  /* --- canlı değerler --- */
  const B = { v: 1 }, DK = { v: 0 }, I = { night: 0, lamp: 0 };
  function apply() {
    const b = B.v;
    const bS = INTRO === 'kur' ? b : 1;
    // zemin
    const kt = eo(seg(bS, 0, 0.22)); kaide.scale.y = Math.max(0.001, kt); kaide.visible = kt > 0.001;
    contact.material.opacity = kt * (1 - DK.v * 0.4);
    decks.forEach((m, i) => { const t = eo(seg(bS, 0.06 + i * 0.03, 0.28 + i * 0.03)); m.visible = t > 0.001; m.position.set(m.userData.bx, 0.145 + (1 - t) * 0.22, 0); });
    // profiller
    posts.forEach((m, i) => { const t = eo(seg(bS, 0.28 + i * 0.03, 0.5 + i * 0.03)); m.scale.y = Math.max(0.001, t); m.visible = t > 0.001; });
    const rb = eo(seg(bS, 0.3, 0.5)); ringB.scale.set(Math.max(0.001, rb), 1, Math.max(0.001, rb)); ringB.visible = rb > 0.001;
    const rt = eo(seg(bS, 0.44, 0.62)); ringT.position.y = H - P / 2 + (1 - rt) * 0.6; ringT.visible = rt > 0.001;
    const mt = eo(seg(bS, 0.48, 0.66)); mulls.forEach(m => { m.scale.y = Math.max(0.001, mt); m.visible = mt > 0.001; }); rails.forEach(m => { m.scale.x = Math.max(0.001, mt); m.visible = mt > 0.001; });
    const bt = eo(seg(bS, 0.52, 0.7)); bands.forEach(g => { g.visible = bt > 0.001; g.scale.y = Math.max(0.001, bt); });
    const rf = eo(seg(bS, 0.58, 0.74)); roof.visible = rf > 0.001; roof.position.y = H + (1 - rf) * 0.5;
    if (INTRO === 'paket') { /* yassı paket: çatı zemine yakın; çatı kalkar, dikmeler teleskop gibi uzar, cepheler açılır */
      const lift = eo(seg(b, 0.12, 0.6)), lo = 0.36;
      roof.visible = true; roof.position.y = lerp(lo, H, lift);
      ringT.visible = true; ringT.position.y = lerp(lo - P / 2, H - P / 2, lift);
      const ph = Math.max(0.001, lerp(lo / H, 1, lift));
      posts.forEach(m => { m.visible = true; m.scale.y = ph; });
      mulls.forEach(m => { m.visible = true; m.scale.y = Math.max(0.001, lerp(0.02, 1, lift)); });
      rails.forEach(m => { m.visible = true; m.scale.x = 1; });
      bands.forEach(g => { g.visible = true; g.scale.y = Math.max(0.001, lerp(0.3, 1, lift)); });
    }
    // camlar
    const anyF = mods.reduce((a, m) => Math.max(a, m.focus), 0);
    mods.forEach(md => {
      const k12 = md.ord != null && md.ord >= 0 ? md.ord : md.i / Math.max(1, mods.length - 1); /* ekrandaki soldan sağa sıra */
      let t = 1, ft = 1, fo = 1, fl = 1, rise = 1;
      if (INTRO === 'kur') { t = eo(seg(b, 0.6 + md.i * 0.018, 0.8 + md.i * 0.018)); ft = 1; fo = t; }
      else if (INTRO === 'giydirme' || INTRO === 'giysuz') ft = md.ord < 0 ? 1 : eo(seg(b, 0.1 + k12 * 0.5, 0.5 + k12 * 0.5)); /* kesintisiz dalga; görünmeyen camlar hazır */        /* folyo yukarıdan aşağı uygulanır */
      else if (INTRO === 'suzulus') fo = eo(seg(b, 0.2 + k12 * 0.5, 0.5 + k12 * 0.5));                               /* kamera geçerken belirir */
      else if (INTRO === 'isik') fl = eo(seg(b, 0.32 + k12 * 0.4, 0.5 + k12 * 0.4));                                 /* folyolar sırayla aydınlanır */
      else if (INTRO === 'paket') { rise = eo(seg(b, 0.5 + k12 * 0.25, 0.8 + k12 * 0.25)); t = rise; fo = rise; }  /* cepheler açılır */
      md.t = t;
      md.slot.visible = t > 0.001;
      md.slot.position.y = INTRO === 'kur' ? (1 - t) * 0.35 : 0;
      md.slot.scale.y = INTRO === 'paket' ? Math.max(0.001, rise) : 1;
      md.gm.opacity = 0.045 * t; /* cam yalnız çok hafif yansıma bırakır; folyo net görünür (pus yok) */
      const pm = md.poster.material;
      md.poster.visible = t > 0.001 && ft > 0.001 && fo > 0.001; pm.opacity = fo;
      /* giydirme: folyo üst kenardan aşağı iner (doku kırpılır, sıkışmaz) */
      md.poster.scale.y = Math.max(0.001, ft * (INTRO === 'paket' ? rise : 1));
      pm.map.repeat.y = ft; pm.map.offset.y = 1 - ft;
      const top = GY + md.gh / 2;
      md.poster.position.y = INTRO === 'kur' ? GY + (1 - t) * 0.35 : INTRO === 'paket' ? GY * rise : top - md.gh * ft / 2;
      const c = lerp(0.06, 1, fl); pm.color.setRGB(c, c, c); /* folyolar hep tam parlaklıkta; seçili camı tek seferlik parlama gösterir */
      md.introSh = 0; /* açılışta parlama yok */
      /* parlama: odak geldiğinde bir kez soldan sağa süpürür, sonra hafif bir ışıltı kalır */
      const sm = md.sheen.material, nowT = performance.now();
      if (md.focus > 0.9 && md.shT < 0) md.shT = nowT;
      if (md.focus < 0.3) md.shT = -1;
      if (md.shT >= 0) {
        const k = Math.min(1, (nowT - md.shT) / 1100), e = 1 - Math.pow(1 - k, 2);
        sm.map.offset.x = lerp(0.75, -0.75, e);
        sm.opacity = (k < 1 ? 0.55 : 0) * md.focus;
      } else sm.opacity = 0;
      if (md.introSh > 0) { sm.map.offset.x = lerp(0.6, -0.6, Math.min(1, ft)); sm.opacity = Math.max(sm.opacity, 0.45 * md.introSh); }
      md.sheen.visible = sm.opacity > 0.001;
    });
    // akşam
    const n = Math.max(DK.v, I.night);
    scene.background.copy(BG_D).lerp(BG_N, n);
    scene.environmentIntensity = lerp(0.7, 0.14, n);
    hemi.intensity = lerp(0.5, 0.05, n); sun.intensity = lerp(1.6, 0.15, n);
    sun.color.setRGB(1, lerp(0.965, 0.72, n), lerp(0.92, 0.5, n));
    shadowM.opacity = lerp(0.14, 0.3, n);
    inL.forEach(l => { l.intensity = Math.max(n * 14 * rf, I.lamp * 10); });
    MAT.isik.emissiveIntensity = Math.max(n * 2.2, I.lamp * 2.4);
    glow.material.opacity = Math.max(n * 0.6 * rf, I.lamp * 0.35);
  }

  /* --- noktalar --- */
  const dotsL = $('#dots');
  const dots = YAZILAR.map((y, i) => {
    const b = d.createElement('button'); b.type = 'button'; b.className = 'dot'; b.tabIndex = -1;
    b.setAttribute('aria-label', y.baslik);
    b.innerHTML = `<span aria-hidden="true">${y.baslik}</span>`;
    b.addEventListener('click', () => goStop(i + 1));
    dotsL.appendChild(b); return b;
  });
  const proj = v => { tmpV.copy(v).project(camera); return [(tmpV.x * 0.5 + 0.5) * vw, (-tmpV.y * 0.5 + 0.5) * vh]; };
  let assembled = false;
  function updDots() { return; /* 21: noktalar yok, doğrudan kaydırılır */
    const show = assembled && !S.busy && (S.stop === 0 || S.stop === END);
    mods.forEach((md, i) => {
      const b = dots[i];
      tmpW.copy(camera.position).sub(md.pc).normalize();
      const vis = show && md.nrm.dot(tmpW) > 0.55;
      if (!vis) { if (b.classList.contains('on')) { b.classList.remove('on'); b.tabIndex = -1; } return; }
      const [x, y] = proj(md.pc);
      b.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      if (!b.classList.contains('on')) { b.classList.add('on'); b.tabIndex = 0; }
      b.classList.toggle('lft', x > vw * 0.62);
    });
  }

  /* --- seçme --- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(x, y) {
    if (!assembled || S.busy) return null;
    let objs;
    if (isClose()) objs = [mods[S.stop - 1].poster];
    else objs = mods.filter(m => m.nrm.dot(tmpW.copy(camera.position).sub(m.pc).normalize()) > 0.2).map(m => m.poster);
    ndc.set((x / vw) * 2 - 1, -(y / vh) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects(objs, false)[0];
    return h ? h.object.userData.mod : null;
  }
  let down = null, hoverQ = false, lastMove = null;
  host.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    down = { x: e.clientX, y: e.clientY, type: e.pointerType, mode: null, az: drag.az, pol: drag.pol, id: e.pointerId };
  });
  host.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { ptr.x = (e.clientX / vw) * 2 - 1; ptr.y = (e.clientY / vh) * 2 - 1; }
    lastMove = e;
    if (down) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!down.mode && Math.hypot(dx, dy) > 8) {
        down.mode = 'swipe'; /* 21: sürükleme her zaman kaydırma (açılışta ilk cama, yakın çekimde komşu camlara) */
        if (down.mode === 'drag') { host.classList.add('drag'); drag.on = true; }
        try { host.setPointerCapture(down.id); } catch (er) {}
      }
      if (down.mode === 'swipe' && !down.adim && Math.abs(dx) > 40 && Math.abs(dx) >= Math.abs(dy)) { down.adim = true; swipe(dx, dy); } /* sürükleme: eşiği geçince tek hamle */
      if (down.mode === 'drag' && !S.busy) {
        const close = isClose();
        drag.az = cl(down.az - dx * (close ? 0.06 : 0.22), close ? -10 : -40, close ? 10 : 40);
        drag.pol = cl(down.pol - dy * 0.08, close ? -5 : -14, close ? 5 : 8);
      }
      return;
    }
    if (fine && !hoverQ) { hoverQ = true; requestAnimationFrame(() => { hoverQ = false; if (!lastMove || down) return; host.classList.toggle('pick', pick(lastMove.clientX, lastMove.clientY) != null); }); }
  }, { passive: true });
  host.addEventListener('pointerleave', () => { ptr.x = 0; ptr.y = 0; host.classList.remove('pick'); });
  const up = (e, cancel) => {
    if (!down) return;
    const dn = down; down = null; drag.on = false; host.classList.remove('drag');
    if (cancel) return;
    if (dn.mode === 'swipe' && dn.adim) return; /* adım sürükleme sırasında atıldı */
    if (dn.mode === 'swipe') { swipe(e.clientX - dn.x, e.clientY - dn.y); return; }
    if (dn.mode) return;
    const h = pick(e.clientX, e.clientY);
    if (h == null) return;
    if (isClose()) location.href = `yazi.html?id=${h + 1}`;
    else goStop(h + 1);
  };
  host.addEventListener('pointerup', e => up(e));
  host.addEventListener('pointercancel', e => up(e, true));

  /* --- boyut + döngü --- */
  const size = () => {
    vw = stage.clientWidth; vh = stage.clientHeight; if (!vw || !vh) return;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh; camera.updateProjectionMatrix();
    if (!S.busy && E === eng) camSet(viewFor(S.stop));
  };
  let raf = 0, last = now();
  function loop(t) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    runTweens(t); apply(); placeCam(dt);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    updDots();
  }
  const startLoop = () => { if (!raf && !d.hidden) { last = now(); raf = requestAnimationFrame(loop); } };
  const stopLoop = () => { cancelAnimationFrame(raf); raf = 0; };
  d.addEventListener('visibilitychange', () => { d.hidden ? stopLoop() : startLoop(); });

  let engTok = 0;
  const focusTo = (s, dur, tok) => {
    const f0 = mods.map(m => m.focus);
    return tween(dur, t => { if (tok === engTok) mods.forEach((m, i) => { m.focus = lerp(f0[i], s - 1 === i ? 1 : 0, t); }); });
  };
  const eng = {
    scrub(p) { /* camlar arası sürekli konum: komşu iki görünüm arasında doğrudan ara değer (tween yok) */
      camTok++; engTok++; drag.az = 0; drag.pol = 0; DK.v = 0;
      const a = Math.max(1, Math.min(N, Math.floor(p))), b = Math.min(N, a + 1), f = cl(p - a);
      const va = viewFor(a), vb = viewFor(b);
      const dAz = ((vb.az - va.az) % 360 + 540) % 360 - 180;
      const bump = Math.abs(dAz) > 0.5 ? Math.sin(Math.PI * f) * 1.1 : 0; /* köşede hafif dışa açıl */
      C.tx = lerp(va.t[0], vb.t[0], f); C.ty = lerp(va.t[1], vb.t[1], f); C.tz = lerp(va.t[2], vb.t[2], f);
      C.az = va.az + dAz * f; C.pol = lerp(va.pol, vb.pol, f) - bump; C.r = lerp(va.r, vb.r, f) + bump;
      C.fov = lerp(va.fov, vb.fov, f); C.fx = lerp(va.fx, vb.fx, f); C.fy = lerp(va.fy, vb.fy, f);
      mods.forEach(m => { m.focus = cl(1 - Math.abs(p - (m.i + 1))); });
    },
    jump(s) { B.v = 1; assembled = true; DK.v = s === END ? 1 : 0; mods.forEach(m => { m.focus = s - 1 === m.i ? 1 : 0; }); camSet(viewFor(s)); },
    async assemble() {
      B.v = 0; assembled = false; const v0 = viewFor(0); camSet(v0);
      /* sıra: son kadrajda görünen camlar ekranda soldan sağa (0…1); arkada kalanlar -1 */
      placeCam(0); camera.updateMatrixWorld();
      const gor = mods.filter(m => m.nrm.dot(tmpW.copy(camera.position).sub(m.pc).normalize()) > 0.15)
        .map(m => ({ m, x: tmpV.copy(m.pc).project(camera).x })).sort((a, b) => a.x - b.x);
      mods.forEach(m => { m.ord = -1; });
      gor.forEach((o, j) => { o.m.ord = gor.length > 1 ? j / (gor.length - 1) : 0; });
      const SURE = { kur: 2500, giydirme: 2600, isik: 3200, suzulus: 2900, paket: 3300, giysuz: 3000 }[INTRO] || 2500;
      if (INTRO === 'suzulus' || INTRO === 'giysuz') {
        /* kamera uzaktan, alçaktan ve yandan başlar; dönerek 3/4 açıya süzülür */
        const f = { az: v0.az - 75, pol: 89, r: v0.r * 1.9 };
        Object.assign(C, { az: f.az, pol: f.pol, r: f.r });
        tweens.add({ t0: now(), dur: SURE, e: easeIO, fn: t => { C.az = lerp(f.az, v0.az, t); C.pol = lerp(f.pol, v0.pol, t); C.r = lerp(f.r, v0.r, t); }, res: () => {} });
      } else if (INTRO === 'isik') {
        I.night = 1; I.lamp = 0;
        tweens.add({ t0: now(), dur: SURE, e: t => t, fn: t => {
          I.lamp = eo(seg(t, 0.05, 0.3)) * (1 - eo(seg(t, 0.75, 1)) * 0.6);   /* tavan panelleri yanar */
          I.night = 1 - eo(seg(t, 0.62, 1));                                   /* en son ortam ışığı gelir */
        }, res: () => {} });
      } else {
        C.r *= 1.06;
        tweens.add({ t0: now(), dur: SURE + 100, e: easeIO, fn: t => { C.r = lerp(v0.r * 1.06, v0.r, t); }, res: () => {} });
      }
      await new Promise(res => tweens.add({ t0: now(), dur: SURE, e: INTRO === 'kur' ? easeIO : (t => t), fn: t => { B.v = t; }, res }));
      I.night = 0; I.lamp = 0;
      assembled = true;
    },
    async go(s, from, dur) {
      const tok = ++engTok;
      const d0 = DK.v, d1 = s === END ? 1 : 0;
      tween(dur, t => { if (tok === engTok) DK.v = lerp(d0, d1, t); });
      focusTo(s, dur, tok);
      await camTo(viewFor(s), dur);
    }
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
  S.stop = hashStop();
  let eng = T;
  if (root.classList.contains('gl3d')) {
    try { eng = await kurGL(); }
    catch (err) { console.warn('3D kurulamadı; statik görünüm kullanılıyor.', err); root.classList.remove('gl3d'); eng = T; }
  }
  E = eng;
  stage.classList.add('ready');
  if (S.stop === 0 && !RM && eng !== T) {
    syncUI(0);
    await E.assemble();
  } else {
    E.jump(S.stop);
    syncUI(S.stop);
    showCard(S.stop, 0);
    if (S.stop === END) endEl.classList.add('on');
  }
  assembledUI = true; S.busy = false;
})();

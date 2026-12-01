/* Konsept 17 — Kabin kuruluyor. Kabin = blogun içindekiler sayfası.
   Kaydırma kabini kurar (ScrollTrigger scrub → S.p 0…6); her aşamada kabine dokunulur. */
import { YAZILAR, KAT, pad } from './yazilar.js';

const d = document, root = d.documentElement;
window.__k17 = 1;
const $ = (s, c = d) => c.querySelector(s);
const $$ = (s, c = d) => [...c.querySelectorAll(s)];
const hasG = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!hasG) root.classList.remove('m', 'cur-in');
const M = hasG && !RM;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
if (hasG) gsap.registerPlugin(ScrollTrigger);

/* ---------- Lenis ---------- */
let lenis = null;
if (M && typeof window.Lenis !== 'undefined') {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollTo = (y) => { if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else scrollTo0(y); };
const scrollTo0 = (y) => window.scrollTo({ top: y, behavior: M ? 'smooth' : 'auto' });
$$('a[href="#yazilar"]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault(); const t = $('#yazilar');
  scrollTo(t.getBoundingClientRect().top + scrollY);
  setTimeout(() => t.querySelector('h2').focus?.(), 50);
}));
$('#list-h').tabIndex = -1;

/* ---------- Perde (sayfa geçişi) ---------- */
const curtain = $('.curtain'), cK = $('.c-k', curtain), cT = $('.c-t > span', curtain);
if (M && root.classList.contains('cur-in')) {
  let info = {};
  try { info = JSON.parse(sessionStorage.getItem('k17-cur') || '{}'); sessionStorage.removeItem('k17-cur'); } catch (e) {}
  cK.textContent = info.k || ''; cT.textContent = info.t || '';
  gsap.set(curtain, { yPercent: 0, visibility: 'visible' });
  root.classList.remove('cur-in');
  gsap.timeline({ delay: 0.15 })
    .to(cT, { yPercent: -110, duration: 0.6, ease: 'expo.in' })
    .to(curtain, { yPercent: -100, duration: 1, ease: 'expo.inOut' }, '-=.25')
    .set(curtain, { visibility: 'hidden', yPercent: 100 }).set(cT, { yPercent: 0 });
}
function go(href, k, t) {
  if (!M) { location.href = href; return; }
  try { sessionStorage.setItem('k17-cur', JSON.stringify({ k, t })); } catch (e) {}
  cK.textContent = k; cT.textContent = t;
  gsap.timeline({ onComplete: () => { location.href = href; } })
    .fromTo(curtain, { yPercent: 100, visibility: 'visible' }, { yPercent: 0, duration: 0.85, ease: 'expo.inOut' })
    .fromTo(cT, { yPercent: 110 }, { yPercent: 0, duration: 0.7, ease: 'expo.out' }, '-=.35')
    .fromTo($('.c-bar', curtain), { scaleX: 0, transformOrigin: 'left' }, { scaleX: 1, duration: 0.6, ease: 'expo.out' }, '<')
    .to({}, { duration: 0.12 });
}
const goPost = (y) => go('yazi.html', `${pad(y.no)} · ${KAT[y.kat]}`, y.baslik);
d.addEventListener('click', e => {
  const a = e.target.closest('a[data-t]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault(); go(a.getAttribute('href'), a.dataset.k || '', a.dataset.title || '');
});
addEventListener('pageshow', e => { if (e.persisted && hasG) gsap.set(curtain, { visibility: 'hidden', yPercent: 100 }); });

/* ---------- Süzgeç (liste + 3D ortak) ---------- */
const listF = $('.lf'); listF.hidden = false;
const items = $$('.it'), cnt = $('#count');
const FN = { all: 'Tüm yazılar', urun: 'Ürün', rehber: 'Rehber', saha: 'Saha' };
let FILTER = 'all', onFilter = () => {};
function setFilter(f) {
  FILTER = f;
  $$('.pill[data-f]').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
  items.forEach(it => { it.hidden = !(f === 'all' || it.dataset.cat === f); });
  cnt.textContent = `${FN[f]}: ${items.filter(i => !i.hidden).length} yazı`;
  onFilter(f);
  if (hasG) ScrollTrigger.refresh();
}
$$('.pill[data-f]').forEach(b => b.addEventListener('click', () => setFilter(b.dataset.f)));

/* ---------- 3D ---------- */
function webgl() { try { const c = d.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } }
if (!(M && webgl())) root.classList.remove('gl3d');
else {
  root.classList.add('gl3d');
  kur().catch(err => {
    console.warn('3D kurulamadı; statik görünüm kullanılıyor.', err);
    root.classList.remove('gl3d'); ScrollTrigger.refresh();
  });
}

async function kur() {
  const [THREE, { RoomEnvironment }, { CSS2DRenderer, CSS2DObject }] = await Promise.all([
    import('three'), import('three/addons/environments/RoomEnvironment.js'), import('three/addons/renderers/CSS2DRenderer.js')
  ]);
  try { await Promise.all([d.fonts.load('650 40px "Inter Tight"'), d.fonts.load('500 20px "IBM Plex Mono"'), d.fonts.load('400 20px "IBM Plex Mono"')]); } catch (e) {}

  const stage = $('#stage'), host = $('#gl');
  const MOB = innerWidth < 860 || !fine;
  const RAD = Math.PI / 180;
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => cl((p - a) / (b - a));
  const eo = t => 1 - Math.pow(1 - t, 3);
  const eio = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const sm = t => t * t * (3 - 2 * t);
  const back = t => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ölçüler (1 birim = 1 m) */
  const L = 4.8, W = 2.4, H = 2.95, P = 0.06, FL = 0.17, BB = 0.2, TB = 2.69;

  /* renderer */
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, MOB ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = !MOB; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  const css2 = new CSS2DRenderer();
  Object.assign(css2.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
  host.appendChild(css2.domElement);
  const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  const BG_D = new THREE.Color('#ECEAE6'), BG_N = new THREE.Color('#0e1014'), STUDIO_N = new THREE.Color('#121418');
  scene.background = BG_D.clone();
  scene.fog = new THREE.Fog(BG_D.clone(), 22, 60);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd9d3c9, 0.45);
  const sun = new THREE.DirectionalLight(0xfff4e6, 1.7); sun.position.set(-4, 10, 6);
  sun.castShadow = !MOB; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
  sun.shadow.radius = 4;
  scene.add(hemi, sun, sun.target);
  const inL = [new THREE.PointLight(0xffd6a0, 0, 7, 1.4), new THREE.PointLight(0xffd6a0, 0, 7, 1.4)];
  inL[0].position.set(-1.2, 2.45, 0); inL[1].position.set(1.2, 2.45, 0); scene.add(...inL);

  /* --- yardımcı tuvaller --- */
  const cv = (w, h) => { const c = d.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; return t; };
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
  function posterTex(y) {
    const c = cv(512, 720), g = c.getContext('2d'), t = tex(c);
    const draw = (img) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 720);
      if (img) cover(g, img, 0, 0, 512, 400); else { g.fillStyle = '#E4E2DD'; g.fillRect(0, 0, 512, 400); }
      g.fillStyle = '#F2B300'; g.fillRect(36, 432, 40, 6);
      g.fillStyle = '#65605A'; g.font = `500 21px ${MONO}`; g.letterSpacing = '2px';
      g.fillText(`${pad(y.no)} · ${KAT[y.kat].toLocaleUpperCase('tr')}`, 36, 478);
      if (y.ornek) { g.font = `400 16px ${MONO}`; const tw = g.measureText('ÖRNEK').width; g.strokeStyle = '#65605A'; g.lineWidth = 1.5; g.strokeRect(476 - tw - 12, 460, tw + 12, 26); g.fillText('ÖRNEK', 476 - tw - 6, 479); }
      g.letterSpacing = '-1.5px'; g.fillStyle = '#141414'; g.font = `650 38px ${SANS}`;
      wrap(g, y.baslik, 440, 4).forEach((l, i) => g.fillText(l, 36, 530 + i * 42));
      g.letterSpacing = '0px';
      t.needsUpdate = true;
    };
    draw(null); loadImg(y.img).then(draw);
    return t;
  }
  function panelTex(y) {
    const c = cv(448, 1000), g = c.getContext('2d');
    g.fillStyle = '#1d1c1a'; g.fillRect(0, 0, 448, 1000);
    g.strokeStyle = 'rgba(245,242,236,.14)'; g.lineWidth = 2; g.strokeRect(24, 24, 400, 952);
    g.fillStyle = '#B5AFA6'; g.font = `400 18px ${MONO}`; g.letterSpacing = '2px';
    g.fillText(`MODÜL ${pad(y.no)} / 12`, 48, 76);
    g.fillText('KAPALI PANEL · 112 CM', 48, 940);
    g.fillStyle = '#F2B300'; g.fillRect(48, 380, 36, 5);
    g.fillStyle = '#F5F2EC'; g.font = `500 28px ${MONO}`; g.letterSpacing = '1px';
    wrap(g, y.baslik.toLocaleUpperCase('tr'), 352, 7).forEach((l, i) => g.fillText(l, 48, 430 + i * 40));
    g.fillStyle = '#B5AFA6'; g.font = `400 18px ${MONO}`; g.letterSpacing = '2px';
    g.fillText(KAT[y.kat].toLocaleUpperCase('tr') + ' · ' + y.tarih.toLocaleUpperCase('tr'), 48, 340);
    return tex(c);
  }
  function floorCoverTex(y) {
    const c = cv(1024, 600), g = c.getContext('2d'), t = tex(c);
    const draw = (img) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 600);
      if (img) cover(g, img, 0, 0, 560, 600); else { g.fillStyle = '#E4E2DD'; g.fillRect(0, 0, 560, 600); }
      g.fillStyle = '#F2B300'; g.fillRect(600, 56, 44, 6);
      g.fillStyle = '#65605A'; g.font = `500 20px ${MONO}`; g.letterSpacing = '2px';
      g.fillText(`NO ${pad(y.no)} · ${KAT[y.kat].toLocaleUpperCase('tr')}`, 600, 110);
      g.fillStyle = '#141414'; g.font = `650 44px ${SANS}`; g.letterSpacing = '-1.6px';
      const ls = wrap(g, y.baslik, 380, 5); ls.forEach((l, i) => g.fillText(l, 600, 178 + i * 48));
      g.fillStyle = '#141414'; g.font = `600 24px ${SANS}`; g.letterSpacing = '0px';
      g.fillText('Yazıyı oku →', 600, 540); g.fillRect(600, 552, g.measureText('Yazıyı oku →').width, 2);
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
    kesik: new THREE.LineDashedMaterial({ color: '#141414', dashSize: 0.12, gapSize: 0.08, transparent: true, opacity: 0 }),
    kontur: new THREE.LineBasicMaterial({ color: '#F2B300', transparent: true, opacity: 1, depthTest: true })
  };
  const STD_SHADOW = (m) => { m.castShadow = !MOB; m.receiveShadow = !MOB; return m; };
  /* bant: renk dünya-x boyunca akar */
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
  const box = (w, h, dp, mat) => STD_SHADOW(new THREE.Mesh(new THREE.BoxGeometry(w, h, dp), mat));
  const pickables = [];
  const tag = (o, part, extra = {}) => { o.userData.part = part; Object.assign(o.userData, extra); pickables.push(o); return o; };

  /* --- stüdyo zemini + temas gölgesi + gece ışık lekesi --- */
  const studio = new THREE.Mesh(new THREE.CircleGeometry(40, 64), MAT.studio);
  studio.rotation.x = -Math.PI / 2; studio.receiveShadow = !MOB; scene.add(studio);
  const radial = (a0, a1) => { const c = cv(256, 256), g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, a0); r.addColorStop(0.5, a1); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); };
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.5, W * 2), new THREE.MeshBasicMaterial({ map: radial('rgba(0,0,0,.5)', 'rgba(0,0,0,.2)'), transparent: true, depthWrite: false, opacity: 0 }));
  contact.rotation.x = -Math.PI / 2; contact.position.y = 0.003; scene.add(contact);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(L * 2.6, W * 4.2), new THREE.MeshBasicMaterial({ map: radial('rgba(255,205,140,.9)', 'rgba(255,190,120,.25)'), transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.004; scene.add(glow);

  /* --- ölçü çizgileri --- */
  const dims = [];
  function dim(len, label, place) {
    const g = new THREE.Group();
    const pts = [0, 0, 0, len, 0, 0, 0, -0.12, 0, 0, 0.12, 0, len, -0.12, 0, len, 0.12, 0];
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const lineG = new THREE.Group(); lineG.add(new THREE.LineSegments(geo, MAT.hat)); g.add(lineG);
    const el = d.createElement('div'); el.className = 'lbl3'; el.textContent = label;
    const lb = new CSS2DObject(el); lb.position.set(len / 2, 0, 0); g.add(lb);
    place(g); scene.add(g);
    const o = { g, lineG, el, len }; dims.push(o); return o;
  }
  const d480 = dim(L, '480 CM', g => { g.position.set(-L / 2, 0.01, W / 2 + 0.6); g.rotation.x = -Math.PI / 2; });
  const d240 = dim(W, '240 CM', g => { g.position.set(L / 2 + 0.6, 0.01, W / 2); g.rotation.set(-Math.PI / 2, 0, Math.PI / 2); });
  const d295 = dim(H, '295 CM', g => { g.position.set(L / 2 + 0.6, 0, W / 2 + 0.6); g.rotation.set(0, -Math.PI / 4, Math.PI / 2); });
  const rectG = new THREE.BufferGeometry().setFromPoints([[-L / 2, W / 2], [L / 2, W / 2], [L / 2, -W / 2], [-L / 2, -W / 2], [-L / 2, W / 2]].map(([x, z]) => new THREE.Vector3(x, 0.006, z)));
  const rect = new THREE.Line(rectG, MAT.kesik); rect.computeLineDistances(); scene.add(rect);
  const ghostG = new THREE.EdgesGeometry(new THREE.BoxGeometry(L, H, W)); ghostG.translate(0, H / 2, 0);
  const ghostM = new THREE.LineDashedMaterial({ color: '#141414', dashSize: 0.06, gapSize: 0.06, transparent: true, opacity: 0 });
  const ghost = new THREE.LineSegments(ghostG, ghostM); ghost.computeLineDistances(); scene.add(ghost);

  /* --- zemin: kaide + 6 meşe panel --- */
  const cab = new THREE.Group(); scene.add(cab);
  const kaide = tag(box(L, 0.12, W, MAT.kaide), 'zemin'); kaide.geometry.translate(0, 0.06, 0); cab.add(kaide);
  const decks = [];
  for (let i = 0; i < 6; i++) {
    const m = tag(box(L / 6 - 0.006, 0.05, W - 0.004, MAT.mese), 'zemin');
    const uv = m.geometry.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * 0.25 + i * 0.17);
    m.userData.bx = -L / 2 + (i + 0.5) * (L / 6); cab.add(m); decks.push(m);
  }
  /* zemindeki kapak (yazı 03) */
  const Y3 = YAZILAR[2];
  const fcover = tag(new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.0), new THREE.MeshStandardMaterial({ map: floorCoverTex(Y3), roughness: 0.85, transparent: true, opacity: 0 })), 'kapak');
  fcover.castShadow = !MOB; fcover.rotation.order = 'YXZ'; cab.add(fcover);
  let coverOpen = { v: 0 };

  /* --- profiller --- */
  const profs = [];
  const posts = [];
  [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([sx, sz]) => {
    const m = tag(box(P, H, P, MAT.profil), 'profil'); m.geometry.translate(0, H / 2, 0);
    m.position.set(sx * (L / 2 - P / 2), 0, sz * (W / 2 - P / 2)); cab.add(m); posts.push(m); profs.push(m);
  });
  const ring = (y) => {
    const g = new THREE.Group();
    [[L, P, 0, W / 2 - P / 2], [L, P, 0, -W / 2 + P / 2]].forEach(([lx, lz, x, z]) => { const m = tag(box(lx, P, lz, MAT.profil), 'profil'); m.position.set(x, 0, z); g.add(m); profs.push(m); });
    [[L / 2 - P / 2], [-L / 2 + P / 2]].forEach(([x]) => { const m = tag(box(P, P, W - 2 * P, MAT.profil), 'profil'); m.position.set(x, 0, 0); g.add(m); profs.push(m); });
    g.position.y = y; cab.add(g); return g;
  };
  const ringB = ring(BB - P / 2), ringT = ring(H - P / 2);

  /* --- cephe modülleri (12) --- */
  const faces = [
    { n: 4, len: L - 2 * P, c: [0, W / 2], ry: 0 },             // ön  (+z)
    { n: 2, len: W - 2 * P, c: [L / 2, 0], ry: Math.PI / 2 },   // sağ (+x)
    { n: 4, len: L - 2 * P, c: [0, -W / 2], ry: Math.PI },      // arka
    { n: 2, len: W - 2 * P, c: [-L / 2, 0], ry: -Math.PI / 2 }  // sol (-x)
  ];
  const mods = [], mulls = [], rails = [], bands = [];
  const DOOR = 4; // sağ kısa yüz, öne yakın modül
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
      // dikey ara profil (modül sol kenarı, köşe hariç)
      if (k > 0) { const m = tag(box(P * 0.7, H - BB, P * 0.7, MAT.profil), 'profil'); m.geometry.translate(0, (H - BB) / 2, 0); m.position.set(-w / 2, BB, -P / 2); g.add(m); mulls.push(m); profs.push(m); }
      // cam çerçeve rayları
      [BB + 0.015, TB - 0.015].forEach(yy => { const m = tag(box(w, 0.03, 0.045, MAT.profil), 'profil'); m.position.set(0, yy, -0.03); g.add(m); rails.push(m); profs.push(m); });
      // bantlar
      const bb = tag(box(w + 0.002, BB - 0.005, 0.05, MAT.bant), 'bant'); bb.position.set(0, BB / 2, -0.02);
      const bt = tag(box(w + 0.002, H - TB - 0.005, 0.05, MAT.bant), 'bant'); bt.position.set(0, (TB + H) / 2, -0.02);
      const bandG = new THREE.Group(); bandG.add(bb, bt); g.add(bandG); bands.push(bb, bt);
      // cam + panel (pivot)
      const gw = w - 0.07, gh = TB - BB - 0.03;
      const piv = new THREE.Group(); piv.position.set(0, (BB + TB) / 2, -0.03);
      const slot = new THREE.Group(); slot.add(piv); g.add(slot);
      const gm = glassMat();
      const isDoor = i === DOOR;
      let glass, panel = null, poster = null, door = null;
      if (isDoor) {
        door = new THREE.Group(); door.position.x = -gw / 2; piv.add(door);
        glass = tag(new THREE.Mesh(new THREE.BoxGeometry(gw, gh, 0.012), gm), 'kapi', { mod: i }); glass.position.x = gw / 2; glass.renderOrder = 3; door.add(glass);
        const edges = [[0.03, gh, gw / 2 - gw / 2 + 0.015, 0], [0.03, gh, gw - 0.015, 0], [gw, 0.03, gw / 2, gh / 2 - 0.015], [gw, 0.03, gw / 2, -gh / 2 + 0.015]];
        edges.forEach(([ew, eh, x, yy]) => { const m = tag(box(ew, eh, 0.03, MAT.profil), 'kapi', { mod: i }); m.position.set(x, yy, 0); door.add(m); });
        const handle = tag(box(0.025, 0.9, 0.04, MAT.profil), 'kapi', { mod: i }); handle.position.set(gw - 0.12, 0, 0.05); door.add(handle);
        const st = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.48), new THREE.MeshStandardMaterial({ map: posterTex(y), roughness: 0.8, emissive: '#ffffff', emissiveIntensity: 0.1, transparent: true, opacity: 0 }));
        st.material.emissiveMap = st.material.map; st.position.set(gw / 2 - 0.12, 0.05, -0.012); st.rotation.y = 0; door.add(st);
        poster = st; poster.userData.sticker = true;
      } else {
        glass = tag(new THREE.Mesh(new THREE.BoxGeometry(gw, gh, 0.012), gm), 'cam', { mod: i }); glass.renderOrder = 3; piv.add(glass);
        const pm = [MAT.profil, MAT.profil, MAT.profil, MAT.profil, new THREE.MeshStandardMaterial({ map: panelTex(y), roughness: 0.7, metalness: 0.05 }), MAT.profil];
        panel = tag(STD_SHADOW(new THREE.Mesh(new THREE.BoxGeometry(gw, gh, 0.03), pm)), 'cam', { mod: i });
        panel.rotation.y = Math.PI; panel.visible = false; piv.add(panel);
        const ptex = posterTex(y);
        const pmat = new THREE.MeshStandardMaterial({ map: ptex, emissiveMap: ptex, emissive: '#ffffff', emissiveIntensity: 0.12, roughness: 0.85, transparent: true, opacity: 0 });
        poster = tag(new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.266), pmat), 'cam', { mod: i });
        poster.userData.bz = -0.16; poster.position.set(0, 1.48, -0.16); g.add(poster);
      }
      const md = { i, y, g, slot, piv, glass, gm, panel, poster, door, bandG, base, nrm, w, isDoor,
        open: 0, flip: 0, hover: 0, dim: 0, t: 0 };
      g.userData.md = md; mods.push(md);
    }
  });

  /* --- çatı + iç ışık panelleri --- */
  const roof = new THREE.Group(); cab.add(roof);
  const roofM = tag(box(L, 0.05, W, MAT.cati), 'cati'); roofM.position.y = 0.025; roof.add(roofM);
  [-1.2, 1.2].forEach(x => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.6), MAT.isik); m.rotation.x = Math.PI / 2; m.position.set(x, -0.01, 0); roof.add(m); });

  /* --- içerideki pano: Tüm yazılar --- */
  const board = new THREE.Group(); board.position.set(-L / 2 + 0.14, 0, 0); board.rotation.y = Math.PI / 2; board.visible = false; cab.add(board);
  const boardMats = [];
  const bm = (m) => { m.transparent = true; m.opacity = 0; boardMats.push(m); return m; };
  const boardBack = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 2.3), bm(new THREE.MeshStandardMaterial({ color: '#F5F2EC', roughness: 1 })));
  boardBack.position.y = 1.47; board.add(boardBack);
  { const c = cv(1024, 96), g = c.getContext('2d'); g.fillStyle = '#F5F2EC'; g.fillRect(0, 0, 1024, 96);
    g.fillStyle = '#141414'; g.font = `700 54px ${SANS}`; g.letterSpacing = '-2px'; g.fillText('Tüm yazılar', 0, 64);
    g.font = `400 20px ${MONO}`; g.letterSpacing = '2px'; g.fillStyle = '#65605A'; const t = '12 YAZI · ÜRÜN · REHBER · SAHA'; g.fillText(t, 1024 - g.measureText(t).width, 60);
    const hm = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 0.18), bm(new THREE.MeshBasicMaterial({ map: tex(c) })));
    hm.position.set(0, 2.46, 0.002); board.add(hm); }
  const bcovers = YAZILAR.map((y, j) => {
    const col = j % 4, row = Math.floor(j / 4);
    const t = mods[j].poster.material.map;
    const m = tag(new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.59), bm(new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: 0.35, roughness: 0.9 }))), 'pano', { post: j });
    m.position.set(-0.75 + col * 0.5, 2.0 - row * 0.67, 0.004); board.add(m); return m;
  });

  /* --- kamera --- */
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);
  const target = new THREE.Vector3();
  // [p, az°, pol°, r, hedefY]
  const KEYS = [[0, -35, 58, 13, 0.6], [0.8, -26, 48, 12.5, 0.5], [1.3, 0, 7, 11, 0.1], [1.85, 4, 9, 10.6, 0.1], [2.35, 28, 64, 12.5, 1.3], [2.85, 34, 67, 12, 1.35],
    [3.0, 6, 73, 10.4, 1.4], [3.88, 292, 73, 10.4, 1.4], [4.3, 328, 70, 12.2, 1.45], [4.85, 336, 68, 12.2, 1.45], [5.45, 392, 76, 12.4, 1.4], [6, 392, 76, 12.4, 1.4]];
  function camKey(p) {
    let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
    const a = KEYS[i], b = KEYS[i + 1], t0 = cl((p - a[0]) / (b[0] - a[0]));
    const t = a[0] === 3.0 ? sm(t0) : eio(t0);
    return a.map((v, k) => lerp(v, b[k], t));
  }

  /* --- durum --- */
  const S = { p: 0 };
  const st = ScrollTrigger.create({ trigger: '.build', start: 'top top', end: 'bottom bottom' });
  gsap.to(S, { p: 6, ease: 'none', scrollTrigger: { trigger: '.build', start: 'top top', end: 'bottom bottom', scrub: 0.9 } });
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  const drag = { az: 0, pol: 0, on: false };
  let paint = { name: 'Sarı', userFlow: null };
  let nightOverride = null, nightV = 0;
  let inT = { v: 0 }, inside = false, boardA = 0;
  let openMod = -1, hoverKey = null, hoverMod = -1, kbMod = -1;
  let si = -1, ticked = -2, pAtOpen = 0;
  let vw = 1, vh = 1;

  /* --- kontur --- */
  const outlines = new Map();
  const outline = (m) => { if (!outlines.has(m)) { const ls = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 25), MAT.kontur); ls.raycast = () => {}; ls.visible = false; m.add(ls); outlines.set(m, ls); } return outlines.get(m); };
  let lit = [];
  function setOutline(meshes) {
    lit.forEach(m => { outline(m).visible = false; });
    lit = meshes; lit.forEach(m => { outline(m).visible = true; });
  }
  const partMeshes = (key) => {
    if (!key) return [];
    const [part, idx] = key.split(':');
    if (part === 'zemin') return [kaide, ...decks];
    if (part === 'profil') return profs;
    if (part === 'bant') return bands;
    if (part === 'cati') return [roofM];
    if (part === 'kapak') return [fcover];
    if (part === 'kapi') return [mods[DOOR].glass];
    if (part === 'cam') { const md = mods[+idx]; return [md.flip > Math.PI / 2 ? md.panel : md.glass]; }
    if (part === 'pano') return [bcovers[+idx]];
    return [];
  };

  /* --- uygulama: p → sahne --- */
  const tmpV = new THREE.Vector3();
  const intro = { v: 0 };
  function apply(p0, dt) {
    // ölçüler (açılışta kendiliğinden çizilir)
    let p = Math.max(p0, intro.v * 0.75);
    const dimA = Math.max(seg(p, 0.08, 0.3) * (1 - seg(p, 0.95, 1.15)), seg(p, 2.15, 2.35) * (1 - seg(p, 2.85, 3.0)));
    d480.lineG.scale.x = Math.max(0.001, eo(seg(p, 0.12, 0.55)));
    d240.lineG.scale.x = Math.max(0.001, eo(seg(p, 0.3, 0.72)));
    d295.lineG.scale.x = Math.max(0.001, eo(seg(p, 2.25, 2.7)));
    ghostM.opacity = seg(p, 0.45, 0.75) * (1 - seg(p, 0.85, 1.2)) * 0.28; ghost.visible = ghostM.opacity > 0.005;
    MAT.hat.opacity = dimA * 0.85; MAT.kesik.opacity = seg(p, 0.05, 0.4) * (1 - seg(p, 0.85, 1.1)) * 0.6;
    d480.el.style.opacity = dimA * seg(p, 0.4, 0.55); d240.el.style.opacity = dimA * seg(p, 0.6, 0.72);
    d295.el.style.opacity = seg(p, 2.15, 2.35) * (1 - seg(p, 2.85, 3.0)) * seg(p, 2.55, 2.7);
    dims.forEach(o => { o.g.visible = (+o.el.style.opacity > 0.01) || MAT.hat.opacity > 0.01; });
    p = p0;
    // zemin
    const kt = eo(seg(p, 0.8, 1.05)); kaide.scale.y = Math.max(0.001, kt); kaide.visible = kt > 0.001;
    contact.material.opacity = kt * 0.8;
    decks.forEach((m, i) => {
      const t = eo(seg(p, 0.92 + i * 0.07, 1.3 + i * 0.07));
      m.visible = t > 0.001; m.position.set(m.userData.bx, 0.145 + (1 - t) * 0.5, (1 - t) * -2.6);
      m.rotation.x = (1 - t) * -0.25;
    });
    // zemindeki kapak
    const ct = seg(p, 1.45, 1.82), co = coverOpen.v;
    fcover.visible = ct > 0.001; fcover.material.opacity = Math.min(1, ct * 2);
    fcover.position.set(0.55, 0.178 + (1 - eo(ct)) * 1.6 + co * 1.4, 0.05 + co * 0.25);
    fcover.rotation.set(-Math.PI / 2 + co * 0.25, -0.06 + (1 - ct) * 0.5, 0);
    fcover.scale.setScalar(1 + co * 0.12);
    // profiller
    posts.forEach((m, i) => { const t = eo(seg(p, 1.9 + i * 0.06, 2.3 + i * 0.06)); m.scale.y = Math.max(0.001, t); m.visible = t > 0.001; });
    const rb = eo(seg(p, 1.95, 2.3)); ringB.scale.set(Math.max(0.001, rb), 1, Math.max(0.001, rb)); ringB.visible = rb > 0.001;
    const mt = eo(seg(p, 2.05, 2.45)); mulls.forEach(m => { m.scale.y = Math.max(0.001, mt); m.visible = mt > 0.001; });
    rails.forEach(m => { m.scale.x = Math.max(0.001, mt); m.visible = mt > 0.001; });
    const rt = eo(seg(p, 2.3, 2.65)); ringT.position.y = H - P / 2 + (1 - rt) * 1.4; ringT.visible = rt > 0.001;
    // modüller
    mods.forEach(md => {
      const i = md.i;
      const t = eo(seg(p, 2.95 + i * 0.065, 3.17 + i * 0.065)); md.t = t;
      const tb = eo(seg(p, 2.9 + i * 0.065, 3.1 + i * 0.065));
      md.bandG.visible = tb > 0.001; md.bandG.position.y = (1 - tb) * 0.6; md.bandG.scale.y = Math.max(0.001, tb);
      md.slot.visible = t > 0.001;
      md.slot.position.set(0, (1 - t) * 0.55, (1 - t) * 0.9 + md.hover * 0.07 + md.open * 0.05);
      md.slot.rotation.y = (1 - t) * 0.6;
      md.gm.opacity = (0.16 + md.dim * 0.5) * t;
      md.gm.color.setRGB(lerp(0.66, 0.42, md.dim), lerp(0.79, 0.45, md.dim), lerp(0.74, 0.44, md.dim));
      // hover / açılma / çevirme
      const hvT = (hoverMod === i || kbMod === i) && !inside ? 1 : 0;
      md.hover = lerp(md.hover, hvT, 1 - Math.pow(0.0001, dt));
      md.g.position.copy(md.base);
      if (md.isDoor) {
        md.door.rotation.y = -md.open * 1.75;
        md.piv.rotation.y = 0;
      } else {
        md.piv.rotation.y = md.flip + md.open * 1.25;
        md.glass.visible = md.flip < Math.PI / 2;
        md.panel.visible = md.flip >= Math.PI / 2;
      }
      // kapak (vitrin afişi)
      const pm = md.poster.material;
      const tp = md.isDoor ? seg(p, 3.2 + i * 0.065, 3.35 + i * 0.065) : seg(p, 3.03 + i * 0.065, 3.24 + i * 0.065);
      const vis = tp > 0.001 && (md.isDoor || md.flip < Math.PI / 2 || md.open > 0.01);
      md.poster.visible = vis;
      pm.opacity = Math.min(1, tp * 2.2);
      const em = lerp(0.12, 0.95, nightV) + md.hover * 0.25 + md.open * 0.3;
      pm.emissiveIntensity = em * (1 - md.dim * 0.85);
      const pc = 1 - md.dim * 0.72; pm.color.setRGB(pc, pc, pc);
      if (!md.isDoor) {
        md.poster.position.set(0, 1.48 + (1 - back(tp)) * 1.1 + md.open * 0.06, -0.16 + md.hover * 0.1 + md.open * 0.78);
        md.poster.scale.setScalar(1 + md.open * 0.22 + md.hover * 0.03);
        md.poster.rotation.x = md.open * -0.06;
      }
    });
    // bant boyası
    const fl = seg(p, 3.95, 4.5);
    bandU.uFlow.value = paint.userFlow ?? (-3.4 + fl * 6.8);
    // çatı
    const rf = eo(seg(p, 4.3, 4.75)); roof.visible = rf > 0.001; roof.position.y = H + (1 - rf) * 2.4;
    // gece
    const nScroll = sm(seg(p, 4.95, 5.45));
    const nT = nightOverride ?? nScroll;
    nightV = lerp(nightV, nT, 1 - Math.pow(0.02, dt));
    const n = nightV;
    scene.background.copy(BG_D).lerp(BG_N, n); scene.fog.color.copy(scene.background);
    MAT.studio.color.set('#E2E0DB').lerp(STUDIO_N, n);
    scene.environmentIntensity = lerp(0.9, 0.16, n);
    hemi.intensity = lerp(0.45, 0.03, n); sun.intensity = lerp(1.7, 0.06, n);
    inL.forEach(l => { l.intensity = n * 16 * rf; });
    MAT.isik.emissiveIntensity = n * 2.4;
    bandU.uGlow.value = n * 0.22;
    glow.material.opacity = n * 0.7 * rf;
    stage.classList.toggle('night', n > 0.6);
    // pano
    boardA = lerp(boardA, inside ? 1 : 0, 1 - Math.pow(0.004, dt));
    board.visible = boardA > 0.01 && (inside || inT.v > 0.01); boardMats.forEach(m => { m.opacity = boardA; });
  }

  /* --- kamera hesabı --- */
  const inPos = [new THREE.Vector3(), new THREE.Vector3(4.8, 1.62, 0.57), new THREE.Vector3(1.55, 1.55, 0.3)];
  const inTgt = new THREE.Vector3(-L / 2, 1.45, 0);
  function placeCam(p, dt) {
    const [, az0, pol0, r0, ty] = camKey(p);
    const free = p > 5.45;
    if (!drag.on && !free) { drag.az = lerp(drag.az, 0, 1 - Math.pow(0.05, dt)); drag.pol = lerp(drag.pol, 0, 1 - Math.pow(0.05, dt)); }
    ptr.sx = lerp(ptr.sx, ptr.x, 1 - Math.pow(0.02, dt)); ptr.sy = lerp(ptr.sy, ptr.y, 1 - Math.pow(0.02, dt));
    const az = (az0 + drag.az + ptr.sx * 7) * RAD;
    const pol = cl(pol0 + drag.pol + ptr.sy * 3.5, 4, 86) * RAD;
    const asp = vw / vh;
    const r = r0 * Math.pow(Math.max(1, 1.3 / asp), 0.82);
    target.set(0, ty, 0);
    const pos = new THREE.Vector3(Math.sin(az) * Math.sin(pol), Math.cos(pol), Math.cos(az) * Math.sin(pol)).multiplyScalar(r).add(target);
    let fov = 30;
    const t = inT.v;
    if (t > 0) {
      inPos[0].copy(pos);
      const a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
      pos.set(0, 0, 0).addScaledVector(inPos[0], a).addScaledVector(inPos[1], b).addScaledVector(inPos[2], c);
      tmpV.copy(inTgt); tmpV.z += ptr.sx * 0.9; tmpV.y += ptr.sy * -0.4;
      target.lerp(tmpV, eio(t));
      fov = lerp(30, MOB ? 70 : 56, eio(t));
    }
    camera.position.copy(pos); camera.lookAt(target);
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    // sahneyi kartların yanına kaydır
    const desk = vw >= 860;
    const sx = desk ? 0.1 * sm(seg(p, 0.55, 1.0)) * (1 - t) : 0;
    const sy = (!desk ? 0.17 : 0.13 * (1 - sm(seg(p, 0.4, 0.9)))) * (1 - t);
    camera.setViewOffset(vw, vh, -sx * vw, sy * vh, vw, vh);
  }

  /* --- aşama arayüzü --- */
  const steps = $$('.step'), railB = $$('.rail button'), tick = $('.tick'), tkM = $('.tk-m'), tkT = $('.tk-t');
  const kb = $('.kb');
  const stageOf = p => p < 0.75 ? 0 : p < 1.85 ? 1 : p < 2.85 ? 2 : p < 3.9 ? 3 : p < 4.9 ? 4 : 5;
  // klavye düğmeleri
  const kbCover = d.createElement('button'); kbCover.type = 'button'; kbCover.textContent = 'Zemindeki kapağı kaldır: ' + Y3.baslik;
  kbCover.addEventListener('click', toggleCover); kb.appendChild(kbCover);
  const kbMods = mods.map(md => {
    const b = d.createElement('button'); b.type = 'button';
    b.textContent = md.isDoor ? 'Kapıyı aç ve içeri gir: tüm yazılar panosu' : `Cam ${pad(md.y.no)} · ${KAT[md.y.kat]}: ${md.y.baslik}`;
    if (!md.isDoor) b.setAttribute('aria-describedby', 'kb-help');
    b.addEventListener('click', () => md.isDoor ? enter() : toggleOpen(md.i));
    b.addEventListener('keydown', e => { if (!md.isDoor && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); flipTo(md, md.flip > Math.PI / 2 ? 0 : Math.PI); } });
    b.addEventListener('focus', () => { kbMod = md.i; faceMod(md); showTipFor(md); });
    b.addEventListener('blur', () => { kbMod = -1; hideTip(); });
    kb.appendChild(b); return b;
  });
  function syncStage(p) {
    const s = stageOf(p);
    if (s !== si) {
      si = s;
      steps.forEach(el => el.classList.toggle('on', +el.dataset.s === s));
      railB.forEach(b => { if (+b.dataset.go === s) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      kbCover.hidden = s < 1 || s > 2;
      kbMods.forEach(b => { b.hidden = s < 3; });
      if (s < 5) nightOverride = null;
      syncDn();
    }
    if (s === 3) {
      const n = mods.filter(m => m.t > 0.6).length;
      if (n !== ticked) {
        ticked = n;
        const md = mods[Math.max(0, n - 1)];
        tkM.textContent = n ? `Cam ${pad(n)} / 12 · ${KAT[md.y.kat]}` : 'Cam 00 / 12';
        tkT.textContent = n ? md.y.baslik : 'Camlar takılıyor…';
        tick.classList.remove('flash'); void tick.offsetWidth; tick.classList.add('flash');
      }
    }
    if (openMod >= 0 || coverOpen.v > 0.5) { if (Math.abs(p - pAtOpen) > 0.18) closeCard(); }
  }
  railB.forEach(b => b.addEventListener('click', () => {
    const k = +b.dataset.go, tp = k === 5 ? 5.7 : k + 0.55;
    scrollTo(st.start + (st.end - st.start) * (tp / 6));
  }));

  /* --- bant renkleri --- */
  const sws = $$('.sw button');
  sws.forEach(b => b.addEventListener('click', () => {
    sws.forEach(x => x.setAttribute('aria-pressed', x === b));
    const c = new THREE.Color(b.dataset.c); paint.name = b.dataset.n;
    if (S.p < 4.5) { bandU.uTo.value.copy(c); return; }
    bandU.uFrom.value.copy(bandU.uTo.value); bandU.uTo.value.copy(c);
    const o = { v: -3.4 }; paint.userFlow = -3.4;
    gsap.to(o, { v: 3.4, duration: 1.3, ease: 'power2.inOut', onUpdate: () => { paint.userFlow = o.v; }, onComplete: () => { paint.userFlow = null; bandU.uFrom.value.set('#161616'); } });
  }));

  /* --- gün / gece --- */
  const dn = $('.dn'), dnT = $('.dn-t');
  function syncDn() { const on = (nightOverride ?? (S.p > 5.2 ? 1 : 0)) > 0.5; dn.setAttribute('aria-pressed', on); dnT.textContent = on ? 'Işıklar açık' : 'Işıklar kapalı'; }
  dn.addEventListener('click', () => { const on = dn.getAttribute('aria-pressed') === 'true'; nightOverride = on ? 0 : 1; syncDn(); });

  /* --- süzgeç → camlar --- */
  onFilter = (f) => { mods.forEach(md => { md.dimT = (f === 'all' || md.y.kat === f) ? 0 : 1; }); bcovers.forEach((m, j) => { m.userData.dimT = (f === 'all' || YAZILAR[j].kat === f) ? 0 : 1; }); };
  onFilter(FILTER);

  /* --- yazı kartı --- */
  const pc = $('.pcard'), pcImg = $('.pc-img img', pc), pcM = $('.pc-m', pc), pcT = $('.pc-t', pc), pcX = $('.pc-x2', pc), pcGo = $('.pc-go', pc);
  function showCard(y) {
    pcImg.src = '../ortak/img/' + y.img; pcImg.alt = '';
    pcM.innerHTML = `<span>No ${pad(y.no)}</span><span>${KAT[y.kat]}</span><span>${y.tarih} · ${y.dk} dk</span>${y.ornek ? '<span class="ornek">Örnek</span>' : ''}`;
    pcT.textContent = y.baslik; pcX.textContent = y.ozet;
    pcGo.dataset.k = `${pad(y.no)} · ${KAT[y.kat]}`; pcGo.dataset.title = y.baslik;
    const was = pc.hidden; pc.hidden = false; stage.classList.add('pc-open');
    if (was) gsap.fromTo(pc, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out' });
    pAtOpen = S.p;
  }
  function hideCardEl() { if (pc.hidden) return; gsap.to(pc, { opacity: 0, y: 16, duration: 0.3, ease: 'power2.in', onComplete: () => { pc.hidden = true; } }); stage.classList.remove('pc-open'); }
  function toggleOpen(i) {
    const md = mods[i]; if (md.t < 0.9) return;
    if (openMod === i) { closeCard(); return; }
    closeCard(true);
    openMod = i; gsap.to(md, { open: 1, duration: 0.9, ease: 'expo.out' });
    showCard(md.y);
  }
  function toggleCover() {
    if (coverOpen.v > 0.5) { closeCard(); return; }
    closeCard(true);
    gsap.to(coverOpen, { v: 1, duration: 0.9, ease: 'expo.out' });
    showCard(Y3);
  }
  function closeCard(keepEl) {
    if (openMod >= 0) { gsap.to(mods[openMod], { open: 0, duration: 0.7, ease: 'expo.inOut' }); openMod = -1; }
    if (coverOpen.v > 0) gsap.to(coverOpen, { v: 0, duration: 0.7, ease: 'expo.inOut' });
    if (!keepEl) hideCardEl();
  }
  $('.pc-x', pc).addEventListener('click', () => closeCard());
  function flipTo(md, a) { gsap.to(md, { flip: a, duration: 0.8, ease: 'back.out(1.4)' }); }

  /* --- içeri gir / çık --- */
  const insideEl = $('.inside'), inX = $('.in-x'), inLinks = $('.in-links');
  YAZILAR.forEach(y => { const a = d.createElement('a'); a.href = 'yazi.html'; a.dataset.t = ''; a.dataset.k = `${pad(y.no)} · ${KAT[y.kat]}`; a.dataset.title = y.baslik; a.textContent = `${pad(y.no)} · ${y.baslik}`; inLinks.appendChild(a); });
  function enter() {
    if (inside || mods[DOOR].t < 0.9) return;
    closeCard(); inside = true; hideTip(); setOutline([]);
    if (lenis) lenis.stop(); else d.body.style.overflow = 'hidden';
    stage.classList.add('inn'); insideEl.hidden = false;
    const md = mods[DOOR];
    gsap.timeline().to(md, { open: 1, duration: 0.8, ease: 'power2.inOut' }).to(inT, { v: 1, duration: 1.8, ease: 'power2.inOut' }, 0.35);
    setTimeout(() => inX.focus({ preventScroll: true }), 400);
  }
  function exit() {
    if (!inside) return;
    inside = false; insideEl.hidden = true; stage.classList.remove('inn');
    const md = mods[DOOR];
    gsap.timeline({ onComplete: () => { if (lenis) lenis.start(); else d.body.style.overflow = ''; } })
      .to(inT, { v: 0, duration: 1.4, ease: 'power2.inOut' }).to(md, { open: 0, duration: 0.7, ease: 'power2.inOut' }, '-=.5');
    kbMods[DOOR].focus({ preventScroll: true });
  }
  inX.addEventListener('click', exit);
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (inside) exit(); else if (openMod >= 0 || coverOpen.v > 0) closeCard(); } });

  /* --- etiket (tip) --- */
  const tip = $('.tip'), tipK = $('.tip-k', tip), tipT = $('.tip-t', tip);
  const tipXY = (x, y) => { const tw = tip.offsetWidth; const nx = x + 18 + tw > vw - 12 ? x - tw - 18 : x + 18; tip.style.transform = `translate3d(${nx}px,${y + 18}px,0)`; };
  function tipFor(key) {
    const [part, idx] = key.split(':');
    switch (part) {
      case 'zemin': return ['Zemin · meşe · 17 cm', ''];
      case 'profil': return ['Profil · RAL 9005 · 6 × 6 cm', ''];
      case 'bant': return [`Bant · ${paint.name}` + (S.p > 4.5 ? ' · tıklayın' : ''), ''];
      case 'cati': return ['Çatı paneli', ''];
      case 'kapak': return [`Yazı ${pad(Y3.no)} · ${KAT[Y3.kat]} · tıklayın`, Y3.baslik];
      case 'kapi': return ['Kapı · tıklayın', 'İçeri girin: tüm yazılar'];
      case 'cam': { const md = mods[+idx]; return [`${md.flip > Math.PI / 2 ? 'Panel' : 'Cam'} · 112 cm modül · ${pad(md.y.no)}/12`, md.y.baslik]; }
      case 'pano': { const y = YAZILAR[+idx]; return [`${pad(y.no)} · ${KAT[y.kat]} · oku`, y.baslik]; }
    }
    return ['', ''];
  }
  function showTip(key, x, y) { const [k, t] = tipFor(key); tipK.textContent = k; tipT.textContent = t; tip.classList.add('on'); tipXY(x, y); }
  function hideTip() { tip.classList.remove('on'); }
  function showTipFor(md) {
    md.g.getWorldPosition(tmpV); tmpV.y = 1.6; tmpV.project(camera);
    showTip('cam:' + md.i, (tmpV.x * 0.5 + 0.5) * vw, (-tmpV.y * 0.5 + 0.5) * vh);
    setOutline(partMeshes(md.isDoor ? 'kapi' : 'cam:' + md.i));
  }
  function faceMod(md) {
    if (S.p < 5.45) return;
    const want = Math.atan2(md.nrm.x, md.nrm.z) / RAD;
    const base = camKey(S.p)[1];
    let dlt = ((want - (base + drag.az)) % 360 + 540) % 360 - 180;
    gsap.to(drag, { az: drag.az + dlt * 0.85, duration: 1.1, ease: 'expo.out' });
  }

  /* --- işaretçi: parallaks, seçim, sürükleme --- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const shown = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
  const avail = (o) => {
    const u = o.userData, p = S.p;
    if (inside) return u.part === 'pano';
    switch (u.part) {
      case 'zemin': return p > 1.3;
      case 'kapak': return p > 1.75 && p < 3.0;
      case 'profil': return p > 2.3;
      case 'cam': return mods[u.mod].t > 0.9;
      case 'kapi': return mods[DOOR].t > 0.9;
      case 'bant': return p > 3.9;
      case 'cati': return p > 4.8;
      default: return false;
    }
  };
  function pick(x, y) {
    const r = host.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(pickables, false);
    for (const h of hits) { if (shown(h.object) && avail(h.object)) { const u = h.object.userData; return u.part + (u.mod != null ? ':' + u.mod : u.post != null ? ':' + u.post : ''); } if (h.object.userData.part && shown(h.object) && !['cam', 'kapak'].includes(h.object.userData.part)) return null; }
    return null;
  }
  let down = null, lastMove = null, pickQ = false;
  host.addEventListener('pointermove', e => {
    const r = host.getBoundingClientRect();
    ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    lastMove = e;
    if (down) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!down.mode && Math.hypot(dx, dy) > 6) {
        const camPart = down.key && down.key.startsWith('cam:');
        down.mode = camPart && Math.abs(dx) > Math.abs(dy) ? 'flip' : 'orbit';
        if (down.mode === 'orbit') { drag.on = true; host.classList.add('drag'); }
        try { host.setPointerCapture(e.pointerId); } catch (er) {}
      }
      if (down.mode === 'orbit' && !inside) {
        drag.az = down.az - dx * 0.28;
        drag.pol = cl(down.pol - dy * 0.12, -24, 12);
      } else if (down.mode === 'flip') {
        const md = mods[+down.key.split(':')[1]];
        md.flip = cl(down.flip + dx * 0.011 * (down.flip > 1 ? 1 : 1), 0, Math.PI);
      }
      return;
    }
    if (!pickQ) { pickQ = true; requestAnimationFrame(doHover); }
  }, { passive: true });
  function doHover() {
    pickQ = false; if (!lastMove || down) return;
    const key = fine ? pick(lastMove.clientX, lastMove.clientY) : null;
    if (key !== hoverKey) {
      hoverKey = key; setOutline(partMeshes(key));
      hoverMod = key && key.startsWith('cam:') ? +key.split(':')[1] : -1;
      bcovers.forEach((m, j) => { m.userData.hv = key === 'pano:' + j ? 1 : 0; });
      host.classList.toggle('pick', !!key && !['zemin', 'profil', 'cati'].includes(key.split(':')[0]));
    }
    if (key) { const r = host.getBoundingClientRect(); showTip(key, lastMove.clientX - r.left, lastMove.clientY - r.top); } else hideTip();
  }
  host.addEventListener('pointerleave', () => { ptr.x = 0; ptr.y = 0; if (!down) { hoverKey = null; hoverMod = -1; setOutline([]); hideTip(); host.classList.remove('pick'); } });
  host.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    const key = pick(e.clientX, e.clientY);
    const md = key && key.startsWith('cam:') ? mods[+key.split(':')[1]] : null;
    down = { x: e.clientX, y: e.clientY, key, mode: null, az: drag.az, pol: drag.pol, flip: md ? md.flip : 0 };
  });
  const up = (e, cancel) => {
    if (!down) return;
    const dn0 = down; down = null; drag.on = false; host.classList.remove('drag');
    if (dn0.mode === 'flip') { const md = mods[+dn0.key.split(':')[1]]; flipTo(md, md.flip > Math.PI / 2 ? Math.PI : 0); return; }
    if (dn0.mode || cancel) return;
    click(dn0.key);
  };
  host.addEventListener('pointerup', e => up(e));
  host.addEventListener('pointercancel', e => up(e, true));
  function click(key) {
    if (!key) { if (openMod >= 0 || coverOpen.v > 0.5) closeCard(); return; }
    const [part, idx] = key.split(':');
    if (part === 'cam') toggleOpen(+idx);
    else if (part === 'kapak') toggleCover();
    else if (part === 'kapi') enter();
    else if (part === 'pano') goPost(YAZILAR[+idx]);
    else if (part === 'bant' && S.p > 4.5) { const cur = sws.findIndex(b => b.getAttribute('aria-pressed') === 'true'); sws[(cur + 1) % sws.length].click(); showTip(key, ...tipPos()); }
  }
  const tipPos = () => { const r = host.getBoundingClientRect(); return lastMove ? [lastMove.clientX - r.left, lastMove.clientY - r.top] : [vw / 2, vh / 2]; };

  /* --- boyut + döngü --- */
  const size = () => {
    vw = stage.clientWidth; vh = stage.clientHeight; if (!vw || !vh) return;
    renderer.setSize(vw, vh, false); css2.setSize(vw, vh);
    camera.aspect = vw / vh; camera.updateProjectionMatrix();
  };
  new ResizeObserver(size).observe(stage); size();
  let vis = true, raf = 0, last = performance.now();
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const p = S.p;
    mods.forEach(md => { md.dim = lerp(md.dim, md.dimT || 0, 1 - Math.pow(0.003, dt)); });
    bcovers.forEach(m => { const u = m.userData; u.d = lerp(u.d || 0, u.dimT || 0, 1 - Math.pow(0.003, dt)); u.h = lerp(u.h || 0, u.hv || 0, 1 - Math.pow(0.001, dt)); m.scale.setScalar(1 + u.h * 0.07); m.position.z = 0.004 + u.h * 0.04; const c = 1 - u.d * 0.7; m.material.color.setRGB(c, c, c); });
    syncStage(p);
    apply(p, dt);
    placeCam(p, dt);
    renderer.render(scene, camera);
    css2.render(scene, camera);
  }
  const startLoop = () => { if (!raf && vis && !d.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const stopLoop = () => { cancelAnimationFrame(raf); raf = 0; };
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; vis ? startLoop() : stopLoop(); }).observe(stage);
  d.addEventListener('visibilitychange', () => { d.hidden ? stopLoop() : startLoop(); });
  renderer.compile(scene, camera);
  startLoop();
  stage.classList.add('ready');
  ScrollTrigger.refresh();
  // açılış: başlık satırları
  gsap.to(intro, { v: 1, duration: 2.4, ease: 'power2.inOut', delay: 0.3 });
  gsap.from('.s0 h1 .ln > span', { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.08, delay: 0.2 });
  window.__k17s = { S, mods, camera, scene, st, lenis, goP: (p) => { const y = st.start + (st.end - st.start) * (p / 6); if (lenis) lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y); } };
}

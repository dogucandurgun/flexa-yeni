/* Konsept 13 — Canlı bento. Hareket yalnız html.m varken (JS + GSAP + reduce değil). */
const d = document, root = d.documentElement;
const hasG = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
if (!hasG) root.classList.remove('m');
const M = root.classList.contains('m') && hasG;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
window.__b = 1;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (s, c = d) => c.querySelector(s);
const $$ = (s, c = d) => [...c.querySelectorAll(s)];
const hasFlip = hasG && typeof window.Flip !== 'undefined';
if (hasG) gsap.registerPlugin(ScrollTrigger, ...(hasFlip ? [Flip] : []));

/* ---------- Lenis ---------- */
if (M && typeof window.Lenis !== 'undefined') {
  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ---------- Açılış ---------- */
const tiles = $$('[data-tile]');
if (M) {
  const tl = gsap.timeline({ delay: 0.1 });
  tl.from('.hero h1 .ln > span', { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: 0.08 })
    .from('[data-in]', { y: 16, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.07 }, '-=1');
  // karolar: görünenler sırayla, gerisi kaydırınca gruplar halinde
  gsap.set(tiles, { opacity: 0, scale: 0.92, y: 40, transformOrigin: '50% 60%' });
  ScrollTrigger.batch(tiles, {
    start: 'top 92%', once: true,
    onEnter: batch => gsap.to(batch, {
      opacity: 1, scale: 1, y: 0, duration: 1.15, ease: 'expo.out', stagger: 0.085,
      delay: batch.some(t => t.getBoundingClientRect().top < innerHeight) && performance.now() < 2500 ? 0.35 : 0,
      clearProps: 'transform,transformOrigin',
      onStart() { batch.forEach(t => { const tt = $('.tl > span', t); if (tt) gsap.from(tt, { yPercent: 105, duration: 1.1, ease: 'expo.out', delay: 0.25 }); }); }
    })
  });
  // hafif parallaks: yazı görselleri karonun içinde kayar
  $$('.t-post .t-media').forEach(m => {
    gsap.fromTo(m, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: m.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  gsap.fromTo('.end-img img', { xPercent: 6 }, { xPercent: -4, ease: 'none', scrollTrigger: { trigger: '.end-card', start: 'top bottom', end: 'bottom top', scrub: true } });
} else {
  root.classList.remove('m');
}

/* ---------- Kenar ışığı + mıknatıs ---------- */
if (fine) {
  tiles.forEach(t => t.addEventListener('pointermove', e => {
    const r = t.getBoundingClientRect();
    t.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    t.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true }));
}
if (M && fine) {
  $$('.mag').forEach(el => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.3); yTo((e.clientY - r.top - r.height / 2) * 0.4);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
  // sarı karo: ok imleci izler
  const yel = $('.t-yel'), arr = $('.yel-arr');
  const ax = gsap.quickTo(arr, 'x', { duration: 0.7, ease: 'power3' });
  const ay = gsap.quickTo(arr, 'y', { duration: 0.7, ease: 'power3' });
  yel.addEventListener('pointermove', e => {
    const r = yel.getBoundingClientRect(), a = arr.getBoundingClientRect();
    const cx = a.left - (gsap.getProperty(arr, 'x') || 0) + a.width / 2, cy = a.top - (gsap.getProperty(arr, 'y') || 0) + a.height / 2;
    const dx = e.clientX - cx, dy = e.clientY - cy;
    ax(gsap.utils.clamp(-r.width * 0.55, 8, dx * 0.55)); ay(gsap.utils.clamp(-8, r.height * 0.5, dy * 0.55));
  });
  yel.addEventListener('pointerleave', () => { ax(0); ay(0); });
}

/* ---------- Yazı karoları: üstüne gelince özet alttan açılır ---------- */
const lift = () => $$('.t-post').forEach(p => {
  const ex = $('.t-ex', p), go = $('.t-go', p);
  const h = ex.offsetHeight + (go.offsetParent ? go.offsetHeight + 10 : 0) + 10;
  p.style.setProperty('--lift', h + 'px');
});
lift(); addEventListener('resize', lift);
d.fonts && d.fonts.ready.then(lift);

/* ---------- Sayı: 0 → 240 ---------- */
const nv = $('.num-v');
if (M) {
  const o = { v: 0 }; nv.textContent = '0';
  ScrollTrigger.create({
    trigger: '.t-num', start: 'top 85%', once: true,
    onEnter: () => {
      gsap.to(o, { v: 240, duration: 2, ease: 'expo.out', delay: 0.3, onUpdate: () => { nv.textContent = Math.round(o.v); } });
      gsap.from('.num-bars span', { scaleX: 0, duration: 1.4, ease: 'expo.out', stagger: 0.1, delay: 0.5 });
    }
  });
}

/* ---------- Renk karosu ---------- */
{
  const tile = $('.t-col'), imgs = $$('.col-imgs img', tile), sws = $$('.sw button', tile), nm = $('.col-name', tile);
  let cur = 0, timer = 0, hold = false, seen = false;
  const go = (i, user) => {
    if (i === cur) return;
    imgs.forEach((im, k) => im.classList.toggle('on', k === i));
    if (M) gsap.fromTo(imgs[i], { scale: 1.05 }, { scale: 1, duration: 1.4, ease: 'expo.out' });
    sws.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    nm.textContent = imgs[i].dataset.n;
    cur = i;
    if (user) restart();
  };
  const restart = () => { clearInterval(timer); if (!RM && seen && !hold) timer = setInterval(() => go((cur + 1) % imgs.length), 3200); };
  sws.forEach((b, k) => b.addEventListener('click', () => go(k, true)));
  tile.addEventListener('pointerenter', () => { hold = true; clearInterval(timer); });
  tile.addEventListener('pointerleave', () => { hold = false; restart(); });
  tile.addEventListener('focusin', () => { hold = true; clearInterval(timer); });
  tile.addEventListener('focusout', () => { hold = false; restart(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { imgs.forEach(im => im.loading = 'eager'); restart(); } else clearInterval(timer); }).observe(tile);
}

/* ---------- Bülten (taslak) ---------- */
{
  const f = $('.news-f'), msg = $('.news-msg'), inp = $('#mail');
  f.addEventListener('submit', e => {
    e.preventDefault();
    if (!inp.value.trim() || !inp.checkValidity()) { msg.classList.remove('ok'); msg.textContent = 'Geçerli bir e-posta yazın.'; inp.focus(); return; }
    msg.classList.add('ok'); msg.textContent = 'Taslak: gönderim yok. Teşekkürler!';
    if (M) gsap.from(msg, { y: 8, opacity: 0, duration: 0.6, ease: 'expo.out' });
  });
}

/* ---------- Süzgeç (Flip) ---------- */
{
  const bar = $('.filters'), bento = $('.bento'), posts = $$('.t-post'), cnt = $('#count');
  const names = { all: 'Tüm yazılar', urun: 'Ürün', rehber: 'Rehber', saha: 'Saha' };
  bar.hidden = false;
  $$('.pill', bar).forEach(b => b.addEventListener('click', () => {
    const f = b.dataset.f;
    if (bento.dataset.f === f) return;
    $$('.pill', bar).forEach(x => x.setAttribute('aria-pressed', x === b));
    const state = M && hasFlip ? Flip.getState(tiles, { props: 'opacity' }) : null;
    bento.dataset.f = f;
    posts.forEach(p => { p.hidden = !(f === 'all' || p.dataset.cat === f); });
    const n = posts.filter(p => !p.hidden).length;
    cnt.textContent = `${names[f]}: ${n} yazı gösteriliyor`;
    lift();
    if (state) {
      Flip.from(state, {
        duration: 0.9, ease: 'expo.inOut', absolute: true, stagger: 0.02, nested: true, prune: true,
        onEnter: els => gsap.fromTo(els, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.8, ease: 'expo.out', delay: 0.25 }),
        onLeave: els => gsap.to(els, { opacity: 0, scale: 0.85, duration: 0.45, ease: 'power2.in' }),
        onComplete: () => ScrollTrigger.refresh()
      });
    } else if (hasG) ScrollTrigger.refresh();
  }));
}

/* ---------- 3D kabin ---------- */
const DIMS = { 240: '240', 480: '480', 600: '600' };
const cabTile = $('.t-cab'), stage = $('#stage'), fb = $('.cab-fb'), cap = $('.cap-in');
const szs = $$('.sz', cabTile), ind = $('.sz-ind', cabTile);
let viewer = null, L = 480;
const moveInd = (instant) => {
  const b = szs.find(x => x.getAttribute('aria-pressed') === 'true');
  const pr = b.parentElement.getBoundingClientRect(), r = b.getBoundingClientRect();
  ind.style.transition = instant ? 'none' : '';
  ind.style.width = r.width + 'px';
  ind.style.transform = `translateX(${r.left - pr.left}px)`;
};
root.classList.add('sz-ready'); moveInd(true);
addEventListener('resize', () => moveInd(true));
d.fonts && d.fonts.ready.then(() => moveInd(true));

const setCap = (n) => {
  const t = `FLEXA ${n} · ${DIMS[n]} × 240 × 295 CM`;
  if (M) gsap.timeline().to(cap, { yPercent: -110, duration: 0.3, ease: 'power2.in' }).add(() => { cap.textContent = t; }).fromTo(cap, { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: 'expo.out' });
  else cap.textContent = t;
};
szs.forEach(b => b.addEventListener('click', () => {
  const n = +b.dataset.l; if (n === L) return;
  szs.forEach(x => x.setAttribute('aria-pressed', x === b)); moveInd();
  const prev = L; L = n; setCap(n);
  if (viewer) viewer.boy(n, prev);
  else { fb.src = `../ortak/img/boy-${n}.webp`; fb.alt = `FLEXA ${n} modüler kabin, yandan görünüş`; }
}));

function webgl() { try { const c = d.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } }
if (webgl()) {
  let started = false, vis = false;
  new IntersectionObserver(([e]) => {
    vis = e.isIntersecting;
    if (vis && !started) { started = true; kur().catch(err => { console.warn('3D yüklenemedi, görsel yedek kullanılıyor.', err); }); }
    if (viewer) viewer.gorunur(vis);
  }, { rootMargin: '200px' }).observe(stage);

  async function kur() {
    const [THREE, { GLTFLoader }, { MeshoptDecoder }, { OrbitControls }, { RoomEnvironment }] = await Promise.all([
      import('three'), import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js'),
      import('three/addons/controls/OrbitControls.js'), import('three/addons/environments/RoomEnvironment.js')
    ]);
    const RAD = Math.PI / 180, FLOOR = 0.172, IC_PAY = 0.18;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    const canvas = renderer.domElement; canvas.setAttribute('aria-hidden', 'true');
    stage.appendChild(canvas);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.9;
    const sun = new THREE.DirectionalLight(0xfff6ea, 1.5); sun.position.set(-1.5, 9, 2.5);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 25 });
    scene.add(sun, sun.target, new THREE.HemisphereLight(0xffffff, 0xd9d3c9, 0.35));
    const inL = new THREE.PointLight(0xffe7c8, 3.4, 7, 1.6); inL.position.set(0, 2.1, 0.1); scene.add(inL);

    const catcher = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.12, depthWrite: false }));
    catcher.rotation.x = -Math.PI / 2; catcher.receiveShadow = true; scene.add(catcher);
    const gc = d.createElement('canvas'); gc.width = gc.height = 128;
    const g2 = gc.getContext('2d'), rg = g2.createRadialGradient(64, 64, 0, 64, 64, 64);
    rg.addColorStop(0, 'rgba(0,0,0,.55)'); rg.addColorStop(.55, 'rgba(0,0,0,.22)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g2.fillStyle = rg; g2.fillRect(0, 0, 128, 128);
    const contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, opacity: 0.7, depthWrite: false }));
    contact.rotation.x = -Math.PI / 2; contact.position.y = 0.002; scene.add(contact);

    const glass = new THREE.MeshPhysicalMaterial({ color: 0xdfeae6, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, flatShading: true, envMapIntensity: 1.8, specularIntensity: 1, ior: 1.5 });
    glass.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
        float camFr = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 4.0);
        diffuseColor.a = mix(diffuseColor.a, 0.5, camFr);
        #include <opaque_fragment>`);
    };
    const MAT = {
      profil: new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.42, metalness: 0.6, flatShading: true }),
      ic: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.55, metalness: 0.4, flatShading: true }),
      zemin: new THREE.MeshStandardMaterial({ color: 0xd9c3a5, roughness: 0.6 })
    };

    const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
    const controls = new OrbitControls(camera, canvas);
    controls.enableZoom = false; controls.enablePan = false;
    controls.enableDamping = true; controls.dampingFactor = 0.08; controls.rotateSpeed = 0.7;
    controls.minPolarAngle = 55 * RAD; controls.maxPolarAngle = 86 * RAD;
    controls.autoRotate = !RM; controls.autoRotateSpeed = 0.6;
    canvas.style.touchAction = 'pan-y';
    let dirty = true, raf = 0, gor = vis, anim = 0;
    controls.addEventListener('start', () => { controls.autoRotate = false; run(); });
    controls.addEventListener('end', () => { if (!RM) controls.autoRotate = true; run(); });
    controls.addEventListener('change', () => { dirty = true; });

    const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
    const cache = new Map();
    const model = n => {
      if (!cache.has(n)) cache.set(n, loader.loadAsync(`../ortak/3d/flexa-${n}.glb`).then(gl => {
        const kok = gl.scene;
        for (const c of [...kok.children]) {
          if (c.name.startsWith('zemin')) { c.visible = false; continue; }
          c.traverse(o => {
            if (!o.isMesh) return;
            const mn = o.material.name || '';
            if (mn.includes('Cam')) { o.material = glass; o.renderOrder = 2; }
            else { o.material = mn.includes('Ic') ? MAT.ic : MAT.profil; o.castShadow = true; o.receiveShadow = true; }
          });
        }
        const kb = new THREE.Box3().setFromObject(kok), c = kb.getCenter(new THREE.Vector3());
        kok.position.set(-c.x, 0, -c.z);
        const z = new THREE.Mesh(new THREE.PlaneGeometry(kb.max.x - kb.min.x - IC_PAY, kb.max.z - kb.min.z - IC_PAY), MAT.zemin);
        z.rotation.x = -Math.PI / 2; z.position.set(c.x, FLOOR, c.z); z.receiveShadow = true; kok.add(z);
        const piv = new THREE.Group(); piv.add(kok);
        piv.userData.size = kb.getSize(new THREE.Vector3());
        return piv;
      }));
      return cache.get(n);
    };

    // kamera: sabit uzaklık (FLEXA 600'e göre) — boy değişince yakınlaşma/uzaklaşma yok
    const target = new THREE.Vector3(0, 1.4, 0);
    controls.target.copy(target);
    const radius = Math.hypot(6.0, 2.95 * 0.8, 2.4) / 2;
    camera.position.set(-Math.sin(32 * RAD), Math.cos(78 * RAD), Math.cos(32 * RAD)).multiplyScalar(10).add(target);
    const fit = () => {
      const vf = camera.fov * RAD, hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
      const dist = radius / Math.sin(Math.min(vf, hf) / 2) * 0.72;
      const dir = camera.position.clone().sub(controls.target).normalize();
      camera.position.copy(controls.target).addScaledVector(dir, dist); dirty = true;
    };
    const size = () => {
      const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); fit(); run();
    };
    new ResizeObserver(size).observe(stage);

    let active = null;
    async function boy(n, prev) {
      const g = await model(n);
      if (n !== L) return; // bu arada başka boy seçildi
      if (active) scene.remove(active);
      active = g; scene.add(g);
      const s = g.userData.size;
      contact.scale.set(s.x * 1.35, s.z * 1.6, 1);
      sun.shadow.needsUpdate = true;
      // boy geçişi: kabin uzunluk ekseninde esner (aynı en ve yükseklik — tek sistem)
      if (prev && M) {
        const from = prev / n;
        g.scale.x = from; contact.scale.x = s.x * 1.35 * from;
        anim = 1;
        gsap.to(g.scale, { x: 1, duration: 1.1, ease: 'expo.out', onUpdate: () => { contact.scale.x = s.x * 1.35 * g.scale.x; dirty = true; run(); }, onComplete: () => { anim = 0; } });
      } else g.scale.x = 1;
      dirty = true; run();
    }
    function frame() {
      raf = 0; if (!gor) return;
      const ch = controls.update();
      if (ch || dirty) { renderer.render(scene, camera); dirty = false; }
      if (controls.autoRotate || ch || anim) raf = requestAnimationFrame(frame);
    }
    function run() { if (!raf && gor) raf = requestAnimationFrame(frame); }
    canvas.addEventListener('pointerdown', run);

    size();
    await boy(L);
    // diğer boyları boşta önceden yükle
    (window.requestIdleCallback || setTimeout)(() => { model(240); model(600); });
    stage.classList.add('gl');
    viewer = { boy, gorunur(v) { gor = v; if (v) run(); else { cancelAnimationFrame(raf); raf = 0; } } };
  }
}

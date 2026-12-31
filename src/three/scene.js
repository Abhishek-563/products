import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { buildMeter } from './meter.js';

gsap.registerPlugin(ScrollTrigger);

/* ═══════════════════════════════════════════════
   Stage · camera rig · scroll choreography
   ═══════════════════════════════════════════════ */

const HOTSPOT_LABELS = [
  'IP68 SHELL',
  'AUTO-READ LCD',
  'NB-IoT ANTENNA',
  'BRONZE BODY · DN15–50',
  'PULSE / MODBUS',
];

const STATES = {
  hero:     { cam: [0.4, 1.05, 5.9],  look: [0.3, 0.6, 0],    model: [1.5, 0, 0],    rotY: -0.35 },
  overview: { cam: [2.5, 1.35, 5.4],  look: [2.05, 0.6, 0],   model: [2.05, -0.1, 0], rotY: 0.55 },
  features: { cam: [-1.5, 1.0, 4.9],  look: [-1.5, 0.66, 0],  model: [-1.5, 0, 0],   rotY: 0.18 },
  explode:  { cam: [0.6, 1.7, 8.0],   look: [0.6, 0.95, 0],   model: [2.3, -0.15, 0], rotY: -0.25 },
  config:   { cam: [1.4, 1.3, 6.4],   look: [1.4, 0.7, 0],    model: [2.6, 0.35, 0],  rotY: 1.05 },
  specs:    { cam: [0, 1.9, 7.4],     look: [0, 0.9, 0],      model: [0, 0.5, -2.6], rotY: 2.2 },
};

const ORDER = ['hero', 'overview', 'features', 'explode', 'config', 'specs'];

/* Phone rig (<900px): ONE fixed framing for the whole page.
   The meter keeps the same size and the same spot on screen (no zoom in /
   zoom out, no jumps) and only turns as you scroll — a persistent backdrop
   object, Wondermakers-style. Section content is laid out around that slot:
   on a 390×844 viewport the product lives in the band y≈515→780, i.e. below
   the hero CTA row and above the ticker. */
const MOBILE_RIG = { cam: [0, 0, 11.66], look: [0, 0, 0], model: [-0.05, -2.67, 0] };
const MOBILE_STATES = {
  hero:     { ...MOBILE_RIG, rotY: -0.45 },
  overview: { ...MOBILE_RIG, rotY: 0.55 },
  features: { ...MOBILE_RIG, rotY: 0.18 },
  explode:  { ...MOBILE_RIG, rotY: -0.25 },
  config:   { ...MOBILE_RIG, rotY: 1.05 },
  specs:    { ...MOBILE_RIG, rotY: 2.2 },
};

const lerpArr = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const clamp01 = (v) => Math.min(1, Math.max(0, v));

export function initScene() {
  const canvas = document.getElementById('webgl');

  /* ── Renderer ──────────────────────────────── */
  /* phones/tablets: cap pixel ratio — full-DPR + MSAA is the single biggest GPU cost */
  const coarse = window.matchMedia('(max-width: 860px), (pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, coarse ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  /* iOS kills WebGL contexts under memory pressure — allow restore instead of a dead canvas */
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 60);
  camera.position.set(...STATES.hero.cam);

  /* ── Environment & lights ──────────────────── */
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const key = new THREE.DirectionalLight(0xffffff, 3.2);
  key.position.set(3.5, 5, 4);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xff5a4a, 2.8);
  rim.position.set(-4, 2.4, -3.5);
  scene.add(rim);

  const fill = new THREE.DirectionalLight(0x8fb4ff, 1.0);
  fill.position.set(-2, -1, 3);
  scene.add(fill);

  scene.add(new THREE.HemisphereLight(0x9fb6e8, 0x0a0f1c, 0.75));

  /* ── Model ─────────────────────────────────── */
  const { group: meter, parts, anchors, mats, shadowMat } = buildMeter();
  const root = new THREE.Group();
  root.add(meter);
  scene.add(root);

  /* ── Ambient dust particles ────────────────── */
  const dustCount = coarse ? 110 : 260;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 22;
    dustPos[i * 3 + 1] = Math.random() * 9 - 1.5;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 14 - 2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
    color: 0xf4efe7, size: 0.022, transparent: true, opacity: 0.35, depthWrite: false,
  }));
  scene.add(dust);

  /* ── Rig state (damped) ────────────────────── */
  const v3 = (a) => new THREE.Vector3(...a);
  const scaled = (s, name) => {
    if (window.innerWidth < 900 && MOBILE_STATES[name]) {
      const m = MOBILE_STATES[name];
      return { cam: m.cam.slice(), look: m.look.slice(), model: m.model.slice(), rotY: m.rotY };
    }
    const mx = window.innerWidth < 1080 ? 0.75 : 1;
    return {
      cam: [s.cam[0] * mx, s.cam[1], s.cam[2]],
      look: [s.look[0] * mx, s.look[1], s.look[2]],
      model: [s.model[0] * mx, s.model[1], s.model[2]],
      rotY: s.rotY,
    };
  };
  const H = scaled(STATES.hero, 'hero');
  const target = { cam: v3(H.cam), look: v3(H.look), model: v3(H.model), rotY: H.rotY };
  const current = { cam: target.cam.clone(), look: target.look.clone(), model: target.model.clone(), rotY: target.rotY };
  camera.position.copy(target.cam);
  let explodeP = 0, configP = 0, explodeTarget = 0;

  /* ── Section transitions ───────────────────── */
  ORDER.slice(1).forEach((name, i) => {
    const prev = ORDER[i];
    const el = document.querySelector(`[data-scene="${name}"]`);
    if (!el) return;
    ScrollTrigger.create({
      trigger: el,
      start: 'top bottom',
      end: 'top top',
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        const a = scaled(STATES[prev], prev), b = scaled(STATES[name], name);
        target.cam.set(...lerpArr(a.cam, b.cam, p));
        target.look.set(...lerpArr(a.look, b.look, p));
        target.model.set(...lerpArr(a.model, b.model, p));
        target.rotY = a.rotY + (b.rotY - a.rotY) * p;
      },
    });
  });

  /* ── Explode choreography ──────────────────── */
  const explodeEl = document.querySelector('.explode');
  const configEl = document.querySelector('.configurator');
  const explodeBar = document.getElementById('explodeBar');
  const explodeItems = [...document.querySelectorAll('.explode__list li')];

  if (explodeEl) {
    ScrollTrigger.create({
      trigger: explodeEl,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => { explodeP = self.progress; updateExplode(); },
    });
  }
  if (configEl) {
    ScrollTrigger.create({
      trigger: configEl,
      start: 'top bottom',
      end: 'top 35%',
      scrub: true,
      onUpdate: (self) => { configP = self.progress; updateExplode(); },
    });
  }

  function updateExplode() {
    explodeTarget = explodeP * (1 - configP);
    if (explodeBar) explodeBar.style.width = `${(explodeP * 100).toFixed(1)}%`;
    explodeItems.forEach((li, i) => li.classList.toggle('is-lit', explodeP * explodeItems.length > i + 0.4));
  }

  /* ── Hotspots ──────────────────────────────── */
  const hotspotsWrap = document.getElementById('hotspots');
  const hotspotEls = HOTSPOT_LABELS.map((label, i) => {
    const el = document.createElement('div');
    el.className = 'hotspot';
    el.dataset.index = i;
    el.innerHTML = `<span class="hotspot__pulse"></span><span class="hotspot__label">${label}</span>`;
    hotspotsWrap.appendChild(el);
    return el;
  });
  const anchorList = [anchors.shell, anchors.lcd, anchors.antenna, anchors.body, anchors.tail];
  let hotspotsVisible = false;

  const featuresEl = document.querySelector('.features');
  if (featuresEl) {
    ScrollTrigger.create({
      trigger: featuresEl,
      start: 'top 65%',
      end: 'bottom 45%',
      onToggle: (self) => {
        hotspotsVisible = self.isActive;
        hotspotEls.forEach((el) => el.classList.toggle('is-visible', self.isActive));
      },
    });
  }

  /* feature card ↔ hotspot sync (desktop reading band) */
  const featureCards = [...document.querySelectorAll('.feature-card')];
  if (window.innerWidth >= 900) {
    featureCards.forEach((card, i) => {
      ScrollTrigger.create({
        trigger: card,
        start: 'top 72%',
        end: 'bottom 40%',
        onToggle: (self) => {
          card.classList.toggle('is-active', self.isActive);
          hotspotEls[i]?.classList.toggle('is-active', self.isActive);
        },
      });
    });
  }
  /* phones: cards stack sticky under the nav — the front card at the reading
     line (45% of the viewport) is the active one. Driven from the tick loop so
     it is always right, even if ScrollTrigger measured mid-stick. */
  let mobileActiveCard = -1;
  const updateMobileCard = () => {
    const line = window.innerHeight * 0.45;
    let active = -1;
    for (let i = 0; i < featureCards.length; i++) {
      if (featureCards[i].getBoundingClientRect().top <= line) active = i;
    }
    if (active === mobileActiveCard) return;
    mobileActiveCard = active;
    featureCards.forEach((card, i) => card.classList.toggle('is-active', i === active));
  };

  const proj = new THREE.Vector3();

  /* ── Canvas visibility pipeline ──────────────
     One place decides how visible the stage is:
       sectionFade → 0 as the solid services section takes over
       ghostFade   → ~0.22 behind the specs counters (dimmed product, legible numbers)
       headFade    → phones: 0 while a bare section heading crosses the product band */
  let sectionFade = 1;
  let headFade = 1;
  let lastOpacity = -1;
  const servicesEl = document.querySelector('.services');
  if (servicesEl) {
    ScrollTrigger.create({
      trigger: servicesEl,
      start: 'top 95%',
      end: 'top 45%',
      scrub: true,
      onUpdate: (self) => { sectionFade = 1 - self.progress; },
    });
  }
  /* desktop: the stage dims progressively as the specs grid scrolls over it.
     phones: the dim is tied to the specs heading entering the product band —
     the meter ghosts out right before the heading would sit on top of it. */
  let ghostFade = 1;
  const specsGrid = document.querySelector('.specs__grid');
  if (specsGrid) {
    ScrollTrigger.create({
      trigger: specsGrid,
      start: 'top 92%',
      end: 'top 42%',
      scrub: true,
      onUpdate: (self) => {
        if (window.innerWidth >= 900) ghostFade = 1 - 0.78 * self.progress;
      },
    });
  }
  const specsHead = document.querySelector('#specs .section-head');
  if (specsHead) {
    ScrollTrigger.create({
      trigger: specsHead,
      start: 'top 96%',
      end: 'top 84%',
      scrub: true,
      onUpdate: (self) => {
        if (window.innerWidth < 900) ghostFade = 1 - 0.78 * self.progress;
      },
    });
  }
  /* phones: the parked model yields to plain text. Opaque cards/lists cover the
     band themselves, but a bare heading would sit on top of the product — so
     while any heading from the transparent sections crosses the band the
     canvas fades out. (The specs heading is handled by the ghost fade instead.) */
  const headBlocks = [...document.querySelectorAll(
    '#overview .section-head, #features .section-head, #explode .section-head, #configurator .section-head'
  )];

  /* ── Pointer parallax (fine pointers only — touch drags must not wobble the rig) ── */
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => {
      mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  /* ── Explode application ───────────────────── */
  const partList = Object.values(parts);
  /* narrower spread on phones so the parts stay inside the slim frame */
  const explodeSpread = () => (window.innerWidth < 900 ? 0.26 : 0.82);
  const tmp = new THREE.Vector3();

  /* ── Render loop ───────────────────────────── */
  const clock = new THREE.Clock();
  let raf;

  function tick() {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const damp = THREE.MathUtils.damp;

    // camera + model damping
    current.cam.x = damp(current.cam.x, target.cam.x, 3.2, dt);
    current.cam.y = damp(current.cam.y, target.cam.y, 3.2, dt);
    current.cam.z = damp(current.cam.z, target.cam.z, 3.2, dt);
    current.look.x = damp(current.look.x, target.look.x, 3.4, dt);
    current.look.y = damp(current.look.y, target.look.y, 3.4, dt);
    current.look.z = damp(current.look.z, target.look.z, 3.4, dt);
    current.model.x = damp(current.model.x, target.model.x, 3.0, dt);
    current.model.y = damp(current.model.y, target.model.y, 3.0, dt);
    current.model.z = damp(current.model.z, target.model.z, 3.0, dt);
    current.rotY = damp(current.rotY, target.rotY, 3.0, dt);

    // pointer easing
    mouse.x = damp(mouse.x, mouse.tx, 4, dt);
    mouse.y = damp(mouse.y, mouse.ty, 4, dt);

    // explode easing
    const ex = damp(parseFloat(meter.userData.explode ?? 0), explodeTarget, 6, dt);
    meter.userData.explode = ex;
    partList.forEach(({ group, meshes }) => {
      group.position.set(0, 0, 0);
      meshes.forEach(({ mesh, dir }) => {
        tmp.copy(dir).multiplyScalar(ex * explodeSpread());
        mesh.position.copy(tmp.add(basePos(mesh)));
      });
    });
    // simpler: store base positions once
    shadowMat.opacity = 0.5 * (1 - clamp01(ex * 1.4));

    // idle float + parallax rotation
    root.position.set(current.model.x, current.model.y + Math.sin(t * 0.8) * 0.05, current.model.z);
    root.rotation.y = current.rotY + mouse.x * 0.14 + Math.sin(t * 0.5) * 0.03;
    root.rotation.x = -mouse.y * 0.06;

    camera.position.set(
      current.cam.x + mouse.x * 0.18,
      current.cam.y - mouse.y * 0.14,
      current.cam.z
    );
    camera.lookAt(current.look);

    dust.rotation.y = t * 0.012;

    if (window.innerWidth < 900) {
      updateMobileCard();
      const bandTop = window.innerHeight * 0.58;
      const bandBot = window.innerHeight * 0.94;
      let headTarget = 1;
      for (let i = 0; i < headBlocks.length; i++) {
        const r = headBlocks[i].getBoundingClientRect();
        if (r.bottom > bandTop && r.top < bandBot) { headTarget = 0; break; }
      }
      headFade = damp(headFade, headTarget, 7, dt);
    } else {
      headFade = 1;
    }

    /* single place that owns canvas visibility + the render gate */
    const vis = sectionFade * ghostFade * headFade;
    const op = Math.round(vis * 100) / 100;
    if (op !== lastOpacity) { canvas.style.opacity = String(op); lastOpacity = op; }
    if (vis > 0.01) renderer.render(scene, camera);

    // hotspots projection
    if (hotspotsVisible) {
      const w = window.innerWidth, h = window.innerHeight;
      hotspotEls.forEach((el, i) => {
        const a = anchorList[i];
        if (!a) return;
        a.getWorldPosition(proj);
        proj.project(camera);
        const x = (proj.x * 0.5 + 0.5) * w;
        const y = (-proj.y * 0.5 + 0.5) * h;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
        el.style.visibility = proj.z > 1 ? 'hidden' : 'visible';
      });
    }
  }

  /* base-position helper (memoised on mesh) */
  function basePos(mesh) {
    if (!mesh.userData.__base) mesh.userData.__base = mesh.position.clone();
    return mesh.userData.__base;
  }

  tick();

  /* ── Resize ────────────────────────────────── */
  /* debounced: iOS fires resize on every URL-bar collapse mid-scroll —
     an instant ScrollTrigger.refresh() there is the classic "scroll is lagging" bug */
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, coarse ? 1.5 : 2));
      ScrollTrigger.refresh();
    }, 180);
  });

  /* ═══════════ Public API ═══════════ */
  const FINISHES = {
    navy: 0x2a4378,
    red: 0xd42a2a,
    steel: 0x9aa6b8,
  };

  /* dev-only introspection hook (stripped from production builds) */
  if (import.meta.env.DEV) {
    window.__stage = { scene, camera, root, meter, target, current, explodeTarget, explodeSpread };
  }

  return {
    setFinish(name) {
      const c = new THREE.Color(FINISHES[name] ?? FINISHES.navy);
      gsap.to(mats.shell.color, { r: c.r, g: c.g, b: c.b, duration: 0.8, ease: 'power3.out' });
      gsap.to(mats.shell, { metalness: name === 'steel' ? 0.95 : 0.55, roughness: name === 'steel' ? 0.22 : 0.32, duration: 0.8 });
    },
    setSize(scale) {
      /* phones: the product lives in a fixed slot (no zoom in / out). Damp the
         DN50 growth so the larger body still fits between list and ticker. */
      const s = window.innerWidth < 900 ? 1 + (scale - 1) * 0.45 : scale;
      gsap.to(root.scale, { x: s, y: s, z: s, duration: 0.9, ease: 'power3.out' });
    },
    refresh: () => ScrollTrigger.refresh(),
  };
}

import './styles/main.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initScene } from './three/scene.js';

gsap.registerPlugin(ScrollTrigger);

const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ═══════════ Smooth scroll ═══════════ */
const lenis = new Lenis({
  duration: 1.15,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: !prefersReduced,
});
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    lenis.scrollTo(el, { offset: id === '#hero' ? 0 : -20 });
  });
});

/* ═══════════ 3D stage ═══════════ */
/* degrade gracefully where WebGL2 is unavailable — the page must never
   freeze on the preloader because the renderer threw.
   NOTE: no throwaway probe canvas here — probing webgl2 and discarding the
   canvas leaks a live GL context per load, and Chrome kills the app's real
   context after ~8 reloads ("canvas vanished" bug). Let initScene() try and
   fail inside this try/catch instead. */
let api = { refresh() {}, setFinish() {}, setSize() {} };
try {
  api = initScene();
} catch (err) {
  console.warn('3D stage disabled:', err);
  document.getElementById('webgl')?.remove();
}

/* ═══════════ Preloader ═══════════ */
const preloader = document.getElementById('preloader');
const countEl = document.getElementById('preloaderCount');
const barEl = document.getElementById('preloaderBar');

function startIntro() {
  const tl = gsap.timeline();
  tl.to(preloader, {
    yPercent: -100,
    duration: 1,
    ease: 'power4.inOut',
    onComplete: () => { preloader.classList.add('is-done'); preloader.style.display = 'none'; },
  })
    .fromTo('.hero__title .line__inner',
      { yPercent: 110, y: 0 },
      { yPercent: 0, y: 0, duration: 1.3, stagger: 0.12, ease: 'power4.out' }, '-=0.45')
    .to('.hero .reveal', {
      opacity: 1, y: 0, duration: 1, stagger: 0.08, ease: 'power3.out',
    }, '-=0.9')
    .from('.nav', { yPercent: -100, opacity: 0, duration: 0.9, ease: 'power3.out' }, '-=1.1');
}

if (prefersReduced) {
  gsap.set('.hero__title .line__inner', { yPercent: 0, y: 0 });
  gsap.set('.hero .reveal, .nav', { opacity: 1, y: 0 });
  preloader.style.display = 'none';
} else {
  const state = { n: 0 };
  gsap.to(state, {
    n: 100,
    duration: 1.9,
    ease: 'power2.inOut',
    onUpdate: () => {
      const v = Math.round(state.n);
      countEl.textContent = String(v).padStart(3, '0');
      barEl.style.width = `${v}%`;
    },
    onComplete: startIntro,
  });
}

/* ═══════════ Scroll reveals ═══════════ */
if (!prefersReduced) {
  ScrollTrigger.batch('.reveal:not(.hero .reveal)', {
    start: 'top 88%',
    onEnter: (els) => gsap.to(els, {
      opacity: 1, y: 0, duration: 1.1, stagger: 0.1, ease: 'power3.out', overwrite: true,
    }),
  });

  gsap.utils.toArray('.section-head .display').forEach((h) => {
    gsap.from(h, {
      scrollTrigger: { trigger: h, start: 'top 85%' },
      yPercent: 40, opacity: 0, duration: 1.2, ease: 'power4.out',
    });
  });


}

/* ═══════════ Counters ═══════════ */
document.querySelectorAll('.count').forEach((el) => {
  const end = parseFloat(el.dataset.count);
  const decimals = parseInt(el.dataset.decimals || '0', 10);
  const obj = { v: 0 };
  ScrollTrigger.create({
    trigger: el,
    start: 'top 90%',
    once: true,
    onEnter: () => gsap.to(obj, {
      v: end,
      duration: 1.8,
      ease: 'power2.out',
      onUpdate: () => { el.textContent = obj.v.toFixed(decimals); },
    }),
  });
});

/* ═══════════ Nav ═══════════ */
const nav = document.getElementById('nav');
ScrollTrigger.create({
  start: 0,
  end: 'max',
  onUpdate: (self) => nav.classList.toggle('is-solid', self.scroll() > 80),
});

const burger = document.getElementById('burger');
const mobileMenu = document.getElementById('mobileMenu');
burger.addEventListener('click', () => {
  const open = mobileMenu.classList.toggle('is-open');
  burger.classList.toggle('is-open', open);
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) lenis.stop(); else lenis.start();
});
mobileMenu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => {
  mobileMenu.classList.remove('is-open');
  burger.classList.remove('is-open');
  document.body.style.overflow = '';
  lenis.start();
}));

/* ═══════════ Custom cursor ═══════════ */
const cursor = document.getElementById('cursor');
if (cursor && window.matchMedia('(hover: hover)').matches) {
  const dot = cursor.querySelector('.cursor__dot');
  const ring = cursor.querySelector('.cursor__ring');
  const pos = { x: innerWidth / 2, y: innerHeight / 2 };
  const ringPos = { x: pos.x, y: pos.y };
  window.addEventListener('pointermove', (e) => { pos.x = e.clientX; pos.y = e.clientY; }, { passive: true });
  gsap.ticker.add(() => {
    dot.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
    ringPos.x += (pos.x - ringPos.x) * 0.16;
    ringPos.y += (pos.y - ringPos.y) * 0.16;
    ring.style.transform = `translate(${ringPos.x}px, ${ringPos.y}px)`;
  });
  document.querySelectorAll('[data-cursor="link"], a, button').forEach((el) => {
    el.addEventListener('pointerenter', () => cursor.classList.add('is-link'));
    el.addEventListener('pointerleave', () => cursor.classList.remove('is-link'));
  });
}

/* ═══════════ Configurator ═══════════ */
const readout = document.getElementById('configReadout');
const selection = { finish: 'Intrinsic Navy', size: 'DN15' };
const updateReadout = () => { readout.textContent = `IM·100 — ${selection.finish} · ${selection.size}`; };

document.querySelectorAll('#finishSwatches .swatch').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#finishSwatches .swatch').forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    selection.finish = btn.textContent.trim();
    api.setFinish(btn.dataset.finish);
    updateReadout();
  });
});

const SIZE_SCALE = { DN15: 1, DN25: 1.1, DN50: 1.22 };
document.querySelectorAll('#sizeSwitch button').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#sizeSwitch button').forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    selection.size = btn.dataset.size;
    api.setSize(SIZE_SCALE[btn.dataset.size] || 1);
    updateReadout();
  });
});

/* ═══════════ Multi-step form ═══════════ */
const form = document.getElementById('projectForm');
if (form) {
  const panels = [...form.querySelectorAll('.form__panel')];
  const dots = [...form.querySelectorAll('#formSteps span')];
  const done = document.getElementById('formDone');
  let step = 0;

  const show = (i) => {
    step = i;
    panels.forEach((p, j) => p.classList.toggle('is-active', j === i));
    dots.forEach((d, j) => d.classList.toggle('is-active', j <= i));
  };

  const validate = () => {
    const fields = panels[step].querySelectorAll('input[required], textarea[required]');
    let ok = true;
    fields.forEach((f) => {
      const bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      f.style.borderColor = bad ? '#d42a2a' : '';
      if (bad) ok = false;
    });
    return ok;
  };

  form.querySelectorAll('.form__next').forEach((b) =>
    b.addEventListener('click', () => { if (validate()) show(Math.min(step + 1, panels.length - 1)); }));
  form.querySelectorAll('.form__back').forEach((b) =>
    b.addEventListener('click', () => show(Math.max(step - 1, 0))));

  form.querySelectorAll('#scopeChips .chip').forEach((chip) =>
    chip.addEventListener('click', () => chip.classList.toggle('is-active')));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate()) return;
    panels.forEach((p) => p.classList.remove('is-active'));
    document.getElementById('formSteps').style.display = 'none';
    done.classList.add('is-active');
  });
}

/* ═══════════ Refresh after fonts ═══════════ */
if (document.fonts?.ready) {
  document.fonts.ready.then(() => setTimeout(() => api.refresh(), 120));
}
window.addEventListener('load', () => setTimeout(() => api.refresh(), 200));

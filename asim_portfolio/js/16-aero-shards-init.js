import { mountAeroShards } from './aero-shards.js?v=2';

// This module is loaded with `async`, so it can run before the hero markup is parsed: wait for the DOM.
const boot = () => {
  const el = document.getElementById('aeroShards');
  if (!el) return;

  const coarse = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 700;
  const lowEnd =
    (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);

  const fx = mountAeroShards(el, {
    shardColor: '#896ABD',
    accentColor: '#A855F7',
    placement: 'full',
    material: 'glass',
    markers: 'plus',
    // Phones get a lighter scene (same look, far fewer pixels/shards to draw)
    count: coarse ? (lowEnd ? 320 : 480) : 1300,
    // The scene is soft glass + bloom, so 1.5x is visually the same as 2x but ~45% fewer pixels to shade
    dpr: coarse ? 1 : 1.5,
    depthOfField: coarse ? 0.4 : 0.75,
    glow: coarse ? 0.2 : 0.35,
    vignette: 0.3,
    mouseInteraction: true,
    pulseOnClick: true,
    holdToGather: true,
    onError: (e) => {
      console.error('[aero] FAILED:', e);
      el.style.background = 'radial-gradient(circle at 50% 40%, #2a1d3d, #0d0a12)';
    }
  });

  // Adaptive quality: if the device can't hold ~48fps, quietly lower the render resolution.
  // Sampling only starts once the first real frame is on screen, so start-up shader compiles never count against it.
  let level = 0;
  let frames = 0;
  let acc = 0;
  let prev = 0;
  let heroVisible = true;
  new IntersectionObserver(e => { heroVisible = e[0].isIntersecting; }).observe(el);
  const steps = [
    { dpr: coarse ? 0.85 : 1.1 },
    { dpr: coarse ? 0.75 : 1, glow: 0.1, depthOfField: 0.25 },
    { dpr: 0.6, glow: 0, depthOfField: 0 }
  ];
  const sample = now => {
    if (prev && heroVisible && !document.hidden) {
      const dt = now - prev;
      if (dt < 200) { acc += dt; frames += 1; }
      if (frames >= 60) {
        if (acc / frames > 21 && level < steps.length) fx.update(steps[level++]);
        frames = 0;
        acc = 0;
        if (level >= steps.length) return;
      }
    }
    prev = now;
    requestAnimationFrame(sample);
  };
  let sampling = false;
  const startSampling = () => {
    if (sampling) return;
    sampling = true;
    setTimeout(() => requestAnimationFrame(sample), 1200);
  };
  el.addEventListener('aero:live', startSampling, { once: true });
  setTimeout(startSampling, 8000); // safety net if the first frame never reports

  // Touch: a long-press must not open the browser's context menu / text-selection (it cancels the hold)
  if (coarse) {
    const hero = document.getElementById('home');
    if (hero) hero.addEventListener('contextmenu', e => e.preventDefault());
  }
  // On touch screens, stop the shards while the finger is scrolling so scrolling never competes with WebGPU
  if (coarse) {
    let scrolling = false;
    let timer = 0;
    window.addEventListener('scroll', () => {
      if (!heroVisible) return;
      if (!scrolling) { scrolling = true; fx.update({ paused: true }); }
      clearTimeout(timer);
      timer = setTimeout(() => { scrolling = false; fx.update({ paused: false }); }, 180);
    }, { passive: true });
  }
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
else boot();

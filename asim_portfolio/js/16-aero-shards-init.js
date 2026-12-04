import { mountAeroShards } from './aero-shards.js';

const el = document.getElementById('aeroShards');

if (el) {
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
    dpr: coarse ? 1 : 2,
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

  // Adaptive quality: if the device can't hold ~40fps, quietly lower the render resolution.
  let level = 0;
  let frames = 0;
  let acc = 0;
  let prev = 0;
  let heroVisible = true;
  new IntersectionObserver(e => { heroVisible = e[0].isIntersecting; }).observe(el);
  const steps = [
    { dpr: coarse ? 0.75 : 1.25, glow: 0.1, depthOfField: 0.25 },
    { dpr: 0.6, glow: 0, depthOfField: 0 }
  ];
  const sample = now => {
    if (prev && heroVisible && !document.hidden) {
      const dt = now - prev;
      if (dt < 200) { acc += dt; frames += 1; }
      if (frames >= 90) {
        if (acc / frames > 26 && level < steps.length) fx.update(steps[level++]);
        frames = 0;
        acc = 0;
        if (level >= steps.length) return;
      }
    }
    prev = now;
    requestAnimationFrame(sample);
  };
  setTimeout(() => requestAnimationFrame(sample), 1500);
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
}

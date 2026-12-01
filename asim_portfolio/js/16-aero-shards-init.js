import { mountAeroShards } from './aero-shards.js';

const el = document.getElementById('aeroShards');
console.log('[aero] container:', el, 'size:', el && el.clientWidth, 'x', el && el.clientHeight, '| WebGPU:', 'gpu' in navigator);

if (el) {
  mountAeroShards(el, {
    shardColor: '#896ABD',
    accentColor: '#A855F7',
    placement: 'full',
    material: 'glass',
    markers: 'plus',
    count: window.innerWidth < 700 ? 800 : 1300,
    dpr: window.innerWidth < 700 ? 1.5 : 2,
    depthOfField: 0.75,
    vignette: 0.3,
    mouseInteraction: true,
    pulseOnClick: true,
    holdToGather: true,
    onError: (e) => {
      console.error('[aero] FAILED:', e);
      el.style.background = 'radial-gradient(circle at 50% 40%, #2a1d3d, #0d0a12)';
    }
  });
}
